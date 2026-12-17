// Campanha C4–C6: contrato do lote extraído de eddy/homologacao-expansao.
// Positivos: três fases jogáveis, i18n completa, referências/alternativas aprovadas
// em fácil/normal/profissional. Negativos: mount inválido, requisitos derrubados,
// texto com valor em $, e alteração da ordem das fases/UPCOMING.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CATALOG, EQUIPMENT } from '../src/data/equipment.js';
import { BRIEFINGS, UPCOMING, DIFFICULTIES } from '../src/data/briefings.js';
import { CAMPAIGN_C4_C6 } from '../src/data/campaign-c4-c6.js';
import { REFERENCES } from '../src/data/solutions.js';
import { REFERENCES_C4_C6, ALTERNATIVES_C4_C6, referenceC4, referenceC5, referenceC6 } from '../src/data/solutions-c4-c6.js';
import { evaluate, bill, stars, findProblem, applyDifficulty } from '../src/engine/graph.js';
import { tx } from '../src/i18n/i18n.js';

const IDS = ['c4-show-acustico', 'c5-podcast-plateia', 'c6-treinamento-encoder'];
const C4C6 = new Set(IDS);
const FIXED = new Set(EQUIPMENT.filter((e) => e.fixed).map((e) => e.id));
const CHECK_TYPES = new Set(['reach', 'count', 'perRole', 'fed', 'via', 'shows', 'through', 'monitor', 'budget', 'allActive']);
const LANGS = ['pt', 'en', 'es'];
const PHASES = Object.fromEntries(CAMPAIGN_C4_C6.map((b) => [b.id, b]));

const clone = (s) => ({ devices: s.devices.map((d) => ({ ...d })), cables: s.cables.map((c) => ({ ...c, from: { ...c.from }, to: { ...c.to } })) });

function assertText(value, path) {
  assert.ok(value && typeof value === 'object', `${path}: não é { pt, en, es }`);
  assert.deepEqual(Object.keys(value).sort(), LANGS.slice().sort(), `${path}: chaves de idioma`);
  for (const c of LANGS) {
    assert.equal(typeof value[c], 'string', `${path}/${c}: não é string`);
    assert.ok(value[c].trim(), `${path}/${c}: texto vazio`);
    assert.ok(!/(R\$|\$\s?\d)/.test(value[c]), `${path}/${c}: valor em $ no texto`);
    assert.ok(!/r[ée]gie/i.test(value[c]), `${path}/${c}: use "house mix"`);
  }
  if (value.pt.length > 40) assert.notEqual(value.en, value.pt, `${path}: en igual ao pt`);
  if (value.pt.includes('house mix')) for (const c of ['en', 'es']) assert.ok(value[c].includes('house mix'), `${path}/${c}: "house mix" preservado`);
}

function visibleTexts(b) {
  const out = [[`${b.id}.title`, b.title], [`${b.id}.client`, b.client], [`${b.id}.summary`, b.summary], [`${b.id}.chapter`, b.chapter]];
  b.rundown.forEach(([time, item, detail], i) => out.push([`${b.id}.rundown.${i}.${time}.item`, item], [`${b.id}.rundown.${i}.${time}.detail`, detail]));
  b.notes.forEach((n, i) => out.push([`${b.id}.notes.${i}`, n]));
  for (const r of b.requirements) out.push([`${b.id}/${r.id}.label`, r.label], [`${b.id}/${r.id}.hint`, r.hint]);
  return out;
}

// Cópia da checagem de montagem do catalog.test.mjs, para o lote não depender de teste alheio.
function assertMount(state, tag) {
  const byUid = new Map(state.devices.map((d) => [d.uid, d]));
  const used = new Set();
  for (const d of state.devices) assert.ok(CATALOG[d.type], `${tag}: equipamento inexistente (${d.type})`);
  for (const c of state.cables) {
    const from = byUid.get(c.from.uid), to = byUid.get(c.to.uid);
    assert.ok(from && to, `${tag}/${c.id}: ponto final inexistente`);
    const pf = CATALOG[from.type].ports.find((p) => p.id === c.from.port);
    const pt = CATALOG[to.type].ports.find((p) => p.id === c.to.port);
    assert.ok(pf, `${tag}/${c.id}: porta de origem inexistente (${c.from.port})`);
    assert.ok(pt, `${tag}/${c.id}: porta de destino inexistente (${c.to.port})`);
    assert.equal(pf.dir, 'out', `${tag}/${c.id}: origem não é saída`);
    assert.equal(pt.dir, 'in', `${tag}/${c.id}: destino não é entrada`);
    assert.equal(pf.type, pt.type, `${tag}/${c.id}: tipos diferentes`);
    assert.equal(c.type, pf.type, `${tag}/${c.id}: tipo do cabo`);
    for (const ref of [c.from, c.to]) {
      const key = `${ref.uid}/${ref.port}`;
      assert.ok(!used.has(key), `${tag}/${c.id}: porta repetida (${key})`);
      used.add(key);
    }
  }
}

