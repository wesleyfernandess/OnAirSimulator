// MOD-07 / P3 — estúdio 3D: layout, portas, pose→comprimento, energia→sinal,
// sincronização 2D, serialização e matemática da cena. Executar:
//   node --test tests/studio3d.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CATALOG } from '../src/data/equipment.js';
import { PORTS, carriesSignal } from '../src/data/ports.js';
import { canConnect, computeActive, onAir } from '../src/engine/graph.js';
import {
  STUDIO_LAYOUT, STUDIO_LAYOUT_CONTRACT, STUDIO_ROOM, STUDIO_EQUIPMENT,
  STUDIO_ACOUSTIC, STUDIO_DOORS, STUDIO_CABLE_ZONES, STUDIO_POWER_POINTS,
  STUDIO_LIGHTS, STUDIO_REFERENCE_CABLES, studioBenchState, portsOf,
  portLocal, portWorld, cableLength, studioTo2D, findEquipment
} from '../src/data/studio-layout.js';
import {
  STUDIO3D_CONTRACT, STUDIO3D_STORAGE_KEY, STUDIO_VIEWS, createSceneStateAdapter,
  buildStudioViewModel, buildStudioScene, deriveMonitorSource
} from '../src/ui/studio3d.js';

const ROOT = new URL('..', import.meta.url);
const JS = readFileSync(new URL('src/ui/studio3d.js', ROOT), 'utf8');
const CSS = readFileSync(new URL('src/ui/studio3d.css', ROOT), 'utf8');
const fresh = () => studioBenchState(CATALOG);
const vmOf = (state, adapter) => buildStudioViewModel({ state, catalog: CATALOG, layout: STUDIO_LAYOUT, adapter });
const cableOf = (vm, id) => vm.cables.find((c) => c.id === id);

