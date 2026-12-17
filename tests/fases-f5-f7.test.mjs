// Fases 5 a 7 (show, futsal, webinar), trazidas da branch do Eddy (PR 3 de docs/contratos/integracao-eddy.md).
// A referência de cada fase já é coberta em engine.test.mjs (requisitos, 3 estrelas nas 3 dificuldades,
// findProblem null). Aqui: integridade dos dados, balanceamento e negativos adaptados do Eddy.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG, EQUIPMENT } from '../src/data/equipment.js';
import { PORTS } from '../src/data/ports.js';
import { BRIEFINGS, UPCOMING } from '../src/data/briefings.js';
import { REFERENCES } from '../src/data/solutions.js';
import { evaluate, bill, computeActive, canConnect } from '../src/engine/graph.js';

const NEW = ['f5-show', 'f6-futsal', 'f7-webinar'];
const CHECK_TYPES = new Set(['reach', 'count', 'perRole', 'fed', 'via', 'shows', 'through', 'bypass', 'monitor', 'budget', 'allActive', 'operated']);
const phase = (id) => BRIEFINGS.find((b) => b.id === id);
const req = (state, b, id) => evaluate(CATALOG, state, b).reqs.find((r) => r.id === id);
const clone = (o) => JSON.parse(JSON.stringify(o));
const unplug = (state, uid) => ({ ...state, cables: state.cables.filter((c) => c.to.uid !== uid) });

test('fases 5–7: jogáveis, em ordem, com nível 5, 6 e 7 e UPCOMING vazio', () => {
  const ids = BRIEFINGS.map((b) => b.id);
  assert.deepEqual(ids.slice(0, 7), ['f1-forum', 'f2-podcast', 'f3-culto', 'f4-culto-completo', ...NEW]);
  assert.deepEqual(NEW.map((id) => phase(id).minLevel), [5, 6, 7]);
  for (const u of UPCOMING) assert.ok(!ids.includes(u.id), `${u.id} anunciada e jogável ao mesmo tempo`);
  assert.deepEqual(UPCOMING, [], 'todas as fases elegíveis são jogáveis');
  assert.equal(UPCOMING.length, 0, 'nenhuma fase jogável pode ser anunciada');
});

test('fases 5–7: requisitos só com checks, roles e cabos que existem no motor e no catálogo', () => {
  const roles = new Set(EQUIPMENT.flatMap((e) => e.roles));
  for (const id of NEW) {
    const b = phase(id), seen = new Set();
    assert.ok(b.rundown.length >= 4 && b.notes.length >= 3, `${id}: roteiro ou notas curtos`);
    for (const v of b.venue ?? []) assert.ok(CATALOG[v]?.fixed, `${id}: venue ${v} não é equipamento fixo`);
    for (const r of b.requirements) {
      assert.ok(!seen.has(r.id), `${id}: requisito repetido ${r.id}`); seen.add(r.id);
      assert.ok(r.label?.pt?.trim() && r.hint?.pt?.trim(), `${id}/${r.id}: sem label ou dica`);
      assert.ok(CHECK_TYPES.has(r.check.type), `${id}/${r.id}: check ${r.check.type}`);
      for (const role of [r.check.role, r.check.per, r.check.via, r.check.source].filter(Boolean)) {
        assert.ok(roles.has(role), `${id}/${r.id}: nenhum equipamento tem o role ${role}`);
      }
      if (r.check.type === 'via') assert.ok(PORTS[r.check.cable], `${id}/${r.id}: cabo ${r.check.cable}`);
    }
  }
});

test('fases 5–7: textos sem "régie", sem valor fixo de verba e em $', () => {
  for (const id of NEW) {
    const b = phase(id);
    const text = JSON.stringify([b.title, b.client, b.summary, b.rundown, b.notes, b.requirements.map((r) => [r.label, r.hint])]);
    assert.ok(!/r[ée]gie/i.test(text), `${id}: use "house mix"`);
    assert.ok(!/(R\$|\$\s?\d)/.test(text), `${id}: valor fixo de verba no texto`);
    assert.ok(b.notes.some((n) => n.pt.includes('a verba do briefing')), `${id}: nota de verba`);
  }
});

test('fases 5–7: verba ≈ referência × 1,15, efficiency 1.05 e nenhum encaixe errado tolerado', () => {
  for (const id of NEW) {
    const b = phase(id), cost = bill(CATALOG, REFERENCES[id]()).total;
    const ratio = b.budget / cost;
    assert.ok(ratio >= 1.12 && ratio <= 1.18, `${id}: verba ${b.budget} / referência ${cost} = ${ratio.toFixed(3)}`);
    assert.deepEqual(b.stars, { efficiency: 1.05, mistakes: 0 }, id);
  }
});

