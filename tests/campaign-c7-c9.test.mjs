// Campanha C7–C9: contrato do módulo isolado extraído de eddy/homologacao-expansao.
// Positivos: três fases i18n, rótulos próprios (sem colisão no mapa reverso de engmsg.js),
// referências montadas com equipamentos reais e aprovadas em fácil/normal/profissional.
// Negativos: montagem inválida, equipamento ausente, sem energia, verba estourada.
// O módulo não depende de BRIEFINGS/REFERENCES: a pilha central é feita pelo orquestrador.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CATALOG, EQUIPMENT } from '../src/data/equipment.js';
import { PORTS } from '../src/data/ports.js';
import { BRIEFINGS, DIFFICULTIES } from '../src/data/briefings.js';
import { CAMPAIGN_C7_C9 } from '../src/data/campaign-c7-c9.js';
import { REFERENCES_C7_C9, referenceC7, referenceC8, referenceC9 } from '../src/data/solutions-c7-c9.js';
import { evaluate, bill, stars, findProblem, applyDifficulty } from '../src/engine/graph.js';
import { tx } from '../src/i18n/i18n.js';

const IDS = ['c7-telejornal-gc', 'c8-festival-led', 'c9-movel-esportiva'];
const FIXED = new Set(EQUIPMENT.filter((e) => e.fixed).map((e) => e.id));
const CHECK_TYPES = new Set(['reach', 'count', 'perRole', 'fed', 'via', 'shows', 'through', 'monitor', 'budget', 'allActive']);
const LANGS = ['pt', 'en', 'es'];
const PHASES = Object.fromEntries(CAMPAIGN_C7_C9.map((b) => [b.id, b]));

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

// Mesmas fontes usadas por src/ui/engmsg.js para montar o mapa reverso pt → { pt, en, es }.
function reverseMapTexts() {
  const out = new Set();
  const put = (v) => { if (v && typeof v === 'object' && typeof v.pt === 'string') out.add(v.pt.trim()); else if (typeof v === 'string') out.add(v.trim()); };
  for (const b of BRIEFINGS) for (const r of b.requirements || []) put(r.label);
  for (const e of EQUIPMENT) { put(e.name); for (const p of e.ports) put(p.label); }
  for (const p of Object.values(PORTS)) { put(p.label); put(p.cable); }
  for (const d of DIFFICULTIES) put(d.name);
  return out;
}

// ---------- positivos ----------