test('01 · contratos públicos e importação sem efeito colateral', () => {
  assert.equal(STUDIO_LAYOUT_CONTRACT, 'onair.studio.layout/1');
  assert.equal(STUDIO3D_CONTRACT, 'onair.studio3d/1');
  assert.equal(STUDIO3D_STORAGE_KEY, 'onair-studio3d-v1');
  assert.deepEqual([...STUDIO_VIEWS], ['iso', 'top', 'front', 'perspective']);
  assert.doesNotMatch(JS, /\bdocument\.(getElementById|body|head)\s*=/);
  assert.doesNotMatch(JS, /\bwindow\.[A-Za-z]+\s*=\s*function/);
  assert.doesNotMatch(JS, /from ['"]\.\.\/ui\/(app|extras)\.js['"]/);
  assert.match(CSS, /prefers-reduced-motion/);
  assert.match(CSS, /max-width:520px/);
});

test('02 · sala retangular em metros e zonas de trabalho', () => {
  assert.equal(STUDIO_ROOM.width, 6.2);
  assert.equal(STUDIO_ROOM.depth, 5.2);
  assert.equal(STUDIO_ROOM.height, 2.85);
  assert.ok(STUDIO_EQUIPMENT.filter((e) => e.zone === 'talk').length >= 6);
  assert.ok(STUDIO_EQUIPMENT.filter((e) => e.zone === 'control').length >= 6);
  assert.equal(STUDIO_EQUIPMENT.filter((e) => e.zone === 'light').length, 2);
});

test('03 · ids canônicos do catálogo e nenhum uid duplicado', () => {
  const uids = STUDIO_EQUIPMENT.map((e) => e.uid);
  assert.equal(new Set(uids).size, uids.length);
  for (const e of STUDIO_EQUIPMENT) {
    if (e.type) {
      assert.ok(CATALOG[e.type], `tipo ${e.type} deve existir no catálogo`);
      assert.equal(e.catalogId, e.type);
    } else {
      assert.equal(e.catalogId, null, `${e.uid} é estrutura e não inventa ID de catálogo`);
    }
  }
  assert.ok(CATALOG['cam-fixa'] && CATALOG['mesa-som'] && CATALOG['switcher-encoder'] && CATALOG['painel-luz-60w']);
});

test('04 · pose de cada equipamento é finita e cabe na sala', () => {
  for (const e of STUDIO_EQUIPMENT) {
    const { x, y, z, yaw } = e.pose;
    for (const n of [x, y, z, yaw]) assert.ok(Number.isFinite(n), `${e.uid} pose inválida`);
    assert.ok(Math.abs(x) <= STUDIO_ROOM.width / 2 + 0.01, `${e.uid} fora em x`);
    assert.ok(Math.abs(z) <= STUDIO_ROOM.depth / 2 + 0.01, `${e.uid} fora em z`);
    assert.ok(y >= -0.01 && y + e.size.h <= STUDIO_ROOM.height + 0.01, `${e.uid} fora em y`);
  }
});

test('05 · porta real com vão, folha, moldura e maçaneta', () => {
  assert.equal(STUDIO_DOORS.length, 1);
  const door = STUDIO_DOORS[0];
  assert.equal(door.wall, 'left');
  assert.equal(door.width, 0.92);
  assert.equal(door.height, 2.10);
  assert.ok(door.swing === 'in' && Math.abs(door.angleDeg) > 10);
  assert.ok(door.frame.w > 0 && door.handle.y > 0.8 && door.handle.y < door.height);
  assert.ok(door.center.z - door.width / 2 > -STUDIO_ROOM.depth / 2);
  assert.ok(door.center.z + door.width / 2 < STUDIO_ROOM.depth / 2);
  assert.match(JS, /box\(m, -w \/ 2 - 0\.06, h \/ 2, \(z0 \+ a\) \/ 2/);
});

test('06 · tratamento acústico, zonas de cabo e pontos de energia', () => {
  const kinds = new Set(STUDIO_ACOUSTIC.map((p) => p.kind));
  for (const k of ['absorber', 'diffuser', 'cloud', 'bass-trap']) assert.ok(kinds.has(k), `falta ${k}`);
  assert.ok(STUDIO_ACOUSTIC.filter((p) => p.kind === 'absorber').length >= 6);
  assert.equal(STUDIO_ACOUSTIC.filter((p) => p.kind === 'bass-trap').length, 4);
  const zoneIds = STUDIO_CABLE_ZONES.map((z) => z.id);
  assert.equal(new Set(zoneIds).size, zoneIds.length);
  for (const z of STUDIO_CABLE_ZONES) assert.ok(z.points.length >= 3 && z.points.every((p) => Number.isFinite(p.x) && Number.isFinite(p.z)));
  assert.equal(STUDIO_POWER_POINTS.length, 4);
  assert.ok(STUDIO_POWER_POINTS.every((p) => p.capacityVa > 0 && p.outlets >= 3));
});

test('07 · iluminação key/fill com direção e intensidade', () => {
  assert.deepEqual(STUDIO_LIGHTS.map((l) => l.role), ['key', 'fill']);
  for (const light of STUDIO_LIGHTS) {
    assert.ok(CATALOG[findEquipment(light.uid).type], 'luz deve ser item do catálogo');
    assert.ok(light.watts > 0 && light.kelvin >= 3000 && light.intensity > 0);
    assert.ok(light.direction.x !== 0 || light.direction.z !== 0);
  }
  assert.ok(STUDIO_LIGHTS[0].intensity > STUDIO_LIGHTS[1].intensity);
});

test('08 · portas reais vieram do catálogo, com IDs únicos por equipamento', () => {
  for (const e of STUDIO_EQUIPMENT) {
    if (!e.type) continue;
    const ports = portsOf(e.uid);
    assert.deepEqual(ports, CATALOG[e.type].ports);
    const ids = ports.map((p) => p.id);
    assert.equal(new Set(ids).size, ids.length, `${e.uid} tem portas repetidas`);
    assert.ok(ids.every((id) => /^(in|out)-[a-z0-9]+-\d+$/.test(id)), `${e.uid} porta fora do padrão`);
  }
  const camPorts = portsOf('cam-01').map((p) => p.id);
  assert.deepEqual(camPorts.filter((p) => p.startsWith('out-')), ['out-sdi-1', 'out-hdmi-1']);
  assert.ok(portsOf('mic-01').some((p) => p.id === 'out-xlr-1'));
  assert.ok(portsOf('switcher-01').filter((p) => p.id.startsWith('in-hdmi-')).length === 4);
  assert.ok(portsOf('pwr-a').every((p) => p.type === 'ac' && p.dir === 'out'));
});

test('09 · âncoras de porta são determinísticas e seguem a rotação', () => {
  const a = portLocal('cam-01', 'out-hdmi-1');
  assert.equal(a.portId, 'out-hdmi-1');
  assert.equal(a.type, 'hdmi');
  assert.equal(a.dir, 'out');
  const state = fresh();
  const before = portWorld(state, { uid: 'cam-01', port: 'out-hdmi-1' });
  state.poses['cam-01'].yaw += Math.PI / 2;
  const after = portWorld(state, { uid: 'cam-01', port: 'out-hdmi-1' });
  assert.notDeepEqual([before.x, before.z], [after.x, after.z]);
  assert.deepEqual(portLocal('cam-01', 'out-hdmi-1'), a);
});

test('10 · patch de referência inteiro é válido no motor e chega na internet', () => {
  const state = fresh();
  state.cables = []; // valida cada ligação como se a bancada estivesse vazia
  for (const c of STUDIO_REFERENCE_CABLES) {
    const check = canConnect(CATALOG, state, c.from, c.to);
    assert.equal(check.ok, true, `${c.id}: ${check.msg}`);
    state.cables.push({ ...c });
  }
  const active = computeActive(CATALOG, state);
  assert.equal([...active.values()].filter(Boolean).length, 20);
  const air = onAir(CATALOG, state, active);
  assert.ok(air.has('internet-01'));
  assert.ok(air.has('cam-01') && air.has('mic-01'));
});

test('11 · pose → comprimento de cabo: mover a câmera aumenta o cabo', () => {
  const state = fresh();
  const adapter = createSceneStateAdapter(state);
  const before = vmOf(state, adapter);
  const id = 's-cam1-switcher';
  const beforeLength = cableOf(before, id).length;
  const straight = Math.hypot(state.poses['cam-01'].x - state.poses['switcher-01'].x,
    state.poses['cam-01'].z - state.poses['switcher-01'].z);
  assert.ok(beforeLength > straight, 'o cabo tem folga sobre a linha reta');
  adapter.setPose('cam-01', { ...adapter.getPose('cam-01'), x: 2.6, z: 1.9 });
  const after = vmOf(state, adapter);
  assert.ok(cableOf(after, id).length > beforeLength + 1, 'distância atualizada após mover');
  adapter.setPose('cam-01', { ...adapter.getPose('cam-01'), x: -1.85, z: 1.92 });
  assert.equal(cableOf(vmOf(state, adapter), id).length, beforeLength);
});

test('12 · desligar energia apaga sinal do equipamento e dos cabos', () => {
  const state = fresh();
  const adapter = createSceneStateAdapter(state);
  const before = vmOf(state, adapter);
  assert.equal(cableOf(before, 's-cam1-switcher').live, true);
  assert.equal(before.monitorSource.live, true);
  adapter.setPower('cam-01', false);
  const after = vmOf(state, adapter);
  assert.equal(after.byUid.get('cam-01').active, false);
  assert.equal(after.byUid.get('cam-01').live, false);
  assert.equal(cableOf(after, 's-cam1-switcher').live, false);
  assert.equal(after.power.off, 1);
  adapter.setPower('cam-01', true);
  assert.equal(cableOf(vmOf(state, adapter), 's-cam1-switcher').live, true);
});

test('13 · sincronização 2D: pose em metros gera coordenadas de bancada e vice-versa', () => {
  const state = fresh();
  const adapter = createSceneStateAdapter(state);
  const dev = state.devices.find((d) => d.uid === 'cam-01');
  assert.ok(dev.x >= 0 && dev.x <= 900 && dev.y >= 0 && dev.y <= 600);
  const projected = studioTo2D(adapter.getPose('cam-01'));
  assert.deepEqual(projected, { x: dev.x, y: dev.y });
  adapter.setPose('cam-01', { ...adapter.getPose('cam-01'), x: 0, z: 0 });
  assert.notDeepEqual([dev.x, dev.y], [projected.x, projected.y]);
  assert.deepEqual(studioTo2D(adapter.getPose('cam-01')), { x: dev.x, y: dev.y });
});

test('14 · serialização e hidratação preservam poses, cabos e energia sem trocar o state', () => {
  const state = fresh();
  const adapter = createSceneStateAdapter(state);
  const reference = state;
  adapter.setPose('cam-02', { ...adapter.getPose('cam-02'), x: 2.1, z: 1.4 });
  adapter.setPower('mixer-01', false);
  adapter.disconnect('s-router-internet');
  const saved = adapter.serialize();
  assert.equal(saved.contract, STUDIO_LAYOUT_CONTRACT);
  assert.equal(saved.poses['cam-02'].x, 2.1);
  assert.equal(saved.power['mixer-01'], false);
  assert.ok(!saved.cables.some((c) => c.id === 's-router-internet'));
  const reset = studioBenchState(CATALOG);
  reset.poses['cam-02'].x = -99;
  const other = createSceneStateAdapter(reset);
  assert.equal(other.hydrate(JSON.parse(JSON.stringify(saved))), true);
  assert.equal(other.getPose('cam-02').x, 2.1);
  assert.equal(other.isPowered('mixer-01'), false);
  assert.equal(other.getCables().length, saved.cables.length);
  assert.equal(state, reference);
});

test('15 · monitor mostra a fonte correspondente ao programa do switcher', () => {
  const state = fresh();
  const adapter = createSceneStateAdapter(state);
  const vm = vmOf(state, adapter);
  assert.equal(vm.monitorSource.uid, 'cam-01');
  assert.match(vm.monitorSource.label, /Câmera A/);
  assert.equal(vm.monitorSource.live, true);
  const active = computeActive(CATALOG, state);
  const air = onAir(CATALOG, state, active);
  assert.equal(deriveMonitorSource(CATALOG, state, active, air, adapter, STUDIO_LAYOUT).uid, 'cam-01');
  adapter.setPower('switcher-01', false);
  assert.equal(vmOf(state, adapter).monitorSource.label, 'SEM ENERGIA');
});

test('16 · malhas compostas: lente, grela, faders, pernas, teclado e maçaneta', () => {
  const scene = buildStudioScene(STUDIO_LAYOUT, CATALOG);
  assert.ok(scene.triangles > 6000 && scene.triangles < 60000, `${scene.triangles} triângulos`);
  const expected = {
    'cam-01': ['corpo', 'lente', 'visor', 'botoes', 'base'],
    'mic-01': ['corpo', 'grela', 'conectores'],
    'mixer-01': ['corpo', 'fader', 'knob', 'led', 'conectores'],
    'tripe-01': ['cabeca', 'haste', 'perna', 'pe'],
    'rack-01': ['estrutura', 'rack-u', 'ventilacao', 'led'],
    'cadeira-01': ['assento', 'encosto', 'braco', 'base', 'roda']
  };
  for (const [uid, tags] of Object.entries(expected)) {
    for (const t of tags) assert.ok(scene.parts[uid].includes(t), `${uid} sem detalhe ${t}`);
  }
  assert.ok(scene.doors.get('door-entrada').parts.includes('maçaneta'));
  assert.ok(scene.acoustic.size >= 15 && scene.zones.size === 4);
});

test('17 · scene-state injetado é usado por nome, sem estado paralelo', () => {
  const state = fresh();
  const calls = [];
  const fake = {
    getPose(s, uid) { calls.push('getPose'); return { ...s.poses[uid] }; },
    setPose(s, uid, pose) { calls.push('setPose'); s.poses[uid] = pose; },
    isPowered(s, uid) { calls.push('isPowered'); return s.power[uid] !== false; },
    setPower(s, uid, on) { calls.push('setPower'); s.power[uid] = on; },
    serializeScene(s) { calls.push('serializeScene'); return { poses: s.poses, cables: s.cables, power: s.power }; },
    hydrateScene(s, data) { calls.push('hydrateScene'); s.poses = data.poses; s.cables = data.cables; s.power = data.power; }
  };
  const adapter = createSceneStateAdapter(state, fake);
  assert.equal(adapter.available, true);
  assert.equal(adapter.names.getPose, 'getPose');
  assert.equal(adapter.names.serialize, 'serializeScene');
  assert.equal(adapter.getPose('cam-01').x, -1.85);
  adapter.setPose('cam-01', { ...adapter.getPose('cam-01'), x: 1.2 });
  adapter.setPower('cam-01', false);
  assert.equal(adapter.isPowered('cam-01'), false);
  const data = adapter.serialize();
  assert.equal(data.poses['cam-01'].x, 1.2);
  adapter.hydrate(fresh());
  assert.equal(adapter.getPose('cam-01').x, -1.85);
  for (const name of ['getPose', 'setPose', 'isPowered', 'setPower', 'serializeScene', 'hydrateScene']) {
    assert.ok(calls.includes(name), `scene-state.${name} não foi chamado`);
  }
  assert.equal(state, state);
});

test('18 · tipos de cabo e sinal respeitam o motor', () => {
  const state = fresh();
  const vm = vmOf(state, createSceneStateAdapter(state));
  assert.equal(cableOf(vm, 's-ac-cam1').signal, false);
  assert.equal(cableOf(vm, 's-ac-cam1').live, false);
  assert.equal(cableOf(vm, 's-cam1-switcher').signal, carriesSignal('hdmi'));
  assert.ok(cableOf(vm, 's-cam1-switcher').length > 0.5);
  assert.equal(PORTS.hdmi.color, '#4aa3ff');
  assert.equal(PORTS.ac.color, '#ec3b32');
});
