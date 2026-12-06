// Contrato 2D/3D: node --test tests/scene-state.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG } from '../src/data/equipment.js';
import {
  SCENE_STATE_VERSION, VIEWS, PROFILES, createSceneState, devicesOf, setDevicePose,
  setDevicePower, portWorldPosition, linkEndpoints, cableLength, cableCost,
  syncFrom2D, to2DBench, sceneSummary, normalizeRef,
} from '../src/data/scene-state.js';

const bench = () => ({
  devices: [
    { uid: 't', type: 'local-tomada', x: 10, y: 20 },
    { uid: 'cam1', type: 'cam-fixa', x: 30, y: 40 },
    { uid: 'net', type: 'local-internet', x: 50, y: 60 },
  ],
  cables: [
    { id: 'ac1', from: { uid: 't', port: 'out-ac-1' }, to: { uid: 'cam1', port: 'in-ac-1' }, type: 'ac' },
    { id: 'sd1', from: { uid: 'cam1', port: 'out-sdi-1' }, to: { uid: 'net', port: 'in-rj45-1' }, type: 'sdi' },
  ],
  budget: 1000,
});
const make = (extra = {}) => createSceneState({ bench: bench(), catalog: CATALOG, ...extra });
const clone = (v) => JSON.parse(JSON.stringify(v));

test('01 createSceneState devolve contrato versionado e imutável', () => {
  const b = bench(), snapshot = clone(b);
  const s = createSceneState({ bench: b, catalog: CATALOG });
  assert.equal(s.version, SCENE_STATE_VERSION);
  assert.equal(s.revision, 0);
  assert.deepEqual(b, snapshot);
  assert.equal(s.budget, undefined, 'camada 3D não copia campos da bancada');
});

test('02 inventário único: bancada e planta com mesmo uid não duplicam', () => {
  const s = make({ venue: { id: 'f1', placements: [
    { uid: 'cam1', type: 'cam-fixa', x: 3, y: 4 }, { uid: 'palco', type: 'local-tomada-palco', x: 9, y: 2 },
  ] } });
  const ids = devicesOf(s).map((d) => d.uid);
  assert.deepEqual(ids, ['t', 'cam1', 'net', 'palco']);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(sceneSummary(s).metrics.deviceCount, 4);
});

test('03 venue como array de tipos reusa uid do equipamento fixo', () => {
  const s = make({ venue: ['local-tomada', 'local-internet', 'local-telao'] });
  const ids = devicesOf(s).map((d) => d.uid);
  assert.ok(ids.includes('t') && ids.includes('net'), 'tomada/internet da bancada não viram duplicatas');
  assert.ok(ids.includes('venue:local-telao'));
});

test('04 pose padrão vem da planta; x/y em pixels da bancada NÃO viram metros', () => {
  const s = make();
  assert.deepEqual(s.poses.cam1, { x: 2, y: 0.9, z: 0, rotationY: 0 });
  const withPlan = make({ venue: { placements: [{ uid: 'cam1', type: 'cam-fixa', x: 7, y: 5 }] } });
  assert.equal(withPlan.poses.cam1.x, 7);
  assert.equal(withPlan.poses.cam1.z, 5);
});

test('05 setDevicePose é puro e arredonda determinísticamente', () => {
  const s = make();
  const next = setDevicePose(s, 'cam1', { x: 1.23456, z: -3.9876, rotationY: 0.5 });
  assert.notEqual(next, s);
  assert.deepEqual(next.poses.cam1, { x: 1.235, y: 0.9, z: -3.988, rotationY: 0.5 });
  assert.deepEqual(s.poses.cam1, { x: 2, y: 0.9, z: 0, rotationY: 0 });
  assert.equal(next.revision, s.revision + 1);
});

test('06 setDevicePose ignora uid inexistente e número inválido', () => {
  const s = make();
  assert.equal(setDevicePose(s, 'fantasma', { x: 1 }), s);
  const next = setDevicePose(s, 'cam1', { x: Number.NaN, z: 'abc' });
  assert.equal(next.poses.cam1.x, 2);
  assert.equal(next.poses.cam1.z, 0);
});

test('07 portWorldPosition respeita rotação Y e índice real da porta', () => {
  const s = make();
  const plain = portWorldPosition(s, 'cam1', 'out-sdi-1');
  const turned = portWorldPosition(setDevicePose(s, 'cam1', { rotationY: Math.PI / 2 }), 'cam1', 'out-sdi-1');
  assert.ok(plain && turned);
  assert.notDeepEqual(plain, turned);
  assert.equal(plain.y, 0.9);
  const second = portWorldPosition(s, 't', 'out-ac-2');
  assert.notEqual(second.x, portWorldPosition(s, 't', 'out-ac-1').x,
    'portas com índices diferentes têm posições diferentes');
});

