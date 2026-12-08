// Campanha C16–C18: contrato do lote isolado extraído de eddy/homologacao-expansao.
// Positivos: três fases com i18n pt/en/es, referências e alternativas aprovadas em
// fácil/normal/profissional. Negativos: montagem inválida, requisitos derrubados,
// texto com "$"+dígito e módulos que não são próprios. Nenhuma spec inventada.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CATALOG, EQUIPMENT } from '../src/data/equipment.js';
import { BRIEFINGS, DIFFICULTIES } from '../src/data/briefings.js';
import { CAMPAIGN_C16_C18 } from '../src/data/campaign-c16-c18.js';
import {
  REFERENCES_C16_C18, ALTERNATIVES_C16_C18,
  referenceC16, referenceC17, referenceC18,
  alternativeC16, alternativeC17, alternativeC18,
} from '../src/data/solutions-c16-c18.js';
import { evaluate, bill, stars, findProblem, applyDifficulty } from '../src/engine/graph.js';
import { tx } from '../src/i18n/i18n.js';

const IDS = ['c16-congresso-hibrido', 'c17-casamento-externo', 'c18-comedia-clube'];
const FIXED = new Set(EQUIPMENT.filter((e) => e.fixed).map((e) => e.id));
const CHECK_TYPES = new Set(['reach', 'count', 'perRole', 'fed', 'via', 'shows', 'through', 'monitor', 'budget', 'allActive']);
const LANGS = ['pt', 'en', 'es'];
const PHASES = Object.fromEntries(CAMPAIGN_C16_C18.map((b) => [b.id, b]));
const SETS = [['ref', REFERENCES_C16_C18], ['alt', ALTERNATIVES_C16_C18]];

const clone = (s) => ({ devices: s.devices.map((d) => ({ ...d })), cables: s.cables.map((c) => ({ ...c, from: { ...c.from }, to: { ...c.to } })) });
const signature = (fn) => [...new Set(fn().devices.map((d) => d.type))].sort().join('|');

// Assinatura exata dos checks da fonte: nenhum requisito pode ser acrescentado ou trocado.
const SOURCE_CHECKS = {
  'c16-congresso-hibrido': 'allActive:|budget:|count:audio-tech|count:coordinator|count:operator|count:video-tech|fed:audio-recorder|fed:pa-speaker|monitor:|perRole:tripod|reach:camera|reach:decoder|reach:mic|reach:mic-ambient|reach:mixer|reach:slides|shows:screen|through:mixer|via:camera',
  'c17-casamento-externo': 'allActive:|budget:|count:audio-tech|count:camera-operator|count:operator|count:video-tech|fed:audio-recorder|fed:pa-speaker|monitor:|perRole:tripod|reach:camera|reach:camera-cinema|reach:mic|reach:mic-ambient|reach:mic-lapel|reach:mic-shotgun|reach:mixer|through:mixer|via:camera',
  'c18-comedia-clube': 'allActive:|budget:|count:audio-tech|count:camera-operator|count:operator|count:video-tech|fed:audio-recorder|fed:pa-speaker|monitor:|perRole:tripod|reach:camera|reach:camera-broadcast|reach:graphics|reach:mic|reach:mic-ambient|reach:mic-lapel|reach:mic-wireless|reach:mixer|reach:playback|shows:screen|through:mixer',
};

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

test('C16–C18: três fases próprias, ids únicos e encadeamento da fonte', () => {
  assert.equal(CAMPAIGN_C16_C18.length, 3);
  assert.deepEqual(CAMPAIGN_C16_C18.map((b) => b.id), IDS);
  const budgets = [8500, 9000, 8800];
  let last = 0;
  for (const [i, b] of CAMPAIGN_C16_C18.entries()) {
    assert.match(b.id, /^c1[678]-[a-z0-9-]+$/);
    assert.ok(b.title.pt.includes(' · ') && b.client && b.summary && b.chapter);
    assert.ok(Number.isInteger(b.minLevel) && b.minLevel > last, `${b.id}: nível regrediu`);
    last = b.minLevel;
    assert.equal(b.budget, budgets[i]);
    assert.deepEqual(b.stars, { efficiency: 1.05, mistakes: 0 });
    assert.ok(b.rundown.length >= 4 && b.notes.length >= 5);
    for (const id of b.venue) assert.ok(FIXED.has(id), `${b.id}: venue não fixo (${id})`);
    const reqIds = new Set();
    for (const r of b.requirements) {
      assert.ok(r.id && !reqIds.has(r.id), `${b.id}: requisito repetido (${r.id})`);
      reqIds.add(r.id);
      assert.ok(CHECK_TYPES.has(r.check.type), `${b.id}/${r.id}: check desconhecido`);
      const k = r.check;
      assert.ok(!('min' in k) || k.min > 0, `${b.id}/${r.id}: min inválido`);
    }
  }
  assert.deepEqual(PHASES[IDS[0]].requires, ['c15-arena-esports-2'], 'C16 herda o elo da fonte');
  assert.deepEqual(PHASES[IDS[1]].requires, [IDS[0]]);
  assert.deepEqual(PHASES[IDS[2]].requires, [IDS[1]]);
  assert.deepEqual(CAMPAIGN_C16_C18.map((b) => b.minLevel), [24, 26, 28]);
  assert.deepEqual(CAMPAIGN_C16_C18.map((b) => b.rundown.map((r) => r[0])), [
    ['08:00', '08:10', '09:00', '10:00', '11:00'],
    ['16:00', '16:30', '16:45', '17:20', '18:00'],
    ['20:00', '20:10', '20:50', '21:00', '22:00'],
  ]);
});

