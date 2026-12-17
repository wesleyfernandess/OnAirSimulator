// Campanha C1–C3: fases jogáveis, i18n, referências em todas as dificuldades e negativos.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BRIEFINGS, UPCOMING, DIFFICULTIES } from '../src/data/briefings.js';
import { CATALOG } from '../src/data/equipment.js';
import { REFERENCES } from '../src/data/solutions.js';
import { applyDifficulty, bill, computeActive, evaluate, findProblem, stars } from '../src/engine/graph.js';
import { tx } from '../src/i18n/i18n.js';

const IDS = ['c1-esports', 'c2-aula-magna', 'c3-feira-negocios'];
const PHASES = IDS.map((id) => BRIEFINGS.find((b) => b.id === id));
const clone = (v) => JSON.parse(JSON.stringify(v));
const phase = (id) => BRIEFINGS.find((b) => b.id === id);
const withoutDevice = (state, type) => {
  const s = clone(state);
  const gone = new Set(s.devices.filter((d) => d.type === type).map((d) => d.uid));
  assert.ok(gone.size, `dispositivo ${type} ausente na referência`);
  s.devices = s.devices.filter((d) => !gone.has(d.uid));
  s.cables = s.cables.filter((c) => !gone.has(c.from.uid) && !gone.has(c.to.uid));
  return s;
};
const withoutPower = (state, type) => {
  const s = clone(state);
  const uid = s.devices.find((d) => d.type === type).uid;
  const before = s.cables.length;
  s.cables = s.cables.filter((c) => !(c.to.uid === uid && c.to.port === 'in-ac-1' && c.type === 'ac'));
  assert.equal(s.cables.length, before - 1, `cabo de energia de ${type} não encontrado`);
  return { state: s, uid };
};

test('C1-C3: fases integradas e jogáveis, com F1-F7 preservadas e UPCOMING vazio', () => {
  assert.deepEqual(BRIEFINGS.slice(0, 7).map((b) => b.id),
    ['f1-forum', 'f2-podcast', 'f3-culto', 'f4-culto-completo', 'f5-show', 'f6-futsal', 'f7-webinar']);
  assert.deepEqual(BRIEFINGS.filter((b) => /^c/.test(b.id)).slice(0, 3).map((b) => b.id), IDS);
  assert.equal(new Set(BRIEFINGS.map((b) => b.id)).size, BRIEFINGS.length);
  assert.deepEqual(UPCOMING, [], 'fases jogáveis não podem ser anunciadas como próximas');
  assert.deepEqual(PHASES.map((b) => b.minLevel), [3, 5, 7]);
  assert.deepEqual(PHASES.map((b) => b.budget), [2800, 3900, 4600]);
  assert.deepEqual(PHASES.map((b) => b.requires), [['f1-forum'], ['c1-esports'], ['c2-aula-magna']]);
  assert.deepEqual(PHASES.map((b) => b.venue), [
    ['local-tomada', 'local-internet'],
    ['local-tomada', 'local-internet', 'local-telao'],
    ['local-tomada', 'local-tomada-palco', 'local-internet', 'local-telao']
  ]);
  for (const p of PHASES) {
    for (const id of p.venue) assert.ok(CATALOG[id]?.fixed, `${p.id}: venue ${id} não é fixo`);
    assert.ok(p.rundown.length >= 4 && p.notes.length >= 4 && p.requirements.length >= 10, `${p.id}: dados curtos`);
  }
});

test('C1–C3: todo texto visível tem pt, en e es; rótulos viram pt no motor', () => {
  for (const b of PHASES) {
    const texts = [
      [`${b.id}.title`, b.title], [`${b.id}.client`, b.client], [`${b.id}.summary`, b.summary],
      [`${b.id}.chapter`, b.chapter], ...b.notes.map((n, i) => [`${b.id}.notes[${i}]`, n]),
      ...b.rundown.flatMap(([time, what, detail], i) => [
        [`${b.id}.rundown[${i}].what`, what], [`${b.id}.rundown[${i}].detail`, detail]
      ]),
      ...b.requirements.flatMap((r) => [[`${b.id}/${r.id}.label`, r.label], [`${b.id}/${r.id}.hint`, r.hint]])
    ];
    for (const [path, v] of texts) {
      assert.deepEqual(Object.keys(v).sort(), ['en', 'es', 'pt'], `${path}: chaves`);
      for (const c of ['pt', 'en', 'es']) assert.equal(typeof v[c], 'string', `${path}: falta ${c}`);
      if (v.pt.length > 40) assert.notEqual(v.en, v.pt, `${path}: en igual ao pt`);
      assert.ok(!/\$\s?\d|R\$|r[ée]gie/i.test(`${v.pt} ${v.en} ${v.es}`), `${path}: texto proibido`);
      if (v.pt.includes('house mix')) for (const c of ['en', 'es']) assert.ok(v[c].includes('house mix'), `${path} (${c}): house mix`);
    }
    for (const r of b.requirements) {
      assert.equal(`${r.label}`, r.label.pt, `${b.id}/${r.id}: toString do rótulo`);
      assert.deepEqual(Object.keys(r.label).sort(), ['en', 'es', 'pt']);
      assert.notEqual(tx(r.label, 'en'), tx(r.label, 'pt'));
      assert.notEqual(tx(r.label, 'es'), tx(r.label, 'pt'));
    }
  }
});

