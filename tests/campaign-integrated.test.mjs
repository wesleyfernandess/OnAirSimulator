// Campanha consolidada: C1-C31 + F8-F16 em UMA funcionalidade jogável.
// Provas: registro único, fases selecionáveis/iniciáveis/concluíveis, referências nas três
// dificuldades, rótulos únicos no mapa reverso de engmsg.js, UPCOMING sem fase jogável e
// compatibilidade com saves antigos (sem campo `difficulty`).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BRIEFINGS, UPCOMING, DIFFICULTIES, DEFAULT_DIFFICULTY } from '../src/data/briefings.js';
import { CATALOG, EQUIPMENT } from '../src/data/equipment.js';
import { PORTS } from '../src/data/ports.js';
import { REFERENCES } from '../src/data/solutions.js';
import { CAMPAIGN_C1_C3 } from '../src/data/campaign-c1-c3.js';
import { CAMPAIGN_C4_C6 } from '../src/data/campaign-c4-c6.js';
import { CAMPAIGN_C7_C9 } from '../src/data/campaign-c7-c9.js';
import { CAMPAIGN_C10_C12 } from '../src/data/campaign-c10-c12.js';
import { CAMPAIGN_C13_C15 } from '../src/data/campaign-c13-c15.js';
import { CAMPAIGN_C16_C18 } from '../src/data/campaign-c16-c18.js';
import { CAMPAIGN_C19_C21 } from '../src/data/campaign-c19-c21.js';
import { CAMPAIGN_C22_C24 } from '../src/data/campaign-c22-c24.js';
import { CAMPAIGN_C25_C27 } from '../src/data/campaign-c25-c27.js';
import { CAMPAIGN_C28_C30 } from '../src/data/campaign-c28-c30.js';
import { CAMPAIGN_C31 } from '../src/data/campaign-c31.js';
import { applyDifficulty, applyResult, bill, evaluate, findProblem, savedDifficulty, stars } from '../src/engine/graph.js';
import { dataText } from '../src/ui/engmsg.js';
import { tx } from '../src/i18n/i18n.js';

const MODULES = [
  CAMPAIGN_C1_C3, CAMPAIGN_C4_C6, CAMPAIGN_C7_C9, CAMPAIGN_C10_C12, CAMPAIGN_C13_C15,
  CAMPAIGN_C16_C18, CAMPAIGN_C19_C21, CAMPAIGN_C22_C24, CAMPAIGN_C25_C27, CAMPAIGN_C28_C30, CAMPAIGN_C31
];
const C = MODULES.flat();
const IDS = C.map((b) => b.id);
const F = BRIEFINGS.filter((b) => /^f\d+-/.test(b.id));
const byId = (id) => BRIEFINGS.find((b) => b.id === id);
const isText = (v) => v && typeof v === 'object' && typeof v.pt === 'string';
const mount = (state, tag) => {
  const devices = new Map(state.devices.map((d) => [d.uid, d]));
  const used = new Set();
  for (const d of state.devices) assert.ok(CATALOG[d.type], `${tag}: equipamento ${d.type} fora do catálogo`);
  for (const c of state.cables) {
    const from = devices.get(c.from.uid), to = devices.get(c.to.uid);
    assert.ok(from && to, `${tag}: ponta inexistente`);
    const pf = CATALOG[from.type].ports.find((p) => p.id === c.from.port);
    const pt = CATALOG[to.type].ports.find((p) => p.id === c.to.port);
    assert.ok(pf && pt, `${tag}: porta inexistente (${c.from.port} → ${c.to.port})`);
    assert.equal(pf.dir, 'out', `${tag}: origem não é saída`);
    assert.equal(pt.dir, 'in', `${tag}: destino não é entrada`);
    assert.equal(pf.type, pt.type, `${tag}: tipos diferentes`);
    for (const ref of [c.from, c.to]) {
      const key = `${ref.uid}/${ref.port}`;
      assert.ok(!used.has(key), `${tag}: porta repetida ${key}`);
      used.add(key);
    }
  }
};