// ---------- positivos ----------

test('C4–C6: três fases, ids únicos, conteúdo e encadeamento da campanha', () => {
  assert.equal(CAMPAIGN_C4_C6.length, 3);
  assert.deepEqual(CAMPAIGN_C4_C6.map((b) => b.id), IDS);
  let last = 0;
  for (const b of CAMPAIGN_C4_C6) {
    assert.match(b.id, /^c[456]-[a-z0-9-]+$/);
    assert.ok(b.title.pt.includes(' · ') && b.client && b.summary && b.chapter);
    assert.ok(Number.isInteger(b.minLevel) && b.minLevel >= last, `${b.id}: nível regrediu`);
    last = b.minLevel;
    assert.ok(Number.isFinite(b.budget) && b.budget > 0);
    assert.equal(b.stars.efficiency, 1.05);
    assert.equal(b.stars.mistakes, 0);
    assert.ok(b.rundown.length >= 4 && b.notes.length >= 5);
    for (const id of b.venue) assert.ok(FIXED.has(id), `${b.id}: venue não fixo (${id})`);
    const reqIds = new Set();
    for (const r of b.requirements) {
      assert.ok(r.id && !reqIds.has(r.id), `${b.id}: requisito repetido (${r.id})`);
      reqIds.add(r.id);
      assert.ok(CHECK_TYPES.has(r.check.type), `${b.id}/${r.id}: check desconhecido`);
    }
  }
  assert.deepEqual(PHASES[IDS[0]].requires, ['c3-feira-negocios'], 'C4 herda o elo da fonte');
  assert.deepEqual(PHASES[IDS[1]].requires, [IDS[0]]);
  assert.deepEqual(PHASES[IDS[2]].requires, [IDS[1]]);
});

test('C4-C6: registradas em BRIEFINGS com UPCOMING vazio e fases existentes preservadas', () => {
  const ids = BRIEFINGS.map((b) => b.id);
  assert.deepEqual(BRIEFINGS.filter((b) => /^c/.test(b.id)).slice(3, 6).map((b) => b.id), IDS, 'C4-C6 registradas em ordem');
  assert.equal(new Set(ids).size, ids.length, 'id duplicado em BRIEFINGS');
  assert.deepEqual(UPCOMING, [], 'UPCOMING vazio quando todas as fases são jogáveis');
  const before = BRIEFINGS.filter((b) => !/^c/.test(b.id)).map((b) => b.id);
  assert.ok(before.includes('f1-forum') && before.includes('f7-webinar'), 'fases anteriores preservadas');
});

test('C4–C6: todo texto visível tem pt/en/es oficiais, sem $ e com house mix', () => {
  for (const b of CAMPAIGN_C4_C6) for (const [path, value] of visibleTexts(b)) assertText(value, path);
  assert.equal(tx(PHASES[IDS[0]].title, 'en'), 'C4 · Acoustic show with PA and recorder');
  assert.equal(tx(PHASES[IDS[2]].title, 'es'), 'C6 · Capacitación corporativa con encoder separado');
  for (const b of CAMPAIGN_C4_C6) for (const r of b.requirements) {
    assert.equal(`${r.label}`, r.label.pt, `${b.id}/${r.id}: rótulo do motor em pt`);
  }
});

test('C4–C6: referências e alternativas usam equipamentos reais e passam em tudo', () => {
  for (const id of IDS) {
    const b = PHASES[id];
    for (const [tag, fn] of [['ref', REFERENCES_C4_C6[id]], ['alt', ALTERNATIVES_C4_C6[id]]]) {
      assert.equal(typeof fn, 'function', `${id}: sem ${tag}`);
      const state = fn();
      assert.ok(state.devices.length > 0 && state.cables.length > 0);
      assertMount(state, `${id}/${tag}`);
      const ev = evaluate(CATALOG, state, b);
      for (const r of ev.reqs) assert.ok(r.ok, `${id}/${tag}: falhou ${r.id} (${r.detail})`);
      assert.ok(bill(CATALOG, state).total <= b.budget, `${id}/${tag}: acima da verba`);
      assert.equal(findProblem(CATALOG, state, b), null, `${id}/${tag}: findProblem`);
    }
  }
});

test('C4–C6: referências aprovadas nas três dificuldades e registradas em REFERENCES', () => {
  for (const d of DIFFICULTIES) {
    for (const id of IDS) {
      assert.equal(typeof REFERENCES[id], 'function', `${id}: referência não registrada`);
      const b = applyDifficulty(PHASES[id], d);
      const state = REFERENCES[id]();
      const cost = bill(CATALOG, state).total;
      assert.ok(cost <= b.budget, `${id}/${d.id}: custo ${cost} > verba ${b.budget}`);
      const scored = stars(CATALOG, state, b, { refCost: cost, mistakes: 0 });
      assert.equal(scored.stars, 3, `${id}/${d.id}: ${scored.stars} estrelas`);
      assert.equal(scored.withinBudget, true, `${id}/${d.id}: fora da verba`);
      assert.equal(findProblem(CATALOG, state, b), null, `${id}/${d.id}: findProblem`);
    }
  }
});

