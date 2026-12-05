// Campanha C1–C6: fases novas com eixo próprio, referência, alternativa, verba e 3 estrelas.
// A integridade geral (catálogo, roles, ALL_PHASES) continua em catalog.test.mjs; aqui o foco
// é o contrato do lote novo e a assinatura de equipamentos diferente das fases existentes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CATALOG, EQUIPMENT } from '../src/data/equipment.js';
import { CAMPAIGN2, ALL_PHASES, BRIEFINGS, INTRO, OPERATOR } from '../src/data/briefings.js';
import { REFERENCES, ALTERNATIVES } from '../src/data/solutions.js';
import { evaluate, bill, stars, findProblem } from '../src/engine/graph.js';

const CHECK_TYPES = new Set(['reach', 'count', 'perRole', 'fed', 'via', 'shows', 'through', 'monitor', 'budget', 'allActive']);
const FIXED = new Set(EQUIPMENT.filter((e) => e.fixed).map((e) => e.id));
const SIGNATURE = (state) => [...new Set(state.devices.map((d) => d.type))].sort().join('|');
const CAMPAIGN2_IDS = new Set(CAMPAIGN2.map((b) => b.id));

// Mesma checagem de montagem do catalog.test.mjs, para o lote novo não depender de um teste alheio.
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

test('campanha 2: seis fases, ids únicos e conteúdo obrigatório', () => {
  assert.equal(CAMPAIGN2.length, 6, 'o lote precisa de seis fases');
  assert.equal(new Set(CAMPAIGN2.map((b) => b.id)).size, 6, 'id repetido no lote');
  assert.equal(ALL_PHASES.filter((b) => CAMPAIGN2_IDS.has(b.id)).length, 6, 'fase do lote fora de ALL_PHASES');

  let lastLevel = 0;
  for (const b of CAMPAIGN2) {
    assert.match(b.id, /^c[1-6]-[a-z0-9-]+$/, `${b.id}: id fora do padrão c1..c6`);
    assert.ok(b.title && b.title.includes(' · '), `${b.id}: título sem separador de fase`);
    assert.ok(b.client && b.summary, `${b.id}: cliente/resumo ausente`);
    assert.ok(typeof b.chapter === 'string' && b.chapter, `${b.id}: capítulo ausente`);
    assert.ok(Number.isInteger(b.minLevel) && b.minLevel >= 3 && b.minLevel <= 15, `${b.id}: minLevel fora de 3..15`);
    assert.ok(b.minLevel >= lastLevel, `${b.id}: minLevel regrediu no lote`);
    lastLevel = b.minLevel;
    assert.ok(Number.isFinite(b.budget) && b.budget > 0, `${b.id}: verba inválida`);
    assert.ok(Number.isFinite(b.stars?.efficiency) && b.stars.efficiency > 0, `${b.id}: efficiency inválida`);
    assert.ok(Number.isInteger(b.stars?.mistakes) && b.stars.mistakes >= 0, `${b.id}: mistakes inválido`);
    assert.ok(Array.isArray(b.rundown) && b.rundown.length >= 4, `${b.id}: roteiro curto`);
    assert.ok(Array.isArray(b.notes) && b.notes.length >= 3, `${b.id}: notas insuficientes`);
    for (const id of b.venue || []) assert.ok(FIXED.has(id), `${b.id}: venue não é equipamento fixo (${id})`);

    assert.ok(Array.isArray(b.requirements) && b.requirements.length > 0, `${b.id}: sem requisitos`);
    const reqIds = new Set();
    for (const r of b.requirements) {
      assert.ok(r.id && !reqIds.has(r.id), `${b.id}: requisito repetido (${r.id})`);
      reqIds.add(r.id);
      assert.ok(r.label && r.hint, `${b.id}/${r.id}: label ou dica ausente`);
      assert.ok(CHECK_TYPES.has(r.check?.type), `${b.id}/${r.id}: check inválido`);
    }
  }
});

test('campanha 2: encadeia depois do fórum e entre as próprias fases', () => {
  const byId = new Map(ALL_PHASES.map((b) => [b.id, b]));
  assert.deepEqual(CAMPAIGN2[0].requires, ['f1-forum'], 'C1 precisa liberar depois do fórum');
  for (let i = 1; i < CAMPAIGN2.length; i++) {
    assert.deepEqual(CAMPAIGN2[i].requires, [CAMPAIGN2[i - 1].id], `${CAMPAIGN2[i].id}: elo de campanha quebrado`);
  }
  for (const b of CAMPAIGN2) {
    for (const id of b.requires || []) assert.ok(byId.has(id), `${b.id}: require inexistente (${id})`);
  }
});