test('campanha integrada: 31 fases C e F8-F16 registradas uma única vez', () => {
  assert.equal(MODULES.length, 11);
  assert.equal(C.length, 31);
  assert.deepEqual([...new Set(IDS)], IDS);
  for (const id of IDS) {
    assert.equal(BRIEFINGS.filter((b) => b.id === id).length, 1, `${id}: registro duplicado ou ausente`);
    assert.equal(byId(id), C.find((b) => b.id === id), `${id}: registro não aponta para o módulo`);
  }
  for (const id of ['f8-camara', 'f11-formatura', 'f14-entrevista', 'f16-congresso']) assert.ok(byId(id), `${id}: F8-F16 ausente da base`);
  assert.equal(F.length, 16, 'F1-F16 preservadas');
  assert.equal(BRIEFINGS.length, 47, '16 fases F + 31 fases C (B1/B2 vêm com o PR de formação)');
  const seen = new Set();
  for (const b of BRIEFINGS) { assert.ok(!seen.has(b.id), `${b.id}: id repetido`); seen.add(b.id); }
  for (const b of C) {
    assert.ok(b.title && b.summary && b.rundown && b.notes && b.requirements.length > 0, `${b.id}: dados incompletos`);
    for (const lang of ['pt', 'en', 'es']) assert.equal(typeof tx(b.title, lang), 'string');
  }
});

test('campanha integrada: todas as C têm referência jogável nas três dificuldades', () => {
  assert.deepEqual(DIFFICULTIES.map((d) => d.id), ['facil', 'normal', 'profissional']);
  for (const b of C) {
    const fn = REFERENCES[b.id];
    assert.equal(typeof fn, 'function', `${b.id}: sem solução de referência`);
    const state = fn();
    mount(state, b.id);
    const refCost = bill(CATALOG, state).total;
    for (const d of DIFFICULTIES) {
      const adjusted = applyDifficulty(b, d);
      const ev = evaluate(CATALOG, state, adjusted);
      assert.ok(ev.allOk, `${b.id}/${d.id}: ${ev.reqs.filter((r) => !r.ok).map((r) => r.id).join(', ')}`);
      assert.equal(findProblem(CATALOG, state, adjusted), null, `${b.id}/${d.id}: findProblem`);
      const s = stars(CATALOG, state, adjusted, { refCost, mistakes: 0 });
      assert.equal(s.stars, 3, `${b.id}/${d.id}: ${s.stars} estrelas`);
      assert.equal(s.withinBudget, true, `${b.id}/${d.id}: fora da verba`);
    }
  }
});

test('campanha integrada: C31 usa o catálogo real (NDI/PoE/controle PTZ), não fixture de teste', () => {
  for (const id of ['cam-ptz-ndi', 'conv-ndi-hdmi', 'conv-ndi-hdmi-4', 'switch-rede-poe-8', 'switch-rede-12']) {
    assert.ok(CATALOG[id], `${id}: item da C31 ausente do CATALOG`);
    assert.ok(EQUIPMENT.some((e) => e.id === id), `${id}: item ausente do EQUIPMENT`);
  }
  assert.ok(PORTS.ctrl, 'porta ctrl ausente');
  assert.ok(CATALOG['switcher-sdi'].ports.some((p) => p.id === 'out-ctrl-1'), 'saída ctrl da mesa SDI ausente');
  assert.ok(findProblem(CATALOG, REFERENCES['c31-estudio-ptz-remoto'](), byId('c31-estudio-ptz-remoto')) === null);
});

