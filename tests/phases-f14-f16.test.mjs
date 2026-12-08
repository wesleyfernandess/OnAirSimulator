// Fases F14-F16 extraídas da homologação: registro, i18n, referências e negativos.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BRIEFINGS, UPCOMING } from '../src/data/briefings.js';
import { REFERENCES } from '../src/data/solutions.js';
import { PHASES_F14_F16 } from '../src/data/phases-f14-f16.js';
import { CATALOG } from '../src/data/equipment.js';
import { evaluate, bill, findProblem, onAir, applyDifficulty } from '../src/engine/graph.js';

const IDS = ['f14-entrevista', 'f15-podcast-4', 'f16-congresso'];
const LANGS = ['pt', 'en', 'es'];
const phase = (id) => BRIEFINGS.find((b) => b.id === id);
const req = (state, b, id) => evaluate(CATALOG, state, b).reqs.find((r) => r.id === id);
const clone = (o) => JSON.parse(JSON.stringify(o));
const tr = (v, where) => {
  assert.ok(v && typeof v === 'object' && !Array.isArray(v), `${where}: não é tradução`);
  for (const c of LANGS) assert.ok(typeof v[c] === 'string' && v[c].trim(), `${where}: falta ${c}`);
};
const withoutType = (s, type) => {
  const uids = new Set(s.devices.filter((d) => d.type === type).map((d) => d.uid));
  return { devices: s.devices.filter((d) => !uids.has(d.uid)), cables: s.cables.filter((c) => !uids.has(c.from.uid) && !uids.has(c.to.uid)) };
};

test('F14-F16: três fases registradas uma única vez, empilhadas sobre F11-F13', () => {
  assert.deepEqual(PHASES_F14_F16.map((p) => p.id), IDS);
  for (const id of IDS) {
    assert.equal(BRIEFINGS.filter((b) => b.id === id).length, 1, id);
    assert.equal(phase(id), PHASES_F14_F16.find((p) => p.id === id));
  }
  assert.deepEqual(BRIEFINGS.map((b) => b.minLevel).filter((n) => n >= 14).slice(0, 3), [14, 15, 16]);
  // A campanha agora anuncia a próxima fase, não uma das que acabaram de entrar no catálogo.
  assert.deepEqual(UPCOMING.map((u) => u.id), ['f17-volei']);
  for (const u of UPCOMING) assert.ok(!IDS.includes(u.id), `${u.id} anunciada e jogável ao mesmo tempo`);
});

test('F14-F16: rótulos próprios (sem colisão com fases antigas no mapa reverso)', () => {
  const ours = PHASES_F14_F16.flatMap((p) => p.requirements.map((r) => r.label.pt));
  assert.equal(new Set(ours).size, ours.length, 'rótulo repetido entre F14-F16');
  for (const b of BRIEFINGS) {
    if (IDS.includes(b.id)) continue;
    for (const r of b.requirements) {
      assert.ok(!ours.includes(r.label.pt), `rótulo de ${b.id} colide: ${r.label.pt}`);
    }
  }
});

test('F14-F16: contexto, orçamento e i18n completo', () => {
  for (const p of PHASES_F14_F16) {
    for (const k of ['title', 'chapter', 'client', 'summary']) tr(p[k], `${p.id}.${k}`);
    assert.ok(p.budget > 0, `${p.id}: sem verba`);
    assert.deepEqual(p.stars, { efficiency: 1.05, mistakes: 0 }, p.id);
    assert.ok(p.venue.length > 0, `${p.id}: venue inválido`);
    for (const [i, r] of p.rundown.entries()) {
      tr(r[1], `${p.id}.rundown${i}.item`); tr(r[2], `${p.id}.rundown${i}.detail`);
    }
    for (const [i, n] of p.notes.entries()) tr(n, `${p.id}.notes${i}`);
    for (const r of p.requirements) { tr(r.label, `${p.id}.${r.id}.label`); tr(r.hint, `${p.id}.${r.id}.hint`); }
    const texts = [...p.notes, ...p.rundown.flatMap((r) => [r[1], r[2]]), ...p.requirements.flatMap((r) => [r.label, r.hint]), p.title, p.client, p.summary, p.chapter];
    for (const v of texts) for (const c of LANGS) {
      assert.ok(!/\$\s?\d/.test(v[c]), `${p.id}: valor fixo em texto (${c})`);
      assert.ok(!/r[ée]gie/i.test(v[c]), `${p.id}: use "house mix" (${c})`);
      if (v.pt.includes('house mix')) assert.ok(v[c].includes('house mix'), `${p.id}: "house mix" em ${c}`);
    }
    for (const r of p.requirements) assert.equal(`${r.label}`, r.label.pt, `${p.id}/${r.id}: rótulo no motor deve ser pt`);
  }
});

