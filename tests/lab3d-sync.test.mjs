// Laboratório 3D (experimental) — sincronização 2D↔3D verificável no nível de
// ESTADO, sem DOM. Cobre: mover → comprimento/custo; desligar no 2D → emissão
// apagada no 3D; mesmos uid/portId; save/reload preserva pose e conexões;
// monitor segue programOutput (graph.js); lotes WebGL2 fiéis à malha.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG } from '../src/data/equipment.js';
import * as sceneState from '../src/data/scene-state.js';
import {
  STUDIO_LAYOUT, STUDIO_EQUIPMENT, studioBenchState, cableLength as studioCableLength
} from '../src/data/studio-layout.js';
import {
  createSceneStateAdapter, buildStudioViewModel, buildStudioScene, resolveFaceMaterial,
  emittingDevices, monitorScreenMaterial, cableCurve, bakeStaticBatch, bakeDynamicBatch,
  MONITOR_SOURCE_TINT
} from '../src/ui/studio3d.js';
import { viewProjection, projectWithMatrix, cameraBasis, FLOATS } from '../src/ui/studio3d-gl.js';

// Mesmo estado canônico que o harness e2e monta (scene-state é a autoridade).
function canonical() {
  const bench = studioBenchState(CATALOG);
  const placements = STUDIO_EQUIPMENT.map((e) => ({
    uid: e.uid, type: e.type, fixed: !e.type, x: e.pose.x,
    y: e.pose.z, z: e.pose.y, rotationY: e.pose.yaw, zoneId: e.zone
  }));
  return sceneState.createSceneState({
    bench, catalog: CATALOG,
    venue: { id: 'estudio-podcast-a', placements, bounds: { width: 6.2, depth: 5.2 } }
  });
}
const vmOf = (state, extra = {}) => {
  const adapter = createSceneStateAdapter(state, sceneState);
  return { adapter, vm: buildStudioViewModel({ state, catalog: CATALOG, adapter, ...extra }) };
};

test('lab3d · mover câmera no 3D recalcula comprimento e custo (scene-state)', () => {
  const s0 = canonical();
  const id = 's-cam1-switcher';
  const len0 = sceneState.cableLength(s0, id);
  const cost0 = sceneState.cableCost(s0, id);
  assert.ok(Number.isFinite(len0));
  const s1 = sceneState.setDevicePose(s0, 'cam-01', { x: 3.0 + 25, z: 1.9 + 20 });
  const len1 = sceneState.cableLength(s1, id);
  assert.ok(len1 > len0 + 20, `comprimento deveria crescer: ${len0} → ${len1}`);
  assert.ok(sceneState.cableCost(s1, id) > cost0, 'cabo mais longo custa mais (degrau de 10 m)');
  assert.equal(sceneState.cableLength(s0, id), len0, 'estado anterior intacto (função pura)');
  // A bancada 2D exportada carrega a mesma pose em metros, sem tocar x/y (pixels).
  const b2d = sceneState.to2DBench(s1);
  const dev = b2d.devices.find((d) => d.uid === 'cam-01');
  assert.equal(dev.scene.x, 28);
  assert.equal(dev.x, s0.bench.devices.find((d) => d.uid === 'cam-01').x);
});

test('lab3d · mover pelo adaptador do estúdio altera o comprimento visto no 3D', () => {
  const state = canonical();
  const { adapter, vm } = vmOf(state);
  const before = vm.byCable.get('s-cam1-switcher').length;
  adapter.setPose('cam-01', { ...vm.byUid.get('cam-01').pose, x: -2.5, z: -2.0 });
  const after = buildStudioViewModel({ state, catalog: CATALOG, adapter }).byCable.get('s-cam1-switcher').length;
  assert.notEqual(after, before);
  assert.equal(after, studioCableLength(state, vm.byCable.get('s-cam1-switcher'), CATALOG, STUDIO_LAYOUT));
});