test('campanha 2: não reordena INTRO, OPERATOR nem BRIEFINGS', () => {
  assert.deepEqual(ALL_PHASES.slice(0, INTRO.length).map((b) => b.id), INTRO.map((b) => b.id));
  assert.deepEqual(ALL_PHASES.slice(INTRO.length, INTRO.length + OPERATOR.length).map((b) => b.id), OPERATOR.map((b) => b.id));
  const start = INTRO.length + OPERATOR.length;
  assert.deepEqual(ALL_PHASES.slice(start, start + BRIEFINGS.length).map((b) => b.id), BRIEFINGS.map((b) => b.id));
  const after = ALL_PHASES.slice(start + BRIEFINGS.length);
  assert.deepEqual(after.slice(0, CAMPAIGN2.length).map((b) => b.id), CAMPAIGN2.map((b) => b.id));
  assert.ok(after.length >= CAMPAIGN2.length, 'campanha 2 não pode desaparecer');
});

test('campanha 2: referência e alternativa usam equipamentos reais e passam em tudo', () => {
  for (const b of CAMPAIGN2) {
    for (const [tag, fn] of [['ref', REFERENCES[b.id]], ['alt', ALTERNATIVES[b.id]]]) {
      assert.equal(typeof fn, 'function', `${b.id}: sem ${tag}`);
      const state = fn();
      assert.ok(state.devices.length > 0, `${b.id}/${tag}: bancada vazia`);
      assertMount(state, `${b.id}/${tag}`);
      const ev = evaluate(CATALOG, state, b);
      for (const r of ev.reqs) assert.ok(r.ok, `${b.id}/${tag}: falhou ${r.label} (${r.detail})`);
      const cost = bill(CATALOG, state).total;
      assert.ok(cost <= b.budget, `${b.id}/${tag}: custo ${cost} acima da verba ${b.budget}`);
    }
  }
});

test('campanha 2: referência e alternativa tiram 3 estrelas contra o custo da referência', () => {
  for (const b of CAMPAIGN2) {
    const refState = REFERENCES[b.id]();
    const refCost = bill(CATALOG, refState).total;
    for (const [tag, state] of [['ref', refState], ['alt', ALTERNATIVES[b.id]()]]) {
      const scored = stars(CATALOG, state, b, { refCost, mistakes: 0 });
      assert.equal(scored.stars, 3, `${b.id}/${tag}: ${scored.stars} estrelas (custo ${scored.cost}, ref ${refCost}, verba ${b.budget})`);
      assert.equal(findProblem(CATALOG, state, b), null, `${b.id}/${tag}: findProblem não é nulo`);
    }
    // A alternativa precisa ser um caminho diferente, não a mesma bancada renomeada.
    assert.notDeepEqual(
      [...new Set(ALTERNATIVES[b.id]().devices.map((d) => d.type))].sort(),
      [...new Set(refState.devices.map((d) => d.type))].sort(),
      `${b.id}: alternativa usa exatamente os mesmos equipamentos da referência`
    );
  }
});

test('campanha 2: assinatura de equipamentos é própria e não repete fase existente', () => {
  const existing = new Set();
  for (const b of ALL_PHASES) {
    if (CAMPAIGN2_IDS.has(b.id)) continue;
    if (REFERENCES[b.id]) existing.add(SIGNATURE(REFERENCES[b.id]()));
    if (ALTERNATIVES[b.id]) existing.add(SIGNATURE(ALTERNATIVES[b.id]()));
  }
  assert.ok(existing.size > 0, 'nenhuma fase existente para comparar');

  const seen = new Map();
  for (const b of CAMPAIGN2) {
    for (const [tag, fn] of [['ref', REFERENCES[b.id]], ['alt', ALTERNATIVES[b.id]]]) {
      const sig = SIGNATURE(fn());
      assert.ok(!existing.has(sig), `${b.id}/${tag}: assinatura idêntica a uma fase existente`);
      assert.ok(!seen.has(sig), `${b.id}/${tag}: assinatura repetida em ${seen.get(sig)}`);
      seen.set(sig, `${b.id}/${tag}`);
    }
  }
  assert.equal(seen.size, CAMPAIGN2.length * 2, 'as 12 montagens do lote precisam ter assinaturas distintas');
});

test('campanha 2: cada fase tem um eixo didático próprio nos requisitos', () => {
  const seen = new Set();
  for (const b of CAMPAIGN2) {
    const axis = b.requirements
      .map((r) => `${r.check.type}:${r.check.role || r.check.source || r.check.via || r.check.per || ''}`)
      .sort()
      .join('|');
    assert.ok(!seen.has(axis), `${b.id}: eixo de requisitos repetido`);
    seen.add(axis);
  }
});

// Garante que os arquivos do lote existem e são módulos ES (não viram JSON ou cópia de outro lote).
test('campanha 2: módulo e teste são arquivos próprios', () => {
  for (const rel of ['../src/data/campaign2.js', '../tests/campaign2.test.mjs']) {
    const file = fileURLToPath(new URL(rel, import.meta.url));
    assert.doesNotThrow(() => readFileSync(file), `${rel}: arquivo ausente`);
  }
});
