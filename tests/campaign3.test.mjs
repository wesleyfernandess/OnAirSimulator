// Campanha C7–C12: lote avançado com eixo próprio, referência, alternativa, verba e 3 estrelas.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CATALOG, EQUIPMENT } from '../src/data/equipment.js';
import { CAMPAIGN2, CAMPAIGN3, ALL_PHASES, BRIEFINGS, INTRO, OPERATOR } from '../src/data/briefings.js';
import { REFERENCES, ALTERNATIVES } from '../src/data/solutions.js';
import { evaluate, bill, stars, findProblem } from '../src/engine/graph.js';

const CHECK_TYPES = new Set(['reach', 'count', 'perRole', 'fed', 'via', 'shows', 'through', 'monitor', 'budget', 'allActive']);
const FIXED = new Set(EQUIPMENT.filter((e) => e.fixed).map((e) => e.id));
const SIGNATURE = (state) => [...new Set(state.devices.map((d) => d.type))].sort().join('|');
const IDS = new Set(CAMPAIGN3.map((b) => b.id));

const assertMount = (state, tag) => {
  const byUid = new Map(state.devices.map((d) => [d.uid, d]));
  for (const d of state.devices) assert.ok(CATALOG[d.type], `${tag}: equipamento inexistente (${d.type})`);
  for (const c of state.cables) {
    const from = byUid.get(c.from.uid), to = byUid.get(c.to.uid);
    assert.ok(from && to, `${tag}/${c.id}: cabo aponta para equipamento inexistente`);
    const pf = CATALOG[from.type].ports.find((p) => p.id === c.from.port);
    const pt = CATALOG[to.type].ports.find((p) => p.id === c.to.port);
    assert.ok(pf, `${tag}/${c.id}: porta de origem inexistente`);
    assert.ok(pt, `${tag}/${c.id}: porta de destino inexistente`);
    assert.equal(pf.dir, 'out', `${tag}/${c.id}: origem não é saída`);
    assert.equal(pt.dir, 'in', `${tag}/${c.id}: destino não é entrada`);
    assert.equal(pf.type, pt.type, `${tag}/${c.id}: tipos diferentes`);
    assert.equal(c.type, pf.type, `${tag}/${c.id}: tipo do cabo não bate com a porta`);
  }
};

test('campanha 3: seis fases, ids únicos e conteúdo obrigatório', () => {
  assert.equal(CAMPAIGN3.length, 6, 'o lote precisa de seis fases');
  assert.equal(new Set(CAMPAIGN3.map((b) => b.id)).size, 6, 'id repetido no lote');
  assert.equal(ALL_PHASES.filter((b) => IDS.has(b.id)).length, 6, 'fase do lote fora de ALL_PHASES');
  let lastLevel = 0;
  for (const b of CAMPAIGN3) {
    assert.match(b.id, /^c(?:[7-9]|1[0-2])-[a-z0-9-]+$/, `${b.id}: id fora do padrão c7..c12`);
    assert.ok(b.title && b.title.includes(' · '), `${b.id}: título sem separador de fase`);
    assert.ok(b.client && b.summary, `${b.id}: cliente/resumo ausente`);
    assert.ok(typeof b.chapter === 'string' && b.chapter, `${b.id}: capítulo ausente`);
    assert.ok(Number.isInteger(b.minLevel) && b.minLevel >= 10 && b.minLevel <= 20, `${b.id}: minLevel fora de 10..20`);
    assert.ok(b.minLevel >= lastLevel, `${b.id}: minLevel regrediu no lote`);
    lastLevel = b.minLevel;
    assert.ok(Number.isFinite(b.budget) && b.budget > 0, `${b.id}: verba inválida`);
    assert.ok(Number.isFinite(b.stars?.efficiency) && b.stars.efficiency > 0, `${b.id}: efficiency inválida`);
    assert.ok(Number.isInteger(b.stars?.mistakes) && b.stars.mistakes >= 0, `${b.id}: mistakes inválido`);
    assert.ok(Array.isArray(b.rundown) && b.rundown.length >= 4, `${b.id}: roteiro curto`);
    assert.ok(Array.isArray(b.notes) && b.notes.length >= 3, `${b.id}: notas insuficientes`);
    for (const id of b.venue || []) assert.ok(FIXED.has(id), `${b.id}: venue não é fixo (${id})`);
    assert.ok(Array.isArray(b.requirements) && b.requirements.length > 0, `${b.id}: sem requisitos`);
    const reqIds = new Set();
    for (const r of b.requirements) {
      assert.ok(r.id && !reqIds.has(r.id), `${b.id}: requisito repetido`);
      reqIds.add(r.id);
      assert.ok(r.label && r.hint, `${b.id}/${r.id}: label ou dica ausente`);
      assert.ok(CHECK_TYPES.has(r.check?.type), `${b.id}/${r.id}: check inválido`);
    }
  }
});

test('campanha 3: encadeia depois de C6 e entre as próprias fases', () => {
  const byId = new Map(ALL_PHASES.map((b) => [b.id, b]));
  assert.deepEqual(CAMPAIGN3[0].requires, ['c6-treinamento-encoder'], 'C7 precisa liberar depois de C6');
  for (let i = 1; i < CAMPAIGN3.length; i++) {
    assert.deepEqual(CAMPAIGN3[i].requires, [CAMPAIGN3[i - 1].id], `${CAMPAIGN3[i].id}: elo quebrado`);
  }
  for (const b of CAMPAIGN3) for (const id of b.requires || []) assert.ok(byId.has(id), `${b.id}: require inexistente (${id})`);
});