test('lab3d · desligar no 2D apaga emissão no 3D e o motor decide o sinal', () => {
  const state = canonical();
  const scene = buildStudioScene();
  const { vm: on } = vmOf(state);
  assert.ok(on.byUid.get('monitor-01').active, 'monitor energizado no estado inicial');
  assert.ok(emittingDevices(on, scene).includes('monitor-01'));
  assert.ok(emittingDevices(on, scene).includes('switcher-01'));

  // Desliga NA BANCADA 2D (power=false) e sincroniza para o estado canônico.
  const bench2d = sceneState.to2DBench(state);
  bench2d.devices = bench2d.devices.map((d) => (d.uid === 'switcher-01' ? { ...d, power: false } : d));
  const synced = sceneState.syncFrom2D(state, bench2d);
  assert.equal(synced.power['switcher-01'], false);
  const { vm: off } = vmOf(synced);
  const emitting = emittingDevices(off, scene);
  assert.ok(!emitting.includes('switcher-01'), 'switcher desligado não emite (LEDs/tela)');
  assert.equal(off.monitorSource.live, false, 'monitor sem fonte quando o switcher cai');
  const monitorScreen = scene.devices.get('monitor-01').faces.find((f) => f.part === 'tela');
  assert.equal(resolveFaceMaterial(monitorScreen, 'monitor-01', off).glow < 0.1, true, 'tela do monitor apagada');
  assert.ok(off.cables.filter((c) => c.from.uid === 'switcher-01' || c.to.uid === 'switcher-01').every((c) => !c.live));

  // Corta a régua a montante: a luz principal perde energia efetiva (graph.js).
  const synced2 = sceneState.setDevicePower(state, 'regua-02', false);
  const { vm: noStrip } = vmOf(synced2);
  assert.equal(noStrip.byUid.get('light-key-01').active, false);
  assert.ok(!emittingDevices(noStrip, scene).includes('light-key-01'));
});

test('lab3d · mesmos uid e portId nas duas representações (sem lista paralela)', () => {
  const state = canonical();
  const { vm } = vmOf(state);
  const benchUids = new Set(state.bench.devices.map((d) => d.uid));
  for (const d of vm.devices.filter((x) => x.type)) {
    assert.ok(benchUids.has(d.uid), `uid 3D ausente na bancada: ${d.uid}`);
    const catalogPorts = (CATALOG[d.type]?.ports || []).map((p) => p.id).sort();
    assert.deepEqual(d.ports.map((p) => p.id).sort(), catalogPorts, `portas divergentes em ${d.uid}`);
  }
  for (const c of vm.cables) {
    for (const end of [c.from, c.to]) {
      const dev = vm.byUid.get(end.uid);
      assert.ok(dev, `cabo ${c.id} aponta para uid inexistente ${end.uid}`);
      assert.ok(dev.ports.some((p) => p.id === end.port), `${c.id}: porta ${end.port}`);
    }
  }
  const summary = sceneState.sceneSummary(state);
  assert.deepEqual(new Set(summary.devices.map((d) => d.uid)).size, summary.devices.length, 'uid único');
});

test('lab3d · save/reload preserva pose e conexões', () => {
  const state = canonical();
  const { adapter } = vmOf(state);
  adapter.setPose('cam-02', { x: 1.25, y: 1.4, z: -0.75, yaw: 0.5 });
  const r = adapter.connect({ uid: 'switcher-01', port: 'out-hdmi-2' }, { uid: 'monitor-01', port: 'in-hdmi-2' });
  const saved = JSON.parse(JSON.stringify(adapter.serialize()));
  const fresh = canonical();
  const ad2 = createSceneStateAdapter(fresh, sceneState);
  assert.ok(ad2.hydrate(saved));
  const pose = ad2.getPose('cam-02');
  assert.equal(pose.x, 1.25); assert.equal(pose.z, -0.75); assert.equal(pose.yaw, 0.5);
  const ids = (st) => createSceneStateAdapter(st, sceneState).getCables().map((c) => c.id).sort();
  assert.deepEqual(ids(fresh), ids(state));
  if (r.ok) assert.ok(ids(fresh).includes(r.cable.id));
  // Ida e volta pela bancada 2D (save do jogo) também preserva a pose 3D.
  const back = sceneState.createSceneState({ bench: sceneState.to2DBench(state), venue: state.venue, catalog: CATALOG });
  assert.equal(back.poses['cam-02'].x, 1.25);
  assert.equal(back.poses['cam-02'].z, -0.75);
});