test('C16–C18: todo texto visível tem pt/en/es oficiais, sem $ e com house mix', () => {
  for (const b of CAMPAIGN_C16_C18) for (const [path, value] of visibleTexts(b)) assertText(value, path);
  assert.equal(tx(PHASES[IDS[0]].title, 'en'), 'C16 · Hybrid conference with a remote speaker');
  assert.equal(tx(PHASES[IDS[1]].title, 'es'), 'C17 · Boda al aire libre con energía propia');
  assert.equal(tx(PHASES[IDS[2]].title, 'en'), 'C18 · Comedy show with screen and matrix');
  assert.equal(tx(PHASES[IDS[2]].chapter, 'es'), 'Música y entretenimiento');
  const remote = PHASES[IDS[0]].requirements.find((r) => r.id === 'remote');
  assert.equal(tx(remote.label, 'en'), 'Remote speaker on air');
  assert.equal(tx(remote.hint, 'es'), 'El decoder recibe la red del router y entrega el ponente en HDMI al corte.');
  for (const b of CAMPAIGN_C16_C18) for (const r of b.requirements) {
    assert.equal(tx(r.label, 'pt'), r.label.pt, `${b.id}/${r.id}: rótulo próprio em pt`);
  }
});

test('C16–C18: referências e alternativas usam equipamentos reais e passam em tudo', () => {
  for (const id of IDS) {
    const b = PHASES[id];
    for (const [tag, set] of SETS) {
      const fn = set[id];
      assert.equal(typeof fn, 'function', `${id}: sem ${tag}`);
      const state = fn();
      assert.ok(state.devices.length > 0 && state.cables.length > 0);
      assertMount(state, `${id}/${tag}`);
      const ev = evaluate(CATALOG, state, b);
      for (const r of ev.reqs) assert.ok(r.ok, `${id}/${tag}: falhou ${r.id} (${r.detail})`);
      assert.equal(ev.allOk, true, `${id}/${tag}: allOk`);
      const cost = bill(CATALOG, state).total;
      assert.ok(cost <= b.budget, `${id}/${tag}: custo ${cost} > verba ${b.budget}`);
      assert.equal(findProblem(CATALOG, state, b), null, `${id}/${tag}: findProblem`);
      assert.equal(stars(CATALOG, state, b, { refCost: cost, mistakes: 0 }).stars, 3, `${id}/${tag}: 3 estrelas`);
    }
  }
});

test('C16–C18: referências e alternativas aprovadas nas três dificuldades', () => {
  for (const d of DIFFICULTIES) {
    for (const id of IDS) {
      const refCost = bill(CATALOG, REFERENCES_C16_C18[id]()).total;
      for (const [tag, set] of SETS) {
        const b = applyDifficulty(PHASES[id], d);
        const state = set[id]();
        const cost = bill(CATALOG, state).total;
        assert.ok(cost <= b.budget, `${id}/${d.id}/${tag}: custo ${cost} > verba ${b.budget}`);
        const scored = stars(CATALOG, state, b, { refCost, mistakes: 0 });
        assert.equal(scored.stars, 3, `${id}/${d.id}/${tag}: ${scored.stars} estrelas`);
        assert.equal(scored.withinBudget, true, `${id}/${d.id}/${tag}: fora da verba`);
        assert.equal(findProblem(CATALOG, state, b), null, `${id}/${d.id}/${tag}: findProblem`);
      }
    }
  }
});