test('F14-F16: solução de referência aprovada em fácil, normal e profissional', () => {
  for (const id of IDS) {
    const b = phase(id);
    assert.equal(typeof REFERENCES[id], 'function', `${id}: sem referência`);
    const s = REFERENCES[id]();
    assert.equal(findProblem(CATALOG, s, b), null, `${id}: findProblem`);
    const r = evaluate(CATALOG, s, b);
    assert.ok(r.reqs.every((q) => q.ok), `${id}: ${r.reqs.filter((q) => !q.ok).map((q) => q.id).join(',')}`);
    assert.ok(onAir(CATALOG, s).size > 0, `${id}: sem sinal no ar`);
    assert.ok(bill(CATALOG, s).total <= b.budget, `${id}: acima da verba`);
    for (const d of ['facil', 'normal', 'profissional']) {
      const P = applyDifficulty(b, d);
      assert.ok(evaluate(CATALOG, s, P).reqs.every((q) => q.ok), `${id}/${d}`);
    }
  }
});

test('F14-F16: referência com cabos válidos (saída→entrada do mesmo tipo, porta única)', () => {
  for (const id of IDS) {
    const s = REFERENCES[id](), used = new Set();
    for (const c of s.cables) {
      const from = s.devices.find((d) => d.uid === c.from.uid), to = s.devices.find((d) => d.uid === c.to.uid);
      const pf = CATALOG[from.type].ports.find((p) => p.id === c.from.port), pt = CATALOG[to.type].ports.find((p) => p.id === c.to.port);
      assert.ok(pf?.dir === 'out' && pt?.dir === 'in', `${id}/${c.id}: direção`);
      assert.equal(pf.type, pt.type, `${id}/${c.id}: tipo`);
      assert.equal(c.type, pf.type, `${id}/${c.id}: cabo`);
      for (const k of [`${c.from.uid}:${c.from.port}`, `${c.to.uid}:${c.to.port}`]) { assert.ok(!used.has(k), `${id}: porta ${k} repetida`); used.add(k); }
    }
  }
});

test('F14-F16: sem energia, sem câmeras ou sem internet a referência não passa', () => {
  for (const id of IDS) {
    const b = phase(id), s = REFERENCES[id]();
    const before = evaluate(CATALOG, s, b).reqs.filter((q) => q.ok).length;
    const off = { ...s, cables: s.cables.filter((c) => c.type !== 'ac') };
    assert.ok(evaluate(CATALOG, off, b).reqs.filter((q) => q.ok).length < before, `${id}: sem energia ainda aprovou`);
    const nocam = withoutType(clone(s), 'cam-fixa');
    assert.equal(req(nocam, b, 'cams').ok, false, `${id}: sem câmeras ainda aprovou`);
    const net = s.devices.find((d) => d.type === 'local-internet');
    const nonet = { ...s, cables: s.cables.filter((c) => c.to.uid !== net.uid) };
    assert.equal(evaluate(CATALOG, nonet, b).allOk, false, `${id}: sem internet ainda aprovou`);
  }
});

test('negativos específicos: cada requisito-chave cai quando seu equipamento sai', () => {
  const cases = [
    ['f14-entrevista', 'ifb-tx', ['return']],
    ['f14-entrevista', 'ifb-rx', ['return']],
    ['f14-entrevista', 'rx-4ch', ['lapel', 'mics']],
    ['f15-podcast-4', 'amp-fone-rack', ['returns']],
    ['f15-podcast-4', 'gravador-audio', ['rec-audio']],
    ['f15-podcast-4', 'tripe-mic', ['stands']],
    ['f16-congresso', 'stagebox-analogico', ['stagebox', 'mics']],
    ['f16-congresso', 'dist-audio', ['returns', 'iem']],
    ['f16-congresso', 'caixa-ativa', ['pa']],
    ['f16-congresso', 'receptor-iem', ['iem']],
    ['f16-congresso', 'switcher-hibrido', ['sdi', 'mixer']]
  ];
  for (const [id, type, failing] of cases) {
    const s = withoutType(clone(REFERENCES[id]()), type);
    for (const rid of failing) assert.equal(req(s, phase(id), rid).ok, false, `${id}/${rid}: ${type} removido e ainda aprovou`);
  }
});