test('lab3d · monitor exibe a fonte de programa decidida por graph.js', () => {
  const state = canonical();
  const { vm } = vmOf(state);
  assert.equal(vm.monitorSource.live, true);
  const first = vm.monitorSource.uid;
  assert.ok(['cam-01', 'cam-02'].includes(first));
  assert.deepEqual(monitorScreenMaterial(vm).emissive.map((v) => Math.round(v * 255)),
    [parseInt(MONITOR_SOURCE_TINT[first].slice(1, 3), 16), parseInt(MONITOR_SOURCE_TINT[first].slice(3, 5), 16), parseInt(MONITOR_SOURCE_TINT[first].slice(5, 7), 16)]);
  const other = first === 'cam-01' ? 'cam-02' : 'cam-01';
  state.bench.routes = { 'switcher-01': { program: { uid: other, port: 'out-hdmi-1' } } };
  const { vm: vm2 } = vmOf(state);
  assert.equal(vm2.monitorSource.uid, other, 'rota de programa troca a fonte do monitor');
  assert.notDeepEqual(monitorScreenMaterial(vm2).emissive, monitorScreenMaterial(vm).emissive);
});

test('lab3d · lotes WebGL2 têm exatamente os triângulos da malha e reaproveitam geometria', () => {
  const state = canonical();
  const { vm } = vmOf(state);
  const scene = buildStudioScene();
  const st = bakeStaticBatch(scene, vm);
  const dyn = bakeDynamicBatch(scene, vm, state);
  const deviceTris = vm.devices.reduce((s, d) => s + (scene.devices.get(d.uid)?.faces.length || 0), 0);
  const staticTris = scene.triangles - [...new Set(scene.devices.values())].reduce((s, m) => s + m.faces.length, 0);
  assert.equal(dyn.batch.triangles, deviceTris + dyn.cableTriangles);
  assert.ok(st.triangles > 0 && st.data().length === st.count * FLOATS);
  assert.ok(dyn.shadows.triangles >= 2 * 10, 'sombras de contato presentes');
  assert.ok(scene.reuse.uniqueMeshes < scene.reuse.devices, 'malhas compartilhadas entre equipamentos iguais');
  assert.ok(staticTris > 0);
  for (const v of dyn.batch.data()) assert.ok(Number.isFinite(v));
});

test('lab3d · projeção GL coincide com a projeção CPU usada na seleção', () => {
  const cam = { yaw: 0.82, pitch: 0.52, dist: 8.4, fov: 50, target: { x: 0, y: 1, z: 0.05 } };
  const w = 1126, h = 833;
  const { vp } = viewProjection(cam, w, h);
  const { eye, right, up, forward } = cameraBasis(cam);
  const focal = (h / 2) / Math.tan(50 * Math.PI / 360);
  for (const p of [[0, 0, 0], [1.2, 0.8, -1.5], [-2.4, 1.9, 2.0]]) {
    const d = [p[0] - eye[0], p[1] - eye[1], p[2] - eye[2]];
    const dt = (a) => a[0] * d[0] + a[1] * d[1] + a[2] * d[2];
    const cpu = { x: w / 2 + (dt(right) * focal) / dt(forward), y: h / 2 - (dt(up) * focal) / dt(forward) };
    const gpu = projectWithMatrix(vp, p, w, h);
    assert.ok(Math.abs(cpu.x - gpu.x) < 0.01 && Math.abs(cpu.y - gpu.y) < 0.01, JSON.stringify({ cpu, gpu }));
  }
});

test('lab3d · cabos curvos nunca atravessam o piso e ligam as portas exatas', () => {
  const a = { x: -1, y: 0.8, z: 0 }, b = { x: 2, y: 0.05, z: 1.5 };
  const pts = cableCurve(a, b, 14);
  assert.equal(pts.length, 15);
  assert.deepEqual(pts[0], [a.x, a.y, a.z]);
  assert.deepEqual(pts[14].map((v) => Math.round(v * 1e6) / 1e6), [b.x, b.y, b.z]);
  assert.ok(pts.every((p) => p[1] >= 0.008));
  assert.ok(pts.some((p) => p[1] < Math.min(a.y, b.y) + 0.01), 'há flecha (catenária)');
});
