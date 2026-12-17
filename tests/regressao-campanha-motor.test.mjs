// Regressões das correções de coerência objetivo x validação:
// C31/C30 link redundante precisa de sinal chegando no destino de internet/bonding;
// C13 exige 2 câmeras; C15 exige 4 computadores de jogo (role game-pc);
// F8 exige controlador de PTZ; F10 exige 5 microfones (4 candidatos + apresentador).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG } from '../src/data/equipment.js';
import { BRIEFINGS } from '../src/data/briefings.js';
import { evaluate } from '../src/engine/graph.js';
import { referenceC31 } from '../src/data/solutions-c31.js';
import { referenceC30 } from '../src/data/solutions-c28-c30.js';
import { referenceC13, referenceC15 } from '../src/data/solutions-c13-c15.js';
import { referenceF8, referenceF10 } from '../src/data/solutions-f8-f10.js';

const clone = (s) => ({
  devices: s.devices.map((d) => ({ ...d })),
  cables: s.cables.map((c) => ({ ...c, from: { ...c.from }, to: { ...c.to } })),
});
const brief = (id) => BRIEFINGS.find((b) => b.id === id);
const checkOk = (s, id, req) => evaluate(CATALOG, s, brief(id)).reqs.find((r) => r.id === req)?.ok;
const dropDevices = (s, types) => {
  const gone = new Set(s.devices.filter((d) => types.includes(d.type)).map((d) => d.uid));
  return {
    devices: s.devices.filter((d) => !gone.has(d.uid)),
    cables: s.cables.filter((c) => !gone.has(c.from.uid) && !gone.has(c.to.uid)),
  };
};

test('C31: backup de internet falha quando o sinal de programa não chega aos destinos de internet', () => {
  const id = 'c31-estudio-ptz-remoto';
  assert.equal(checkOk(referenceC31(), id, 'backup'), true);
  const s = clone(referenceC31());
  const dests = new Set(s.devices
    .filter((d) => (CATALOG[d.type].roles || []).some((r) => r === 'internet' || r === 'bonding'))
    .map((d) => d.uid));
  s.cables = s.cables.filter((c) => !dests.has(c.to.uid));
  assert.equal(checkOk(s, id, 'backup'), false, 'sem cabo de programa o backup passou');
});

test('C30: link redundante exige sinal de programa chegando no roteador de bonding', () => {
  const id = 'c30-final-esportiva';
  assert.equal(checkOk(referenceC30(), id, 'backup'), true);
  const s = clone(referenceC30());
  const dests = new Set(s.devices
    .filter((d) => (CATALOG[d.type].roles || []).includes('bonding'))
    .map((d) => d.uid));
  assert.ok(dests.size > 0, 'referência C30 sem roteador de bonding');
  s.cables = s.cables.filter((c) => !dests.has(c.to.uid));
  assert.equal(checkOk(s, id, 'backup'), false, 'sem cabo de programa o bonding passou');
});

test('C13: uma única câmera não fecha o requisito de 2 câmeras', () => {
  const id = 'c13-documentario-campo';
  assert.equal(checkOk(referenceC13(), id, 'cams'), true);
  assert.equal(checkOk(dropDevices(referenceC13(), ['cam-pov']), id, 'cams'), false);
});

test('C15: quatro PCs comuns não substituem os 4 computadores de jogo', () => {
  const id = 'c15-arena-esports-2';
  assert.equal(checkOk(referenceC15(), id, 'game-feeds'), true);
  const s = clone(referenceC15());
  s.devices = s.devices.map((d) => (d.type === 'pc-jogo' ? { ...d, type: 'pc' } : d));
  assert.equal(checkOk(s, id, 'game-feeds'), false);
});

test('F8: câmera PTZ sem controlador não fecha o requisito do controle', () => {
  const id = 'f8-camara';
  assert.equal(checkOk(referenceF8(), id, 'ptz-ctrl'), true);
  assert.equal(checkOk(dropDevices(referenceF8(), ['controlador-ptz']), id, 'ptz-ctrl'), false);
});

test('F10: quatro microfones não bastam (apresentador também precisa de microfone)', () => {
  const id = 'f10-debate';
  assert.equal(checkOk(referenceF10(), id, 'mics'), true);
  assert.equal(checkOk(dropDevices(referenceF10(), ['mic-fio']), id, 'mics'), false);
});
