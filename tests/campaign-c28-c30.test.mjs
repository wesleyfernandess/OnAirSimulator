// Campanha C28–C30: contrato do lote isolado extraído de eddy/homologacao-expansao.
// Positivos: três fases jogáveis, i18n completa, referências/alternativas aprovadas
// em fácil/normal/profissional. Negativos: mount inválido, requisitos derrubados,
// texto com valor em $, rótulos sem identidade própria e qualquer alteração em
// BRIEFINGS/UPCOMING/REFERENCES. Nada é registrado nos módulos da main.
// O teste de isolamento aceita qualquer UPCOMING: só exige que o lote não vaze.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CATALOG, EQUIPMENT } from '../src/data/equipment.js';
import { BRIEFINGS, UPCOMING, DIFFICULTIES } from '../src/data/briefings.js';
import { REFERENCES } from '../src/data/solutions.js';
import { CAMPAIGN_C28_C30 } from '../src/data/campaign-c28-c30.js';
import { REFERENCES_C28_C30, ALTERNATIVES_C28_C30, referenceC28, referenceC29, referenceC30 } from '../src/data/solutions-c28-c30.js';
import { evaluate, bill, stars, findProblem, applyDifficulty } from '../src/engine/graph.js';
import { tx } from '../src/i18n/i18n.js';
const IDS = ['c28-apuracao-eleitoral', 'c29-formatura-militar', 'c30-final-esportiva'];
const LOT = new Set(IDS);
const FIXED = new Set(EQUIPMENT.filter((e) => e.fixed).map((e) => e.id));
const CHECK_TYPES = new Set(['reach', 'count', 'perRole', 'fed', 'via', 'shows', 'through', 'monitor', 'budget', 'allActive']);
const LANGS = ['pt', 'en', 'es'];
const PHASES = Object.fromEntries(CAMPAIGN_C28_C30.map((b) => [b.id, b]));
const ROLES = new Set(Object.values(CATALOG).flatMap((e) => e.roles || []));
const clone = (s) => ({ devices: s.devices.map((d) => ({ ...d })), cables: s.cables.map((c) => ({ ...c, from: { ...c.from }, to: { ...c.to } })) });
function assertText(value, path) {
  assert.ok(value && typeof value === 'object', `${path}: não é { pt, en, es }`);
  assert.deepEqual(Object.keys(value).sort(), LANGS.slice().sort(), `${path}: chaves de idioma`);
  for (const c of LANGS) {
    assert.equal(typeof value[c], 'string', `${path}/${c}: não é string`);
    assert.ok(value[c].trim(), `${path}/${c}: texto vazio`);
    assert.ok(!/\$/.test(value[c]), `${path}/${c}: valor em $ no texto`);
  }
  if (value.pt.length > 40) assert.notEqual(value.en, value.pt, `${path}: en igual ao pt`);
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
test('C28–C30: três fases, ids únicos, conteúdo e encadeamento da campanha', () => {
  assert.equal(CAMPAIGN_C28_C30.length, 3);
  assert.deepEqual(CAMPAIGN_C28_C30.map((b) => b.id), IDS);
  let last = 0;
  for (const b of CAMPAIGN_C28_C30) {
    assert.match(b.id, /^c(28|29|30)-[a-z0-9-]+$/);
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
      if (r.check.role) assert.ok(ROLES.has(r.check.role), `${b.id}/${r.id}: papel inventado (${r.check.role})`);
      if (r.check.via) assert.ok(ROLES.has(r.check.via), `${b.id}/${r.id}: via inventada (${r.check.via})`);
      if (r.check.per) assert.ok(ROLES.has(r.check.per), `${b.id}/${r.id}: per inventado (${r.check.per})`);
    }
  }
  assert.deepEqual(PHASES[IDS[0]].requires, ['c27-opera-legendas'], 'elo inicial mantido da fonte');
  assert.deepEqual(PHASES[IDS[1]].requires, [IDS[0]]);
  assert.deepEqual(PHASES[IDS[2]].requires, [IDS[1]]);
});
test('C28–C30: módulo isolado — não mexe em BRIEFINGS, UPCOMING nem REFERENCES', () => {
  const ids = BRIEFINGS.map((b) => b.id);
  assert.ok(Array.isArray(UPCOMING), 'UPCOMING pode ter qualquer conteúdo alheio ao lote');
  for (const id of IDS) {
    assert.ok(!ids.includes(id), `${id} vazou para BRIEFINGS`);
    assert.ok(!(id in REFERENCES), `${id} vazou para REFERENCES`);
    assert.ok(!UPCOMING.some((u) => u && u.id === id), `${id} vazou para UPCOMING`);
  }
  assert.ok(ids.includes('f1-forum') && ids.includes('f7-webinar'), 'fases anteriores preservadas');
});
test('C28–C30: todo texto visível tem pt/en/es completos, sem $ e com rótulos próprios', () => {
  for (const b of CAMPAIGN_C28_C30) for (const [path, value] of visibleTexts(b)) assertText(value, path);
  assert.equal(tx(PHASES[IDS[0]].title, 'en'), 'C28 · Election results night with CG and data');
  assert.equal(tx(PHASES[IDS[1]].title, 'es'), 'C29 · Graduación militar al aire libre');
  assert.equal(tx(PHASES[IDS[2]].title, 'es'), 'C30 · Gran final deportiva con enlace redundante');
  for (const b of CAMPAIGN_C28_C30) for (const r of b.requirements) {
    assert.equal(`${r.label}`, r.label.pt, `${b.id}/${r.id}: toString próprio do rótulo`);
    const d = Object.getOwnPropertyDescriptor(r.label, 'toString');
    assert.ok(d && d.value && d.enumerable === false, `${b.id}/${r.id}: toString não enumerável`);
    assert.notEqual(tx(r.label, 'en'), tx(r.label, 'pt'), `${b.id}/${r.id}: label en igual ao pt`);
    assert.notEqual(tx(r.label, 'es'), tx(r.label, 'pt'), `${b.id}/${r.id}: label es igual ao pt`);
  }
});
test('C28–C30: referências e alternativas usam equipamentos reais e passam em tudo', () => {
  for (const id of IDS) {
    const b = PHASES[id];
    for (const [tag, fn] of [['ref', REFERENCES_C28_C30[id]], ['alt', ALTERNATIVES_C28_C30[id]]]) {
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
test('C28–C30: referências aprovadas nas três dificuldades e registradas no mapa do lote', () => {
  for (const d of DIFFICULTIES) {
    for (const id of IDS) {
      assert.equal(typeof REFERENCES_C28_C30[id], 'function', `${id}: referência não registrada`);
      const b = applyDifficulty(PHASES[id], d);
      const state = REFERENCES_C28_C30[id]();
      const cost = bill(CATALOG, state).total;
      assert.ok(cost <= b.budget, `${id}/${d.id}: custo ${cost} > verba ${b.budget}`);
      const scored = stars(CATALOG, state, b, { refCost: cost, mistakes: 0 });
      assert.equal(scored.stars, 3, `${id}/${d.id}: ${scored.stars} estrelas`);
      assert.equal(scored.withinBudget, true, `${id}/${d.id}: fora da verba`);
      assert.equal(findProblem(CATALOG, state, b), null, `${id}/${d.id}: findProblem`);
    }
  }
});
test('C28–C30: as três referências e as três alternativas têm assinaturas próprias', () => {
  const sig = (fn) => [...new Set(fn().devices.map((d) => d.type))].sort().join('|');
  const seen = new Map();
  for (const [tag, set] of [['ref', REFERENCES_C28_C30], ['alt', ALTERNATIVES_C28_C30]]) {
    for (const id of IDS) {
      const s = sig(set[id]);
      assert.ok(!seen.has(s), `${id}/${tag} repete ${seen.get(s)}`);
      seen.set(s, `${id}/${tag}`);
    }
  }
  assert.equal(seen.size, 6);
  assert.notEqual(sig(referenceC28), sig(ALTERNATIVES_C28_C30[IDS[0]]));
  assert.notEqual(sig(referenceC29), sig(ALTERNATIVES_C28_C30[IDS[1]]));
  assert.notEqual(sig(referenceC30), sig(ALTERNATIVES_C28_C30[IDS[2]]));
  for (const fn of [referenceC28, referenceC29, referenceC30]) assertMount(fn(), `fn/${fn.name}`);
});
// ---------- negativos ----------
test('negativo: montagem com equipamento ou porta inexistente é recusada', () => {
  const bad = { devices: [{ uid: 'x', type: 'nao-existe', x: 0, y: 0 }], cables: [] };
  assert.throws(() => assertMount(bad, 'ruim'), /equipamento inexistente/);
  const state = referenceC30();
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
      const broken = removeRole(REFERENCES_C28_C30[id](), role);
      const ev = evaluate(CATALOG, broken, b);
      assert.equal(ev.reqs.find((q) => q.id === r.id).ok, false, `${id}/${r.id}: continuou passando sem ${role}`);
    }
  }
});
test('negativo: sem energia e com custo estourado as checagens falham', () => {
  for (const id of IDS) {
    const b = PHASES[id];
    const noPower = clone(REFERENCES_C28_C30[id]());
    noPower.cables = noPower.cables.filter((c) => c.type !== 'ac');
    assert.equal(evaluate(CATALOG, noPower, b).reqs.find((r) => r.check.type === 'allActive').ok, false, `${id}: allActive passou sem energia`);
    const tooCostly = clone(REFERENCES_C28_C30[id]());
    for (let i = 0; i < 12; i++) tooCostly.devices.push({ uid: `caro#${i}`, type: 'cam-cinema', x: 0, y: 0 });
    assert.equal(evaluate(CATALOG, tooCostly, b).reqs.find((r) => r.check.type === 'budget').ok, false, `${id}: budget passou acima da verba`);
  }
});
test('negativo: o lote não duplica id, não repete conteúdo e não inventa eixo', () => {
  for (const b of CAMPAIGN_C28_C30) assert.ok(!BRIEFINGS.some((p) => p.id === b.id), `${b.id} já existia`);
  for (const field of ['title', 'summary']) {
    const texts = CAMPAIGN_C28_C30.map((b) => b[field].pt);
    assert.equal(new Set(texts).size, texts.length, `${field} repetido dentro do lote`);
  }
  const axes = CAMPAIGN_C28_C30.map((b) => b.requirements.map((r) => `${r.check.type}:${r.check.role || r.check.via || r.check.per || ''}`).sort().join('|'));
  assert.equal(new Set(axes).size, axes.length, 'eixo didático repetido entre as fases');
  for (const id of IDS) assert.ok(LOT.has(id));
});
test('negativo: módulos do lote são arquivos próprios', () => {
  for (const rel of ['../src/data/campaign-c28-c30.js', '../src/data/solutions-c28-c30.js', '../tests/campaign-c28-c30.test.mjs', '../tests/e2e/qa_campaign_c28_c30.py']) {
    assert.doesNotThrow(() => readFileSync(fileURLToPath(new URL(rel, import.meta.url))), `${rel}: ausente`);
  }
});