test('C1–C3: referência passa em todas as dificuldades, com 3 estrelas e sem findProblem', () => {
  for (const b of PHASES) {
    const ref = REFERENCES[b.id]();
    const cost = bill(CATALOG, ref).total;
    for (const d of DIFFICULTIES) {
      const adjusted = applyDifficulty(b, d);
      const r = evaluate(CATALOG, ref, adjusted);
      assert.ok(r.allOk, `${b.id} (${d.id}): ${r.reqs.filter((q) => !q.ok).map((q) => q.id).join(', ')}`);
      assert.equal(findProblem(CATALOG, ref, adjusted), null, `${b.id} (${d.id})`);
      const s = stars(CATALOG, ref, adjusted, { refCost: cost, mistakes: 0 });
      assert.equal(s.stars, 3, `${b.id} (${d.id}): ${s.stars} estrelas, custo ${s.cost}/${s.budget}`);
      assert.ok(s.withinBudget, `${b.id} (${d.id}): custo ${s.cost} > verba ${s.budget}`);
    }
  }
});

test('C1–C3 negativo: equipamento obrigatório ausente derruba o requisito e o findProblem', () => {
  const cases = [
    ['c1-esports', 'cam-pov', 'pov'],
    ['c2-aula-magna', 'cam-ptz', 'ptz'],
    ['c3-feira-negocios', 'subwoofer', 'pa']
  ];
  for (const [id, type, requirement] of cases) {
    const b = phase(id), s = withoutDevice(REFERENCES[id](), type);
    const ev = evaluate(CATALOG, s, b);
    assert.equal(ev.reqs.find((r) => r.id === requirement).ok, false, `${id}: ${requirement} deveria falhar sem ${type}`);
    assert.ok(findProblem(CATALOG, s, b), `${id}: findProblem deveria apontar ${type}`);
  }
});

test('C1–C3 negativo: sem energia no corte, allActive falha e findProblem aponta a entrada AC', () => {
  const cases = [['c1-esports', 'switcher-hdmi-8'], ['c2-aula-magna', 'switcher-hdmi-8'], ['c3-feira-negocios', 'switcher']];
  for (const [id, type] of cases) {
    const b = phase(id), { state, uid } = withoutPower(REFERENCES[id](), type);
    assert.equal(computeActive(CATALOG, state).get(uid), false, `${id}: ${type} continua ativo`);
    assert.equal(evaluate(CATALOG, state, b).reqs.find((r) => r.id === 'power').ok, false, `${id}: allActive`);
    assert.deepEqual(findProblem(CATALOG, state, b)?.kind, 'inactive', `${id}: tipo do problema`);
    assert.equal(findProblem(CATALOG, state, b)?.uid, uid, `${id}: uid do problema`);
    assert.equal(findProblem(CATALOG, state, b)?.port, 'in-ac-1', `${id}: porta do problema`);
  }
});

test('C1–C3 negativo: verba abaixo do custo reprova o requisito budget', () => {
  for (const b of PHASES) {
    const s = REFERENCES[b.id]();
    const cost = bill(CATALOG, s).total;
    const tight = { ...b, budget: cost - 10 };
    assert.ok(cost > tight.budget, `${b.id}: custo ${cost}`);
    assert.equal(evaluate(CATALOG, s, tight).reqs.find((r) => r.id === 'budget').ok, false, `${b.id}: budget`);
    assert.equal(findProblem(CATALOG, s, tight)?.kind, 'budget', `${b.id}: findProblem budget`);
  }
});