test('C16–C18: as três referências e as três alternativas têm assinaturas próprias', () => {
  const seen = new Map();
  for (const [tag, set] of SETS) {
    for (const id of IDS) {
      const s = signature(set[id]);
      assert.ok(!seen.has(s), `${id}/${tag} repete ${seen.get(s)}`);
      seen.set(s, `${id}/${tag}`);
    }
  }
  assert.equal(seen.size, 6);
  assert.notEqual(signature(referenceC16), signature(alternativeC16));
  assert.notEqual(signature(referenceC17), signature(alternativeC17));
  assert.notEqual(signature(referenceC18), signature(alternativeC18));
});

// ---------- negativos ----------

test('negativo: montagem com equipamento ou porta inexistente é recusada', () => {
  const bad = { devices: [{ uid: 'x', type: 'nao-existe', x: 0, y: 0 }], cables: [] };
  assert.throws(() => assertMount(bad, 'ruim'), /equipamento inexistente/);
  const broken = clone(referenceC18());
  broken.cables[0].to.port = 'porta-inexistente';
  assert.throws(() => assertMount(broken, 'cabo-ruim'), /porta de destino inexistente/);
  const reversed = clone(referenceC17());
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
      const broken = removeRole(REFERENCES_C16_C18[id](), role);
      const ev = evaluate(CATALOG, broken, b);
      assert.equal(ev.reqs.find((q) => q.id === r.id).ok, false, `${id}/${r.id}: continuou passando sem ${role}`);
    }
  }
});

test('negativo: sem energia e com custo estourado as checagens falham', () => {
  for (const id of IDS) {
    const b = PHASES[id];
    const noPower = clone(REFERENCES_C16_C18[id]());
    noPower.cables = noPower.cables.filter((c) => c.type !== 'ac');
    assert.equal(evaluate(CATALOG, noPower, b).reqs.find((r) => r.check.type === 'allActive').ok, false, `${id}: allActive passou sem energia`);
    const tooCostly = clone(REFERENCES_C16_C18[id]());
    for (let i = 0; i < 12; i++) tooCostly.devices.push({ uid: `caro#${i}`, type: 'cam-cinema', x: 0, y: 0 });
    assert.equal(evaluate(CATALOG, tooCostly, b).reqs.find((r) => r.check.type === 'budget').ok, false, `${id}: budget passou acima da verba`);
  }
});

test('negativo: módulo não inventa requisitos, não repete fases e não é integrado na main', () => {
  const ids = BRIEFINGS.map((b) => b.id);
  assert.equal(new Set(ids).size, ids.length, 'id duplicado em BRIEFINGS');
  for (const b of CAMPAIGN_C16_C18) {
    assert.ok(!ids.includes(b.id), `${b.id}: fase já existe na main`);
    const actual = b.requirements.map((r) => `${r.check.type}:${r.check.role || r.check.via || r.check.per || ''}`).sort().join('|');
    assert.equal(actual, SOURCE_CHECKS[b.id], `${b.id}: assinatura de checks divergente da fonte`);
  }
  for (const field of ['title', 'summary']) {
    const texts = CAMPAIGN_C16_C18.map((b) => b[field].pt);
    assert.equal(new Set(texts).size, texts.length, `${field} repetido dentro do lote`);
  }
  const axes = CAMPAIGN_C16_C18.map((b) => b.requirements.map((r) => `${r.check.type}:${r.check.role || r.check.via || r.check.per || ''}`).sort().join('|'));
  assert.equal(new Set(axes).size, axes.length, 'eixo didático repetido entre as fases');
});

test('negativo: módulos do lote são arquivos próprios', () => {
  for (const rel of ['../src/data/campaign-c16-c18.js', '../src/data/solutions-c16-c18.js', '../tests/campaign-c16-c18.test.mjs', '../tests/e2e/qa_campaign_c16_c18.py']) {
    assert.doesNotThrow(() => readFileSync(fileURLToPath(new URL(rel, import.meta.url))), `${rel}: ausente`);
  }
  for (const set of [REFERENCES_C16_C18, ALTERNATIVES_C16_C18]) assert.deepEqual(Object.keys(set).sort(), IDS.slice().sort());
  assert.deepEqual(IDS.map((id) => REFERENCES_C16_C18[id]), [referenceC16, referenceC17, referenceC18]);
  assert.deepEqual(IDS.map((id) => ALTERNATIVES_C16_C18[id]), [alternativeC16, alternativeC17, alternativeC18]);
});