test('C4–C6: as três referências e as três alternativas têm assinaturas próprias', () => {
  const sig = (fn) => [...new Set(fn().devices.map((d) => d.type))].sort().join('|');
  const seen = new Map();
  for (const [tag, set] of [['ref', REFERENCES_C4_C6], ['alt', ALTERNATIVES_C4_C6]]) {
    for (const id of IDS) {
      const s = sig(set[id]);
      assert.ok(!seen.has(s), `${id}/${tag} repete ${seen.get(s)}`);
      seen.set(s, `${id}/${tag}`);
    }
  }
  assert.equal(seen.size, 6);
  assert.notEqual(sig(referenceC4), sig(ALTERNATIVES_C4_C6[IDS[0]]));
});

// ---------- negativos ----------

test('negativo: montagem com equipamento ou porta inexistente é recusada', () => {
  const bad = { devices: [{ uid: 'x', type: 'nao-existe', x: 0, y: 0 }], cables: [] };
  assert.throws(() => assertMount(bad, 'ruim'), /equipamento inexistente/);
  const state = referenceC6();
  const broken = clone(state);
  broken.cables[0].to.port = 'porta-inexistente';
  assert.throws(() => assertMount(broken, 'cabo-ruim'), /porta de destino inexistente/);
  const reversed = clone(state);
  const c = reversed.cables.find((x) => x.type === 'ac');
  [c.from, c.to] = [c.to, c.from];
  assert.throws(() => assertMount(reversed, 'invertido'), /origem não é saída/);
});

test('negativo: derrubar o equipamento de cada requisito faz a checagem falhar', () => {
  const removeRole = (state, role) => {
    const gone = new Set(state.devices.filter((d) => CATALOG[d.type].roles.includes(role)).map((d) => d.uid));
    return { devices: state.devices.filter((d) => !gone.has(d.uid)), cables: state.cables.filter((c) => !gone.has(c.from.uid) && !gone.has(c.to.uid)) };
  };
  for (const id of IDS) {
    const b = PHASES[id];
    for (const r of b.requirements) {
      if (r.check.type === 'budget' || r.check.type === 'allActive') continue;
      const role = r.check.role || (r.check.type === 'monitor' ? 'monitor' : r.check.per);
      assert.ok(role, `${id}/${r.id}: sem papel para derrubar`);
      const broken = removeRole(REFERENCES[id](), role);
      const ev = evaluate(CATALOG, broken, b);
      assert.equal(ev.reqs.find((q) => q.id === r.id).ok, false, `${id}/${r.id}: continuou passando sem ${role}`);
    }
  }
});

test('negativo: sem energia e com custo estourado as checagens falham', () => {
  for (const id of IDS) {
    const b = PHASES[id];
    const noPower = clone(REFERENCES[id]());
    noPower.cables = noPower.cables.filter((c) => c.type !== 'ac');
    assert.equal(evaluate(CATALOG, noPower, b).reqs.find((r) => r.check.type === 'allActive').ok, false, `${id}: allActive passou sem energia`);
    const tooCostly = clone(REFERENCES[id]());
    for (let i = 0; i < 12; i++) tooCostly.devices.push({ uid: `caro#${i}`, type: 'cam-cinema', x: 0, y: 0 });
    assert.equal(evaluate(CATALOG, tooCostly, b).reqs.find((r) => r.check.type === 'budget').ok, false, `${id}: budget passou acima da verba`);
  }
});

test('negativo: o lote não duplica id, não altera fases anteriores e não repete conteúdo', () => {
  const before = BRIEFINGS.filter((b) => !/^c/.test(b.id)).map((b) => b.id);
  assert.equal(new Set(before).size, before.length);
  for (const b of CAMPAIGN_C4_C6) assert.ok(!before.includes(b.id), `${b.id} já existia`);
  for (const field of ['title', 'summary']) {
    const texts = CAMPAIGN_C4_C6.map((b) => b[field].pt);
    assert.equal(new Set(texts).size, texts.length, `${field} repetido dentro do lote`);
  }
  const axes = CAMPAIGN_C4_C6.map((b) => b.requirements.map((r) => `${r.check.type}:${r.check.role || r.check.via || r.check.per || ''}`).sort().join('|'));
  assert.equal(new Set(axes).size, axes.length, 'eixo didático repetido entre as fases');
});

test('negativo: módulos do lote são arquivos próprios', () => {
  for (const rel of ['../src/data/campaign-c4-c6.js', '../src/data/solutions-c4-c6.js', '../tests/campaign-c4-c6.test.mjs', '../tests/e2e/qa_campaign_c4_c6.py']) {
    assert.doesNotThrow(() => readFileSync(fileURLToPath(new URL(rel, import.meta.url))), `${rel}: ausente`);
  }
});