test('campanha 3: ALL_PHASES preserva a ordem e termina no lote', () => {
  assert.deepEqual(ALL_PHASES.slice(0, INTRO.length).map((b) => b.id), INTRO.map((b) => b.id));
  assert.deepEqual(ALL_PHASES.slice(INTRO.length, INTRO.length + OPERATOR.length).map((b) => b.id), OPERATOR.map((b) => b.id));
  const start = INTRO.length + OPERATOR.length;
  assert.deepEqual(ALL_PHASES.slice(start, start + BRIEFINGS.length).map((b) => b.id), BRIEFINGS.map((b) => b.id));
  const afterBriefings = ALL_PHASES.slice(start + BRIEFINGS.length);
  assert.deepEqual(afterBriefings.slice(0, CAMPAIGN2.length).map((b) => b.id), CAMPAIGN2.map((b) => b.id));
  const afterCampaign2 = afterBriefings.slice(CAMPAIGN2.length);
  assert.deepEqual(afterCampaign2.slice(0, CAMPAIGN3.length).map((b) => b.id), CAMPAIGN3.map((b) => b.id));
  assert.ok(afterCampaign2.length >= CAMPAIGN3.length, 'campanha 3 não pode desaparecer');
});

test('campanha 3: referência e alternativa usam equipamentos reais e passam em tudo', () => {
  for (const b of CAMPAIGN3) {
    for (const [tag, fn] of [['ref', REFERENCES[b.id]], ['alt', ALTERNATIVES[b.id]]]) {
      assert.equal(typeof fn, 'function', `${b.id}: sem ${tag}`);
      const state = fn();
      assert.ok(state.devices.length > 0, `${b.id}/${tag}: bancada vazia`);
      assertMount(state, `${b.id}/${tag}`);
      const ev = evaluate(CATALOG, state, b);
      for (const r of ev.reqs) assert.ok(r.ok, `${b.id}/${tag}: falhou ${r.label} (${r.detail})`);
      assert.ok(bill(CATALOG, state).total <= b.budget, `${b.id}/${tag}: acima da verba`);
    }
  }
});

test('campanha 3: referência e alternativa tiram 3 estrelas e não são cópia', () => {
  for (const b of CAMPAIGN3) {
    const refState = REFERENCES[b.id]();
    const refCost = bill(CATALOG, refState).total;
    for (const [tag, state] of [['ref', refState], ['alt', ALTERNATIVES[b.id]()]]) {
      const scored = stars(CATALOG, state, b, { refCost, mistakes: 0 });
      assert.equal(scored.stars, 3, `${b.id}/${tag}: ${scored.stars} estrelas (custo ${scored.cost}, ref ${refCost})`);
      assert.equal(findProblem(CATALOG, state, b), null, `${b.id}/${tag}: findProblem não é nulo`);
    }
    assert.notDeepEqual(
      [...new Set(ALTERNATIVES[b.id]().devices.map((d) => d.type))].sort(),
      [...new Set(refState.devices.map((d) => d.type))].sort(),
      `${b.id}: alternativa usa exatamente os mesmos equipamentos`
    );
  }
});

test('campanha 3: assinatura própria contra todas as fases existentes', () => {
  const existing = new Set();
  for (const b of ALL_PHASES) {
    if (IDS.has(b.id)) continue;
    if (REFERENCES[b.id]) existing.add(SIGNATURE(REFERENCES[b.id]()));
    if (ALTERNATIVES[b.id]) existing.add(SIGNATURE(ALTERNATIVES[b.id]()));
  }
  assert.ok(existing.size > 0, 'nenhuma fase existente para comparar');
  const seen = new Map();
  for (const b of CAMPAIGN3) {
    for (const [tag, fn] of [['ref', REFERENCES[b.id]], ['alt', ALTERNATIVES[b.id]]]) {
      const sig = SIGNATURE(fn());
      assert.ok(!existing.has(sig), `${b.id}/${tag}: assinatura idêntica a fase existente`);
      assert.ok(!seen.has(sig), `${b.id}/${tag}: assinatura repetida em ${seen.get(sig)}`);
      seen.set(sig, `${b.id}/${tag}`);
    }
  }
  assert.equal(seen.size, CAMPAIGN3.length * 2);
});

test('campanha 3: cada fase tem eixo didático próprio', () => {
  const seen = new Set();
  for (const b of CAMPAIGN3) {
    const axis = b.requirements.map((r) => `${r.check.type}:${r.check.role || r.check.source || r.check.via || r.check.per || ''}`).sort().join('|');
    assert.ok(!seen.has(axis), `${b.id}: eixo repetido`);
    seen.add(axis);
  }
});

test('campanha 3: módulo e teste são arquivos próprios', () => {
  for (const rel of ['../src/data/campaign3.js', '../tests/campaign3.test.mjs']) {
    const file = fileURLToPath(new URL(rel, import.meta.url));
    assert.doesNotThrow(() => readFileSync(file), `${rel}: arquivo ausente`);
  }
});
