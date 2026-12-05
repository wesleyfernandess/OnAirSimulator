// Campanha C25–C30: lote final com eixo próprio, referência, alternativa, verba e 3 estrelas.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CATALOG, EQUIPMENT } from '../src/data/equipment.js';
import { CAMPAIGN6 } from '../src/data/campaign6.js';
import { ALL_PHASES, CHAPTERS } from '../src/data/briefings.js';
import { REFERENCES, ALTERNATIVES } from '../src/data/solutions.js';
import { REFERENCES_C6, ALTERNATIVES_C6 } from '../src/data/solutions-campaign6.js';
import { evaluate, bill, stars, findProblem } from '../src/engine/graph.js';

const CHECK_TYPES = new Set(['reach', 'count', 'perRole', 'fed', 'via', 'shows', 'through', 'monitor', 'budget', 'allActive']);
const FIXED = new Set(EQUIPMENT.filter((e) => e.fixed).map((e) => e.id));
const SIGNATURE = (state) => [...new Set(state.devices.map((d) => d.type))].sort().join('|');
const IDS = new Set(CAMPAIGN6.map((b) => b.id));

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

test('campanha 6: seis fases, ids únicos e conteúdo obrigatório', () => {
  assert.equal(CAMPAIGN6.length, 6, 'o lote precisa de seis fases');
  assert.equal(new Set(CAMPAIGN6.map((b) => b.id)).size, 6, 'id repetido no lote');
  let lastLevel = 0;
  for (const b of CAMPAIGN6) {
    assert.match(b.id, /^c(?:2[5-9]|30)-[a-z0-9-]+$/, `${b.id}: id fora do padrão c25..c30`);
    assert.ok(b.title && b.title.includes(' · '), `${b.id}: título sem separador de fase`);
    assert.ok(b.title.startsWith(`C${b.id.slice(1, 3)} · `), `${b.id}: título não começa pela fase`);
    assert.ok(b.client && b.summary, `${b.id}: cliente/resumo ausente`);
    assert.ok(typeof b.chapter === 'string' && CHAPTERS.includes(b.chapter), `${b.id}: capítulo inválido`);
    assert.ok(Number.isInteger(b.minLevel) && b.minLevel >= 40 && b.minLevel <= 50, `${b.id}: minLevel fora de 40..50`);
    assert.ok(b.minLevel >= lastLevel, `${b.id}: minLevel regrediu no lote`);
    lastLevel = b.minLevel;
    assert.ok(Number.isFinite(b.budget) && b.budget > 0, `${b.id}: verba inválida`);
    assert.ok(Number.isFinite(b.stars?.efficiency) && b.stars.efficiency > 0, `${b.id}: efficiency inválida`);
    assert.equal(b.stars.efficiency, 1.05, `${b.id}: efficiency precisa ser 1.05`);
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

test('campanha 6: encadeia depois de C24 e entre as próprias fases', () => {
  const byId = new Map([...ALL_PHASES, ...CAMPAIGN6].map((b) => [b.id, b]));
  assert.deepEqual(CAMPAIGN6[0].requires, ['c24-culto-natal'], 'C25 precisa liberar depois de C24');
  for (let i = 1; i < CAMPAIGN6.length; i++) {
    assert.deepEqual(CAMPAIGN6[i].requires, [CAMPAIGN6[i - 1].id], `${CAMPAIGN6[i].id}: elo quebrado`);
  }
  for (const b of CAMPAIGN6) {
    for (const id of b.requires || []) {
      // C24 pertence ao lote anterior e entra em ALL_PHASES na integração do coordenador.
      assert.ok(byId.has(id) || id === 'c24-culto-natal', `${b.id}: require inexistente (${id})`);
    }
  }
});

test('campanha 6: referência e alternativa usam equipamentos reais e passam em tudo', () => {
  for (const b of CAMPAIGN6) {
    for (const [tag, fn] of [['ref', REFERENCES_C6[b.id]], ['alt', ALTERNATIVES_C6[b.id]]]) {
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

test('campanha 6: referência e alternativa tiram 3 estrelas e não são cópia', () => {
  for (const b of CAMPAIGN6) {
    const refState = REFERENCES_C6[b.id]();
    const refCost = bill(CATALOG, refState).total;
    for (const [tag, state] of [['ref', refState], ['alt', ALTERNATIVES_C6[b.id]()]]) {
      const scored = stars(CATALOG, state, b, { refCost, mistakes: 0 });
      assert.equal(scored.stars, 3, `${b.id}/${tag}: ${scored.stars} estrelas (custo ${scored.cost}, ref ${refCost})`);
      assert.equal(findProblem(CATALOG, state, b), null, `${b.id}/${tag}: findProblem não é nulo`);
    }
    assert.notDeepEqual(
      [...new Set(ALTERNATIVES_C6[b.id]().devices.map((d) => d.type))].sort(),
      [...new Set(refState.devices.map((d) => d.type))].sort(),
      `${b.id}: alternativa usa exatamente os mesmos equipamentos`
    );
  }
});

test('campanha 6: assinatura própria contra todas as fases existentes', () => {
  const existing = new Set();
  for (const b of ALL_PHASES) {
    if (IDS.has(b.id)) continue;
    if (REFERENCES[b.id]) existing.add(SIGNATURE(REFERENCES[b.id]()));
    if (ALTERNATIVES[b.id]) existing.add(SIGNATURE(ALTERNATIVES[b.id]()));
  }
  assert.ok(existing.size > 0, 'nenhuma fase existente para comparar');
  const seen = new Map();
  for (const b of CAMPAIGN6) {
    for (const [tag, fn] of [['ref', REFERENCES_C6[b.id]], ['alt', ALTERNATIVES_C6[b.id]]]) {
      const sig = SIGNATURE(fn());
      assert.ok(!existing.has(sig), `${b.id}/${tag}: assinatura idêntica a fase existente`);
      assert.ok(!seen.has(sig), `${b.id}/${tag}: assinatura repetida em ${seen.get(sig)}`);
      seen.set(sig, `${b.id}/${tag}`);
    }
  }
  assert.equal(seen.size, CAMPAIGN6.length * 2);
});

test('campanha 6: módulo e teste são arquivos próprios', () => {
  for (const rel of ['../src/data/campaign6.js', '../src/data/solutions-campaign6.js', '../tests/campaign6.test.mjs']) {
    const file = fileURLToPath(new URL(rel, import.meta.url));
    assert.doesNotThrow(() => readFileSync(file), `${rel}: arquivo ausente`);
  }
});