test('referências 5–7: todo cabo liga saída em entrada do mesmo tipo, uma ligação por porta', () => {
  for (const id of NEW) {
    const s = REFERENCES[id](), used = new Set();
    for (const c of s.cables) {
      const from = s.devices.find((d) => d.uid === c.from.uid), to = s.devices.find((d) => d.uid === c.to.uid);
      const pf = CATALOG[from.type].ports.find((p) => p.id === c.from.port), pt = CATALOG[to.type].ports.find((p) => p.id === c.to.port);
      assert.ok(pf?.dir === 'out' && pt?.dir === 'in', `${id}/${c.id}: direção`);
      assert.equal(pf.type, pt.type, `${id}/${c.id}: tipo`);
      assert.equal(c.type, pf.type, `${id}/${c.id}: tipo do cabo`);
      for (const k of [`${c.from.uid}:${c.from.port}`, `${c.to.uid}:${c.to.port}`]) { assert.ok(!used.has(k), `${id}: porta ${k} repetida`); used.add(k); }
    }
  }
});

// ---- Fase 5 ----
test('negativo F5: câmera de cinema sem lente não liga e derruba câmeras, plano de detalhe e energia', () => {
  const b = phase('f5-show'), s = REFERENCES[b.id]();
  const cine = s.devices.find((d) => d.type === 'cam-cinema');
  const t = { ...s, cables: s.cables.filter((c) => !(c.to.uid === cine.uid && c.type === 'lente')) };
  assert.equal(computeActive(CATALOG, t).get(cine.uid), false);
  for (const id of ['cine', 'cams', 'power']) assert.equal(req(t, b, id).ok, false, id);
});

test('negativo F5: TVs ligadas numa câmera, e não no corte, não mostram o programa', () => {
  const b = phase('f5-show'), s = clone(REFERENCES[b.id]());
  const tvs = s.devices.filter((d) => d.type === 'tv-retorno').map((d) => d.uid);
  const cam = s.devices.find((d) => d.type === 'cam-fixa');
  s.cables = s.cables.filter((c) => !tvs.includes(c.to.uid) || c.type === 'ac');
  s.cables.push({ id: 'x', from: { uid: cam.uid, port: 'out-hdmi-1' }, to: { uid: tvs[0], port: 'in-hdmi-1' }, type: 'hdmi' });
  assert.equal(req(s, b, 'tv').ok, false);
  assert.equal(req(s, b, 'tv').detail, '0/2');
});

test('negativo F5: fones sem o amplificador recebendo a mesa ficam mudos', () => {
  const b = phase('f5-show'), s = REFERENCES[b.id]();
  const amp = s.devices.find((d) => d.type === 'amp-fone');
  const t = { ...s, cables: s.cables.filter((c) => !(c.to.uid === amp.uid && c.type === 'xlr')) };
  assert.equal(req(t, b, 'fones').ok, false);
});

test('negativo F5: sem coordenador técnico a fase não fecha', () => {
  const b = phase('f5-show'), s = REFERENCES[b.id]();
  const t = { ...s, devices: s.devices.filter((d) => d.type !== 'coordenador') };
  assert.equal(req(t, b, 'coord').ok, false);
});

// ---- Fase 6 ----
test('negativo F6: replay sem câmera na entrada não cumpre o requisito', () => {
  const b = phase('f6-futsal'), s = REFERENCES[b.id]();
  const replay = s.devices.find((d) => d.type === 'servidor-replay');
  const t = { ...s, cables: s.cables.filter((c) => c.to.uid !== replay.uid || c.type === 'ac') };
  assert.equal(req(t, b, 'replay-in').ok, false);
  assert.equal(req(t, b, 'replay').ok, true, 'o replay ainda chega no ar, mas não grava nada');
});

test('negativo F6: montagem do Eddy (câmera do gol só chega ao corte pelo replay) falha só o requisito ao vivo', () => {
  const b = phase('f6-futsal'), s = REFERENCES[b.id]();
  const cap = s.devices.find((d) => d.type === 'cap-sdi');
  // Tira o cabo SDI direto da câmera do gol: ela continua no ar, mas só passando pelo servidor de replay.
  const t = { ...s, cables: s.cables.filter((c) => !(c.to.uid === cap.uid && c.to.port === 'in-sdi-3')) };
  const failing = evaluate(CATALOG, t, b).reqs.filter((r) => !r.ok);
  assert.deepEqual(failing.map((r) => r.id), ['ao-vivo']);
  assert.equal(failing[0].detail, '2/3');
  assert.equal(req(t, b, 'cams').ok, true, 'a câmera ainda chega no ar pelo replay');
});

