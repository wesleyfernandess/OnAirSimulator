// Regressões do motor achadas na homologação: o corte não empresta o tipo de cabo da fonte,
// e o monitor pode ser alimentado por distribuidor.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG } from '../src/data/equipment.js';
import { canConnect, computeActive, reachedVia, evaluate } from '../src/engine/graph.js';

const dev = (uid, type) => ({ uid, type });
const wire = (s, a, ap, b, bp, type) => {
  const r = canConnect(CATALOG, s, { uid: a, port: ap }, { uid: b, port: bp });
  assert.ok(r.ok, `${a}:${ap} -> ${b}:${bp}: ${r.msg}`);
  s.cables.push({ id: `${a}-${ap}-${b}-${bp}`, type, from: { uid: a, port: ap }, to: { uid: b, port: bp } });
};

test('catálogo: o computador de corte não é servidor de playout', () => {
  assert.equal(CATALOG.pc.roles.includes('playout'), false);
  assert.ok(CATALOG['servidor-playback'].roles.includes('playout'));
  assert.ok(CATALOG['servidor-playback-4'].roles.includes('playout'));
});

test('motor: cabo na saída do corte não conta como conexão da câmera', () => {
  const s = { devices: [dev('tom', 'local-tomada'), dev('net', 'local-internet'), dev('r1', 'regua'),
    dev('sw', 'switcher'), dev('cam', 'cam-fixa'), dev('cv', 'conv-hdmi-sdi'), dev('enc', 'encoder-sdi')], cables: [] };
  wire(s, 'tom', 'out-ac-1', 'r1', 'in-ac-1', 'ac');
  for (const [i, u] of [[1, 'sw'], [2, 'cam'], [3, 'cv'], [4, 'enc']]) wire(s, 'r1', `out-ac-${i}`, u, 'in-ac-1', 'ac');
  wire(s, 'cam', 'out-hdmi-1', 'sw', 'in-hdmi-1', 'hdmi');
  wire(s, 'sw', 'out-hdmi-1', 'cv', 'in-hdmi-1', 'hdmi');
  wire(s, 'cv', 'out-sdi-1', 'enc', 'in-sdi-1', 'sdi');
  wire(s, 'enc', 'out-rj45-1', 'net', 'in-rj45-1', 'rj45');
  const active = computeActive(CATALOG, s);
  assert.ok(active.get('cam'), 'a câmera precisa estar ativa');
  // HDMI é a conexão real da câmera (antes do corte)
  assert.ok(reachedVia(CATALOG, s, 'camera', 'hdmi', active).has('cam'));
  // SDI só existe depois da mesa de corte: não é a câmera chegando por SDI
  assert.equal(reachedVia(CATALOG, s, 'camera', 'sdi', active).has('cam'), false);
});

test('motor: monitor alimentado por distribuidor conta como monitor do programa', () => {
  const s = { devices: [dev('tom', 'local-tomada'), dev('net', 'local-internet'), dev('r1', 'regua'), dev('r2', 'regua'),
    dev('pc', 'pc'), dev('cv', 'conv-hdmi-sdi'), dev('enc', 'encoder-sdi'),
    dev('dist', 'dist-hdmi'), dev('mon', 'monitor')], cables: [] };
  wire(s, 'tom', 'out-ac-1', 'r1', 'in-ac-1', 'ac');
  wire(s, 'tom', 'out-ac-2', 'r2', 'in-ac-1', 'ac');
  for (const [i, u] of [[1, 'pc'], [2, 'cv'], [3, 'enc']]) wire(s, 'r1', `out-ac-${i}`, u, 'in-ac-1', 'ac');
  for (const [i, u] of [[1, 'dist'], [2, 'mon']]) wire(s, 'r2', `out-ac-${i}`, u, 'in-ac-1', 'ac');
  wire(s, 'pc', 'out-hdmi-1', 'cv', 'in-hdmi-1', 'hdmi');
  wire(s, 'cv', 'out-sdi-1', 'enc', 'in-sdi-1', 'sdi');
  wire(s, 'enc', 'out-rj45-1', 'net', 'in-rj45-1', 'rj45');
  // monitor recebe do distribuidor, que recebe da mesa
  wire(s, 'pc', 'out-hdmi-2', 'dist', 'in-hdmi-1', 'hdmi');
  wire(s, 'dist', 'out-hdmi-1', 'mon', 'in-hdmi-1', 'hdmi');
  const b = { id: 't', requirements: [{ id: 'mv', check: { type: 'monitor' } }] };
  const ev = evaluate(CATALOG, s, b);
  assert.ok(ev.reqs[0].ok, `monitor via distribuidor: ${ev.reqs[0].detail}`);
});