test('08 portWorldPosition devolve null para referências inexistentes', () => {
  const s = make();
  assert.equal(portWorldPosition(s, 'cam1', 'out-inexistente-1'), null);
  assert.equal(portWorldPosition(s, 'nobody', 'out-sdi-1'), null);
});

test('09 normalizeRef aceita objeto e string uid::porta', () => {
  assert.deepEqual(normalizeRef({ uid: 'cam1', port: 'out-sdi-1' }), { uid: 'cam1', port: 'out-sdi-1' });
  assert.deepEqual(normalizeRef('cam1::out-sdi-1'), { uid: 'cam1', port: 'out-sdi-1' });
  assert.equal(normalizeRef({ uid: 'cam1' }), null);
  assert.equal(normalizeRef(42), null);
});

test('10 linkEndpoints cria id determinístico e não duplica ligação', () => {
  const s = make();
  const a = linkEndpoints(s, { uid: 'cam1', port: 'out-hdmi-1' }, { uid: 'net', port: 'in-rj45-1' });
  const b = linkEndpoints(s, 'net::in-rj45-1', 'cam1::out-hdmi-1');
  assert.equal(a.links.length, 3);
  assert.equal(a.links[2].id, b.links[2].id, 'ordem das pontas não muda o id');
  assert.equal(linkEndpoints(a, { uid: 'cam1', port: 'out-hdmi-1' }, { uid: 'net', port: 'in-rj45-1' }), a);
});

test('11 linkEndpoints rejeita porta fantasma sem criar inventário', () => {
  const s = make();
  assert.equal(linkEndpoints(s, { uid: 'cam1', port: 'nada' }, { uid: 'net', port: 'in-rj45-1' }), s);
  assert.equal(linkEndpoints(s, null, null), s);
  assert.equal(devicesOf(s).length, 3);
});

test('12 mover a câmera no espaço muda comprimento do cabo', () => {
  const s = make();
  const before = cableLength(s, 'sd1');
  const moved = setDevicePose(s, 'cam1', { z: 10 });
  const after = cableLength(moved, 'sd1');
  assert.ok(before < 3 && after > 9, `${before} -> ${after}`);
  assert.equal(cableLength(s, 'sd1'), before, 'estado original intacto');
});

test('13 comprimento considera bônus declarado pela visita ao local', () => {
  const s = make({ venue: { visit: { cableLengthBonus: 4 } } });
  assert.equal(cableLength(s, 'sd1'), Math.round((cableLength(make(), 'sd1') + 4) * 100) / 100);
});

test('14 custo do cabo sobe com a distância e usa preço do tipo', () => {
  const s = make();
  const before = cableCost(s, 'sd1');
  const after = cableCost(setDevicePose(s, 'cam1', { z: 25 }), 'sd1');
  assert.equal(before, 15, 'SDI custa 15 na tabela de portas');
  assert.ok(after > before, `${before} -> ${after}`);
});

test('15 cabos sem ponta conhecida não inventam medida', () => {
  const s = make();
  assert.equal(cableLength(s, 'inexistente'), null);
  assert.equal(cableCost(s, 'inexistente'), 0);
  const linked = linkEndpoints(s, { uid: 'cam1', port: 'out-hdmi-1' }, { uid: 'net', port: 'in-rj45-1' });
  assert.ok(Number.isFinite(cableLength(linked, linked.links[2].id)));
});

test('16 setDevicePower espelha energia na bancada e apaga o sinal na 3D', () => {
  const s = make();
  const before = sceneSummary(s).devices.find((d) => d.uid === 'cam1');
  assert.equal(before.inAir, true);
  const off = setDevicePower(s, 'cam1', false);
  const after = sceneSummary(off).devices.find((d) => d.uid === 'cam1');
  assert.equal(after.powered, false);
  assert.equal(after.inAir, false);
  assert.equal(off.bench.devices.find((d) => d.uid === 'cam1').power, false);
  assert.equal(s.bench.devices.find((d) => d.uid === 'cam1').power, undefined);
});

test('17 motor lógico continua autoridade: tirar AC na 2D apaga a câmera na 3D', () => {
  const s = make();
  const b = bench();
  b.cables = b.cables.filter((c) => c.id !== 'ac1');
  const summary = sceneSummary(syncFrom2D(s, b));
  const cam = summary.devices.find((d) => d.uid === 'cam1');
  assert.equal(cam.active, false);
  assert.equal(cam.inAir, false);
  assert.equal(summary.engine.air.includes('cam1'), false);
});