test('C7–C9: três fases, ids únicos, conteúdo e encadeamento da campanha', () => {
  assert.equal(CAMPAIGN_C7_C9.length, 3);
  assert.deepEqual(CAMPAIGN_C7_C9.map((b) => b.id), IDS);
  let last = 0;
  for (const b of CAMPAIGN_C7_C9) {
    assert.match(b.id, /^c[789]-[a-z0-9-]+$/);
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
  assert.deepEqual(PHASES[IDS[0]].requires, ['c6-treinamento-encoder'], 'C7 herda o elo da fonte');
  assert.deepEqual(PHASES[IDS[1]].requires, [IDS[0]]);
  assert.deepEqual(PHASES[IDS[2]].requires, [IDS[1]]);
});

test('C7–C9: todo texto visível tem pt/en/es oficiais, sem $ e com house mix', () => {
  for (const b of CAMPAIGN_C7_C9) for (const [path, value] of visibleTexts(b)) assertText(value, path);
  assert.equal(tx(PHASES[IDS[0]].title, 'en'), 'C7 · Newscast with CG, playback and teleprompter');
  assert.equal(tx(PHASES[IDS[2]].title, 'es'), 'C9 · Unidad móvil deportiva con replay y GC');
  for (const b of CAMPAIGN_C7_C9) for (const r of b.requirements) {
    assert.equal(`${r.label}`, r.label.pt, `${b.id}/${r.id}: rótulo do motor em pt`);
  }
});

test('C7–C9: rótulos únicos no mapa reverso integrado de engmsg.js', () => {
  const taken = reverseMapTexts();
  const seen = new Set();
  for (const b of CAMPAIGN_C7_C9) for (const r of b.requirements) {
    const pt = r.label.pt.trim();
    assert.ok(taken.has(pt), `${b.id}/${r.id}: rótulo ausente do mapa reverso integrado (${pt})`);
    assert.ok(!seen.has(pt), `${b.id}/${r.id}: rótulo repetido dentro do lote (${pt})`);
    seen.add(pt);
    for (const c of LANGS) assert.ok(r.label[c].startsWith(b.id.slice(0, 2).toUpperCase() + ' · '), `${b.id}/${r.id}/${c}: prefixo próprio ausente`);
  }
  assert.equal(seen.size, CAMPAIGN_C7_C9.reduce((n, b) => n + b.requirements.length, 0));
});

test('C7–C9: referências usam equipamentos reais, montam limpo e passam em tudo', () => {
  for (const id of IDS) {
    const b = PHASES[id];
    const fn = REFERENCES_C7_C9[id];
    assert.equal(typeof fn, 'function', `${id}: sem referência`);
    const state = fn();
    assert.ok(state.devices.length > 0 && state.cables.length > 0);
    assertMount(state, `${id}/ref`);
    const ev = evaluate(CATALOG, state, b);
    for (const r of ev.reqs) assert.ok(r.ok, `${id}/ref: falhou ${r.id} (${r.detail})`);
    assert.ok(bill(CATALOG, state).total <= b.budget, `${id}/ref: acima da verba`);
    assert.equal(findProblem(CATALOG, state, b), null, `${id}/ref: findProblem`);
  }
});

test('C7–C9: referências aprovadas nas três dificuldades', () => {
  assert.deepEqual(DIFFICULTIES.map((d) => d.id), ['facil', 'normal', 'profissional']);
  for (const d of DIFFICULTIES) for (const id of IDS) {
    const b = applyDifficulty(PHASES[id], d);
    const state = REFERENCES_C7_C9[id]();
    const cost = bill(CATALOG, state).total;
    assert.ok(cost <= b.budget, `${id}/${d.id}: custo ${cost} > verba ${b.budget}`);
    const scored = stars(CATALOG, state, b, { refCost: cost, mistakes: 0 });
    assert.equal(scored.stars, 3, `${id}/${d.id}: ${scored.stars} estrelas`);
    assert.equal(scored.withinBudget, true, `${id}/${d.id}: fora da verba`);
    assert.equal(findProblem(CATALOG, state, b), null, `${id}/${d.id}: findProblem`);
  }
});

test('C7–C9: as três referências têm assinaturas próprias e exports nomeados', () => {
  const sig = (fn) => [...new Set(fn().devices.map((d) => d.type))].sort().join('|');
  const seen = new Map();
  for (const id of IDS) {
    const s = sig(REFERENCES_C7_C9[id]);
    assert.ok(!seen.has(s), `${id} repete ${seen.get(s)}`);
    seen.set(s, id);
  }
  assert.equal(seen.size, 3);
  assert.equal(sig(referenceC7), sig(REFERENCES_C7_C9[IDS[0]]));
  assert.notEqual(sig(referenceC8), sig(referenceC9));
});

// ---------- negativos ----------

test('negativo: montagem com equipamento ou porta inexistente é recusada', () => {
  const bad = { devices: [{ uid: 'x', type: 'nao-existe', x: 0, y: 0 }], cables: [] };
  assert.throws(() => assertMount(bad, 'ruim'), /equipamento inexistente/);
  const broken = clone(referenceC7());
  broken.cables[0].to.port = 'porta-inexistente';
  assert.throws(() => assertMount(broken, 'cabo-ruim'), /porta de destino inexistente/);
  const reversed = clone(referenceC9());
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
      const broken = removeRole(REFERENCES_C7_C9[id](), role);
      const ev = evaluate(CATALOG, broken, b);
      assert.equal(ev.reqs.find((q) => q.id === r.id).ok, false, `${id}/${r.id}: continuou passando sem ${role}`);
    }
  }
});

test('negativo: sem energia e com custo estourado as checagens falham', () => {
  for (const id of IDS) {
    const b = PHASES[id];
    const noPower = clone(REFERENCES_C7_C9[id]());
    noPower.cables = noPower.cables.filter((c) => c.type !== 'ac');
    assert.equal(evaluate(CATALOG, noPower, b).reqs.find((r) => r.check.type === 'allActive').ok, false, `${id}: allActive passou sem energia`);
    const tooCostly = clone(REFERENCES_C7_C9[id]());
    for (let i = 0; i < 12; i++) tooCostly.devices.push({ uid: `caro#${i}`, type: 'cam-cinema', x: 0, y: 0 });
    assert.equal(evaluate(CATALOG, tooCostly, b).reqs.find((r) => r.check.type === 'budget').ok, false, `${id}: budget passou acima da verba`);
  }
});

test('negativo: o lote é isolado, não repete conteúdo e não toca arquivos compartilhados', () => {
  const before = BRIEFINGS.map((b) => b.id);
  for (const b of CAMPAIGN_C7_C9) assert.ok(before.includes(b.id), `${b.id} não registrado em BRIEFINGS`);
  for (const field of ['title', 'summary']) {
    const texts = CAMPAIGN_C7_C9.map((b) => b[field].pt);
    assert.equal(new Set(texts).size, texts.length, `${field} repetido dentro do lote`);
  }
  const axes = CAMPAIGN_C7_C9.map((b) => b.requirements.map((r) => `${r.check.type}:${r.check.role || r.check.via || r.check.per || ''}`).sort().join('|'));
  assert.equal(new Set(axes).size, axes.length, 'eixo didático repetido entre as fases');
  for (const rel of ['../src/data/campaign-c7-c9.js', '../src/data/solutions-c7-c9.js', '../tests/campaign-c7-c9.test.mjs', '../tests/e2e/qa_campaign_c7_c9.py']) {
    const text = readFileSync(fileURLToPath(new URL(rel, import.meta.url)), 'utf8');
    assert.ok(text.trim(), `${rel}: vazio`);
    if (rel.includes('src/data/')) assert.ok(!/from ['"].*(briefings|solutions)\.js/.test(text), `${rel}: importa arquivo compartilhado`);
  }
});