test('campanha integrada: rótulos únicos no mapa reverso de engmsg.js (pt/en/es)', () => {
  const ptToText = new Map();
  const register = (v, where) => {
    if (!isText(v)) return;
    if (!ptToText.has(v.pt)) ptToText.set(v.pt, { text: v, where });
  };
  for (const b of BRIEFINGS) for (const r of b.requirements || []) register(r.label, `${b.id}/${r.id}`);
  for (const e of EQUIPMENT) { register(e.name, `equipamento ${e.id}`); for (const p of e.ports) register(p.label, `porta ${e.id}/${p.id}`); }
  for (const p of Object.values(PORTS)) { register(p.label, `porta ${p.label?.pt}`); register(p.cable, `cabo ${p.label?.pt}`); }
  for (const d of DIFFICULTIES) register(d.name, `dificuldade ${d.id}`);
  for (const b of C) for (const r of b.requirements) {
    const pt = r.label.pt;
    assert.ok(pt.trim().length > 2, `${b.id}/${r.id}: rótulo vazio`);
    assert.equal(ptToText.get(pt)?.text, r.label, `${b.id}/${r.id}: pt não aponta para o rótulo da fase`);
    for (const lang of ['pt', 'en', 'es']) {
      assert.equal(typeof r.label[lang], 'string', `${b.id}/${r.id}/${lang}`);
      assert.equal(dataText(pt, lang, b), r.label[lang], `${b.id}/${r.id}/${lang}: engmsg devolveu outro texto`);
    }
    // String em pt (save antigo / aviso do motor) também resolve sem passar o briefing.
    assert.equal(dataText(pt, 'en'), tx(r.label, 'en'), `${b.id}/${r.id}: mapa reverso sem briefing`);
  }
  // "house mix" permanece visível nas três línguas e nenhum texto traz "$"+dígito.
  const walk = (v, path) => {
    if (isText(v)) {
      const all = `${v.pt} ${v.en} ${v.es}`;
      assert.ok(!/\$\s?\d|R\$/.test(all), `${path}: valor em $ no texto`);
      if (v.pt.toLowerCase().includes('house mix')) {
        for (const lang of ['pt', 'en', 'es']) assert.ok(String(v[lang]).toLowerCase().includes('house mix'), `${path}/${lang}: house mix`);
      }
      return;
    }
    if (Array.isArray(v)) v.forEach((x, i) => walk(x, `${path}[${i}]`));
    else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, `${path}.${k}`);
  };
  for (const b of C) walk(b, b.id);
});

test('campanha integrada: UPCOMING não anuncia fase jogável', () => {
  assert.deepEqual(UPCOMING, []);
  const playable = new Set(BRIEFINGS.map((b) => b.id));
  for (const u of UPCOMING) {
    assert.ok(!playable.has(u.id), `${u.id}: anunciada e jogável ao mesmo tempo`);
    assert.ok(isText(u.title), `${u.id}: título sem pt/en/es`);
  }
});

test('campanha integrada: saves antigos preservados (sem difficulty/cards/version)', () => {
  const ids = DIFFICULTIES.map((d) => d.id);
  const bancadaAntiga = { state: { devices: [], cables: [] }, seen: [] };
  assert.equal(savedDifficulty(bancadaAntiga, ids), DEFAULT_DIFFICULTY, 'save antigo deve cair em normal');
  assert.equal(savedDifficulty({ ...bancadaAntiga, difficulty: 'profissional' }, ids), 'profissional');
  assert.equal(savedDifficulty({ difficulty: 'futuro' }, ids, 'normal'), 'normal', 'id desconhecido não quebra');
  const careerAntiga = { xp: 500, money: 120, phases: { 'f1-forum': { bestStars: 2, bestProfit: 30, plays: 1 } } };
  const copy = JSON.parse(JSON.stringify(careerAntiga));
  const { career } = applyResult(careerAntiga, 'c1-esports', { stars: 3, onAir: true, profit: 50 });
  assert.deepEqual(careerAntiga, copy, 'applyResult não pode mutar o save antigo');
  assert.equal(career.phases['f1-forum'].bestStars, 2, 'histórico F preservado');
  assert.equal(career.phases['c1-esports'].bestStars, 3, 'nova fase registrada no mesmo save');
  assert.equal(career.xp, 800, 'XP antigo preservado e 3 estrelas somam 300');
  assert.equal(career.cards, 2, 'save sem cards começa com 1 e ganha 1 ao fechar com 3 estrelas');
  // Bancada antiga de uma fase F continua abrindo normalmente depois da integração.
  assert.ok(byId('f1-forum'), 'fase do save antigo continua no catálogo');
});