test('18 syncFrom2D preserva pose dos sobreviventes e descarta uids removidos', () => {
  const moved = setDevicePose(make(), 'cam1', { z: 7 });
  const b = bench();
  b.devices = b.devices.filter((d) => d.uid !== 'net');
  b.cables = b.cables.filter((c) => c.id === 'ac1');
  const next = syncFrom2D(moved, b);
  assert.equal(next.poses.cam1.z, 7);
  assert.equal(next.poses.net, undefined);
  assert.deepEqual(devicesOf(next).map((d) => d.uid), ['t', 'cam1']);
  assert.equal(next.links.some((l) => l.id === 'sd1'), false);
});

test('19 syncFrom2D adiciona equipamento novo com pose padrão', () => {
  const s = make();
  const b = bench();
  b.devices.push({ uid: 'mon1', type: 'monitor', x: 99, y: 99 });
  const next = syncFrom2D(s, b);
  assert.ok(next.poses.mon1);
  assert.notEqual(next.poses.mon1.x, 99, 'pixels da bancada não viram metros');
  assert.equal(devicesOf(next).length, 4);
});

test('20 to2DBench preserva pixels, guarda pose em scene e não cria inventário', () => {
  const s = setDevicePower(setDevicePose(make(), 'cam1', { x: 6, z: 8 }), 'cam1', false);
  const b = to2DBench(s);
  assert.equal(b.devices.length, 3);
  assert.equal(b.cables.length, 2);
  const cam = b.devices.find((d) => d.uid === 'cam1');
  assert.equal(cam.x, 30, 'x/y da bancada continuam pixels');
  assert.equal(cam.y, 40);
  assert.deepEqual(cam.scene, { x: 6, y: 0.9, z: 8, rotationY: 0 });
  assert.equal(cam.power, false);
  assert.equal(b.budget, 1000);
  assert.equal(createSceneState({ bench: b, catalog: CATALOG }).poses.cam1.x, 6, 'round-trip preserva pose');
});

test('21 sceneSummary é determinístico, serializável e traz vistas/perfis', () => {
  const s = make({ venue: { id: 'f1' } });
  s.view = 'inspect'; s.profile = 'alto'; s.selected = 'cam1';
  const one = sceneSummary(s), two = sceneSummary(s);
  assert.deepEqual(one, two);
  assert.equal(JSON.parse(JSON.stringify(one)).metrics.deviceCount, 3);
  assert.equal(one.view, 'inspect');
  assert.equal(one.profile, 'alto');
  assert.equal(one.selected, 'cam1');
  assert.equal(one.venueId, 'f1');
  assert.deepEqual(VIEWS, ['iso', 'top', 'perspective', 'inspect']);
  assert.ok(PROFILES.includes('equilibrado'));
});

test('22 fallback: catálogo vazio e bancada malformada não lançam', () => {
  const s = createSceneState({ bench: { devices: [{ uid: 'x', type: 'desconhecido' }], cables: [] }, catalog: {} });
  const summary = sceneSummary(s);
  assert.equal(summary.metrics.deviceCount, 1);
  assert.equal(summary.metrics.cableCount, 0);
  assert.deepEqual(summary.engine.air, []);
  assert.doesNotThrow(() => sceneSummary(undefined));
  assert.deepEqual(sceneSummary(undefined).devices, []);
});

test('23 cabos vivos só contam sinal de programa com pontas energizadas', () => {
  const s = make();
  const summary = sceneSummary(s);
  const sdi = summary.cables.find((c) => c.id === 'sd1');
  const ac = summary.cables.find((c) => c.id === 'ac1');
  assert.equal(sdi.live, true);
  assert.equal(ac.live, false, 'energia não é programa');
  const off = sceneSummary(setDevicePower(s, 'cam1', false));
  assert.equal(off.cables.find((c) => c.id === 'sd1').live, false);
});

test('24 limites de comprimento e métricas de planta são relatados', () => {
  const s = make({ venue: { measurements: { hdmiMax: 5 }, limits: { sdi: 3 } } });
  const withHdmi = {
    ...s,
    bench: { ...s.bench, cables: [...s.bench.cables,
      { id: 'hd1', from: { uid: 'cam1', port: 'out-hdmi-1' }, to: { uid: 'net', port: 'in-rj45-1' }, type: 'hdmi' }] },
    links: [...s.links, { id: 'hd1', cableId: 'hd1', from: { uid: 'cam1', port: 'out-hdmi-1' },
      to: { uid: 'net', port: 'in-rj45-1' }, type: 'hdmi', declared: true }],
  };
  const far = setDevicePose(withHdmi, 'cam1', { z: 12 });
  const summary = sceneSummary(far);
  assert.equal(summary.metrics.overLimit, 2, 'SDI e HDMI passam dos limites declarados');
  assert.ok(summary.metrics.totalLength > 12);
  assert.ok(summary.metrics.maxLength > 10);
  assert.deepEqual(summary.metrics.bounds, { width: 20, depth: 12 });
});