test('F6: referência usa as tomadas do outro lado (local-tomada-remota) e passa o requisito ao vivo', () => {
  const b = phase('f6-futsal'), s = REFERENCES[b.id]();
  assert.ok(b.venue.includes('local-tomada-remota') && !b.venue.includes('local-tomada-palco'));
  assert.ok(s.devices.some((d) => d.type === 'local-tomada-remota'));
  assert.equal(req(s, b, 'ao-vivo').ok, true);
  assert.equal(req(s, b, 'ao-vivo').detail, '3/3');
});

test('negativo F6: replay sem saída para o corte não chega no ar', () => {
  const b = phase('f6-futsal'), s = REFERENCES[b.id]();
  const replay = s.devices.find((d) => d.type === 'servidor-replay');
  const t = { ...s, cables: s.cables.filter((c) => c.from.uid !== replay.uid) };
  assert.equal(req(t, b, 'replay').ok, false);
});

test('negativo F6: câmera do outro lado sem cabo SDI até a house mix não conta', () => {
  const b = phase('f6-futsal'), s = REFERENCES[b.id]();
  const cap = s.devices.find((d) => d.type === 'cap-sdi');
  // Câmera de acompanhamento sem o cabo SDI até a placa: some do ar e a contagem de SDI cai para 2/3.
  const t = { ...s, cables: s.cables.filter((c) => !(c.to.uid === cap.uid && c.to.port === 'in-sdi-2')) };
  assert.equal(req(t, b, 'sdi').ok, false);
  assert.equal(req(t, b, 'sdi').detail, '2/3');
  assert.equal(req(t, b, 'cams').ok, false);
});

test('negativo F6: sem operador de replay e com 1 cinegrafista só a equipe não fecha', () => {
  const b = phase('f6-futsal'), s = REFERENCES[b.id]();
  let first = true;
  const devices = s.devices.filter((d) => d.type !== 'operador-replay' && !(d.type === 'cinegrafista' && (first ? (first = false, true) : false)));
  const t = { ...s, devices };
  assert.equal(req(t, b, 'replay-op').ok, false);
  assert.equal(req(t, b, 'crew').ok, false);
});

// ---- Fase 7 ----
test('negativo F7: notebook direto na internet não passa pelo corte', () => {
  const b = phase('f7-webinar'), s = REFERENCES[b.id]();
  const nb = s.devices.find((d) => d.type === 'notebook');
  const net = s.devices.find((d) => d.type === 'local-internet');
  const t = { ...s, cables: s.cables.filter((c) => c.to.uid !== net.uid && !(c.from.uid === nb.uid && c.type === 'hdmi')) };
  t.cables.push({ id: 'x', from: { uid: nb.uid, port: 'out-rj45-1' }, to: { uid: net.uid, port: 'in-rj45-1' }, type: 'rj45' });
  assert.equal(req(t, b, 'slides').ok, true, 'os slides chegam na internet...');
  assert.equal(req(t, b, 'slides-corte').ok, false, '...mas sem passar pelo corte');
});

test('negativo F7: sem caminho para a internet a fase não passa', () => {
  const b = phase('f7-webinar'), s = REFERENCES[b.id]();
  const net = s.devices.find((d) => CATALOG[d.type].roles.includes('internet'));
  assert.equal(evaluate(CATALOG, unplug(s, net.uid), b).allOk, false);
});

test('negativo F7: sem o monitor o requisito de multiview não passa', () => {
  const b = phase('f7-webinar'), s = REFERENCES[b.id]();
  const mon = s.devices.find((d) => d.type === 'monitor');
  const t = { devices: s.devices.filter((d) => d.uid !== mon.uid), cables: s.cables.filter((c) => c.from.uid !== mon.uid && c.to.uid !== mon.uid) };
  assert.equal(req(t, b, 'mv').ok, false);
});

test('negativo F7: microfone de mão no lugar do headset não cumpre o pedido de mãos livres', () => {
  const b = phase('f7-webinar'), s = clone(REFERENCES[b.id]());
  const mic = s.devices.find((d) => d.type === 'mic-headset');
  mic.type = 'mic-fio';
  assert.equal(req(s, b, 'headset').ok, false);
});

test('negativo F7: headset (XLR) não encaixa em entrada HDMI', () => {
  const s = { devices: [{ uid: 'm', type: 'mic-headset' }, { uid: 'sw', type: 'switcher' }], cables: [] };
  const r = canConnect(CATALOG, s, { uid: 'm', port: 'out-xlr-1' }, { uid: 'sw', port: 'in-hdmi-1' });
  assert.equal(r.ok, false);
  assert.equal(r.reason, 'type');
});
