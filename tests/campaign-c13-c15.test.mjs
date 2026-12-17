// Contrato do módulo isolado C13–C15, derivado de eddy/homologacao-expansao (campaign4.js e
// solutions-campaign4.js). Positivos: três fases, i18n pt/en/es, referência e alternativa aprovadas
// em fácil/normal/profissional. Negativos: montagem inválida, requisitos derrubados, texto com $,
// registro indevido em BRIEFINGS/solutions.js e qualquer alteração de spec em relação à fonte.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CATALOG, EQUIPMENT } from '../src/data/equipment.js';
import { BRIEFINGS, UPCOMING, DIFFICULTIES } from '../src/data/briefings.js';
import { CAMPAIGN_C13_C15 } from '../src/data/campaign-c13-c15.js';
import { REFERENCES } from '../src/data/solutions.js';
import {
  REFERENCES_C13_C15, ALTERNATIVES_C13_C15,
  referenceC13, referenceC14, referenceC15,
  alternativeC13, alternativeC14, alternativeC15,
} from '../src/data/solutions-c13-c15.js';
import { evaluate, bill, stars, findProblem, applyDifficulty } from '../src/engine/graph.js';
import { tx } from '../src/i18n/i18n.js';

const IDS = ['c13-documentario-campo', 'c14-cozinha-ao-vivo', 'c15-arena-esports-2'];
const PHASES = Object.fromEntries(CAMPAIGN_C13_C15.map((b) => [b.id, b]));
const FIXED = new Set(EQUIPMENT.filter((e) => e.fixed).map((e) => e.id));
const LANGS = ['pt', 'en', 'es'];
const CHECK_TYPES = new Set(['reach', 'count', 'perRole', 'fed', 'via', 'shows', 'through', 'monitor', 'budget', 'allActive']);
const SIGNATURE = (state) => [...new Set(state.devices.map((d) => d.type))].sort().join('|');
const clone = (s) => ({
  devices: s.devices.map((d) => ({ ...d })),
  cables: s.cables.map((c) => ({ ...c, from: { ...c.from }, to: { ...c.to } })),
});

// Spec exata da fonte (nenhum requisito, check, verba ou vene novo foi inventado).
const SOURCE_SPEC = {
  'c13-documentario-campo': {
    minLevel: 20, budget: 4200, venue: ['local-tomada', 'local-internet'],
    reqs: ['cams:reach', 'mirrorless:reach', 'sdi:via', 'shotgun:reach', 'mics:reach', 'backup:shows',
      'monitor:shows', 'mixer:reach', 'encoder:through', 'power:allActive', 'tripe:perRole',
      'op:count', 'camera-op:count', 'audio:count', 'budget:budget'], notes: 7,
  },
  'c14-cozinha-ao-vivo': {
    minLevel: 21, budget: 7000, venue: ['local-tomada', 'local-tomada-palco', 'local-internet'],
    reqs: ['cams:reach', 'ptz:reach', 'pov:reach', 'playback:reach', 'gc:reach', 'mics:reach',
      'lapel:reach', 'headset:reach', 'mixer:reach', 'encoder:through', 'mv:monitor', 'power:allActive',
      'tripe:perRole', 'op:count', 'ptz-op:count', 'audio:count', 'video:count', 'budget:budget'], notes: 7,
  },
  'c15-arena-esports-2': {
    minLevel: 22, budget: 12500, venue: ['local-tomada', 'local-tomada-palco', 'local-internet'],
    reqs: ['cams:reach', 'broadcast:reach', 'replay:reach', 'replay-in:shows', 'gc:reach', 'led:shows',
      'mics:reach', 'casters:reach', 'amb:reach', 'returns:fed', 'comm:count', 'tally:count',
      'mixer:reach', 'encoder:through', 'mv:monitor', 'power:allActive', 'tripe:perRole', 'op:count',
      'replay-op:count', 'gc-op:count', 'audio:count', 'video:count', 'coord:count', 'game-feeds:reach', 'budget:budget'], notes: 9,
  },
};

function assertText(value, path) {
  assert.ok(value && typeof value === 'object', `${path}: não é { pt, en, es }`);
  assert.deepEqual(Object.keys(value).sort(), LANGS.slice().sort(), `${path}: chaves de idioma`);
  for (const c of LANGS) {
    assert.equal(typeof value[c], 'string', `${path}/${c}: não é string`);
    assert.ok(value[c].trim(), `${path}/${c}: texto vazio`);
    assert.ok(!/(R\$|\$\s?\d)/.test(value[c]), `${path}/${c}: valor em $ no texto`);
  }
  if (value.pt.length > 40) assert.notEqual(value.en, value.pt, `${path}: en igual ao pt`);
}

function visibleTexts(b) {
  const out = [
    [`${b.id}.title`, b.title], [`${b.id}.client`, b.client],
    [`${b.id}.summary`, b.summary], [`${b.id}.chapter`, b.chapter],
  ];
  b.rundown.forEach(([time, item, detail], i) => out.push(
    [`${b.id}.rundown.${i}.${time}.item`, item], [`${b.id}.rundown.${i}.${time}.detail`, detail],
  ));
  b.notes.forEach((n, i) => out.push([`${b.id}.notes.${i}`, n]));
  for (const r of b.requirements) out.push([`${b.id}/${r.id}.label`, r.label], [`${b.id}/${r.id}.hint`, r.hint]);
  return out;
}

// Cópia da checagem de montagem de catalog.test.mjs: o lote não depende de teste alheio.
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

test('C13–C15: três fases, spec idêntica à fonte e encadeamento próprio', () => {
  assert.equal(CAMPAIGN_C13_C15.length, 3);
  assert.deepEqual(CAMPAIGN_C13_C15.map((b) => b.id), IDS);
  let last = 0;
  for (const b of CAMPAIGN_C13_C15) {
    const spec = SOURCE_SPEC[b.id];
    assert.match(b.id, /^c1[345]-[a-z0-9-]+$/, `${b.id}: id fora do padrão`);
    assert.ok(b.title.pt.includes('C1') && b.client && b.summary && b.chapter, `${b.id}: conteúdo ausente`);
    assert.equal(b.minLevel, spec.minLevel, `${b.id}: minLevel alterado`);
    assert.ok(b.minLevel >= last, `${b.id}: nível regrediu`);
    last = b.minLevel;
    assert.equal(b.budget, spec.budget, `${b.id}: verba alterada`);
    assert.equal(b.stars.efficiency, 1.05);
    assert.equal(b.stars.mistakes, 0);
    assert.deepEqual(b.venue, spec.venue, `${b.id}: venue alterado`);
    for (const id of b.venue) assert.ok(FIXED.has(id), `${b.id}: venue não fixo (${id})`);
    assert.equal(b.rundown.length, 5, `${b.id}: roteiro alterado`);
    assert.equal(b.notes.length, spec.notes, `${b.id}: notas alteradas`);
    assert.deepEqual(b.requirements.map((r) => `${r.id}:${r.check.type}`), spec.reqs, `${b.id}: requisitos/checks alterados`);
    const reqIds = new Set();
    for (const r of b.requirements) {
      assert.ok(!reqIds.has(r.id), `${b.id}: requisito repetido (${r.id})`);
      reqIds.add(r.id);
      assert.ok(CHECK_TYPES.has(r.check.type), `${b.id}/${r.id}: check desconhecido`);
    }
  }
  assert.deepEqual(PHASES[IDS[0]].requires, ['c12-podcast-ifb'], 'C13 mantém o elo da fonte');
  assert.deepEqual(PHASES[IDS[1]].requires, [IDS[0]]);
  assert.deepEqual(PHASES[IDS[2]].requires, [IDS[1]]);
});

test('C13–C15: registradas em BRIEFINGS/solutions.js com registro único', () => {
  const ids = BRIEFINGS.map((b) => b.id);
  for (const id of IDS) {
    assert.ok(ids.includes(id), `${id} não foi registrado em BRIEFINGS`);
    assert.equal(typeof REFERENCES[id], 'function', `${id} não foi registrado em REFERENCES`);
  }
  assert.deepEqual(UPCOMING, [], 'UPCOMING vazio');
  assert.deepEqual(DIFFICULTIES.map((d) => d.id), ['facil', 'normal', 'profissional'], 'perfil de dificuldade alterado');
  assert.equal(new Set(ids).size, ids.length, 'id duplicado em BRIEFINGS');
  const solutions = readFileSync(fileURLToPath(new URL('../src/data/solutions.js', import.meta.url)), 'utf8');
  assert.ok(solutions.includes('solutions-c13-c15'), 'solutions.js não registra o módulo');
  const briefings = readFileSync(fileURLToPath(new URL('../src/data/briefings.js', import.meta.url)), 'utf8');
  assert.ok(briefings.includes('campaign-c13-c15'), 'briefings.js não registra o módulo');
});

test('C13–C15: todo texto visível tem pt/en/es oficiais e sem valor em $', () => {
  for (const b of CAMPAIGN_C13_C15) for (const [path, value] of visibleTexts(b)) assertText(value, path);
  assert.equal(tx(PHASES[IDS[0]].title, 'en'), 'C13 · Documentary and field interview');
  assert.equal(tx(PHASES[IDS[0]].title, 'es'), 'C13 · Documental y entrevista de campo');
  assert.equal(tx(PHASES[IDS[1]].client, 'en'), 'Sabor em Casa channel · live show');
  assert.equal(tx(PHASES[IDS[2]].chapter, 'es'), 'Deportes');
  const cams = PHASES[IDS[1]].requirements.find((r) => r.id === 'cams');
  assert.equal(tx(cams.label, 'en'), 'C14 · 3 cameras on air');
  assert.equal(tx(cams.hint, 'es'), 'PTZ en el plano general, mirrorless en el primer plano y POV suspendida en la bancada: tres fuentes en el corte.');
  for (const b of CAMPAIGN_C13_C15) for (const r of b.requirements) {
    assert.equal(`${r.label}`, r.label.pt, `${b.id}/${r.id}: rótulo do motor em pt`);
  }
});

test('C13–C15: rótulos próprios do módulo (objetos locais, não compartilhados)', () => {
  const shared = new Set();
  for (const b of BRIEFINGS.filter((x) => !/^c/.test(x.id))) for (const r of b.requirements) shared.add(r.label);
  for (const b of CAMPAIGN_C13_C15) for (const r of b.requirements) {
    assert.ok(!shared.has(r.label), `${b.id}/${r.id}: rótulo compartilhado com fase existente`);
    assert.notEqual(r.label.pt, r.hint.pt, `${b.id}/${r.id}: dica igual ao rótulo`);
  }
  const module = readFileSync(fileURLToPath(new URL('../src/data/campaign-c13-c15.js', import.meta.url)), 'utf8');
  assert.ok(!module.includes("from '../src/data/briefings.js'"), 'o módulo importa rótulos alheios');
  const notes = CAMPAIGN_C13_C15.map((b) => b.notes.map((n) => n.pt).join('|'));
  assert.equal(new Set(notes).size, notes.length, 'notas repetidas entre fases');
});

test('C13–C15: referências e alternativas usam equipamentos reais e passam em tudo', () => {
  for (const id of IDS) {
    for (const [tag, fn] of [['ref', REFERENCES_C13_C15[id]], ['alt', ALTERNATIVES_C13_C15[id]]]) {
      assert.equal(typeof fn, 'function', `${id}: sem ${tag}`);
      const state = fn();
      assert.ok(state.devices.length > 0 && state.cables.length > 0, `${id}/${tag}: bancada vazia`);
      assertMount(state, `${id}/${tag}`);
      const ev = evaluate(CATALOG, state, PHASES[id]);
      for (const r of ev.reqs) assert.ok(r.ok, `${id}/${tag}: falhou ${r.id} (${r.detail})`);
      assert.ok(bill(CATALOG, state).total <= PHASES[id].budget, `${id}/${tag}: acima da verba`);
      assert.equal(findProblem(CATALOG, state, PHASES[id]), null, `${id}/${tag}: findProblem`);
    }
  }
});

test('C13–C15: referências e alternativas aprovadas em fácil/normal/profissional', () => {
  for (const d of DIFFICULTIES) {
    for (const id of IDS) {
      const base = applyDifficulty(PHASES[id], d);
      const refCost = bill(CATALOG, REFERENCES_C13_C15[id]()).total;
      for (const [tag, fn] of [['ref', REFERENCES_C13_C15[id]], ['alt', ALTERNATIVES_C13_C15[id]]]) {
        const state = fn();
        const cost = bill(CATALOG, state).total;
        assert.ok(cost <= base.budget, `${id}/${tag}/${d.id}: custo ${cost} > verba ${base.budget}`);
        const ev = evaluate(CATALOG, state, base);
        for (const r of ev.reqs) assert.ok(r.ok, `${id}/${tag}/${d.id}: falhou ${r.id}`);
        const scored = stars(CATALOG, state, base, { refCost, mistakes: 0 });
        assert.equal(scored.stars, 3, `${id}/${tag}/${d.id}: ${scored.stars} estrelas`);
        assert.equal(scored.withinBudget, true, `${id}/${tag}/${d.id}: fora da verba`);
        assert.equal(findProblem(CATALOG, state, base), null, `${id}/${tag}/${d.id}: findProblem`);
      }
    }
  }
});

test('C13–C15: seis assinaturas próprias, distintas das fases existentes', () => {
  const existing = new Set(BRIEFINGS.filter((b) => !/^c/.test(b.id)).map((b) => SIGNATURE(REFERENCES[b.id]())));
  const seen = new Map();
  for (const [tag, set] of [['ref', REFERENCES_C13_C15], ['alt', ALTERNATIVES_C13_C15]]) {
    for (const id of IDS) {
      const sig = SIGNATURE(set[id]());
      assert.ok(!existing.has(sig), `${id}/${tag}: assinatura idêntica a fase existente`);
      assert.ok(!seen.has(sig), `${id}/${tag}: assinatura repetida em ${seen.get(sig)}`);
      seen.set(sig, `${id}/${tag}`);
    }
  }
  assert.equal(seen.size, 6);
  for (const [fn, alt] of [[referenceC13, alternativeC13], [referenceC14, alternativeC14], [referenceC15, alternativeC15]]) {
    assert.notEqual(SIGNATURE(fn()), SIGNATURE(alt()), 'alternativa igual à referência');
  }
});

// ---------- negativos ----------

test('negativo: montagem com equipamento ou porta inexistente é recusada', () => {
  const bad = { devices: [{ uid: 'x', type: 'nao-existe', x: 0, y: 0 }], cables: [] };
  assert.throws(() => assertMount(bad, 'ruim'), /equipamento inexistente/);
  const broken = clone(referenceC13());
  broken.cables[0].to.port = 'porta-inexistente';
  assert.throws(() => assertMount(broken, 'cabo-ruim'), /porta de destino inexistente/);
  const reversed = clone(referenceC15());
  const c = reversed.cables.find((x) => x.type === 'ac');
  [c.from, c.to] = [c.to, c.from];
  assert.throws(() => assertMount(reversed, 'invertido'), /origem não é saída/);
  assert.throws(() => assertText({ pt: 'R$ 10', en: '10 USD', es: '10 USD' }, 'dinheiro'), /valor em \$/);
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
      const broken = removeRole(REFERENCES_C13_C15[id](), role);
      const ev = evaluate(CATALOG, broken, b);
      assert.equal(ev.reqs.find((q) => q.id === r.id).ok, false, `${id}/${r.id}: continuou passando sem ${role}`);
    }
  }
});

test('negativo: sem energia, com custo estourado e sem câmera no replay as checagens falham', () => {
  for (const id of IDS) {
    const b = PHASES[id];
    const noPower = clone(REFERENCES_C13_C15[id]());
    noPower.cables = noPower.cables.filter((c) => c.type !== 'ac');
    assert.equal(evaluate(CATALOG, noPower, b).reqs.find((r) => r.check.type === 'allActive').ok, false, `${id}: allActive passou sem energia`);
    const tooCostly = clone(REFERENCES_C13_C15[id]());
    for (let i = 0; i < 12; i++) tooCostly.devices.push({ uid: `caro#${i}`, type: 'cam-cinema', x: 0, y: 0 });
    assert.equal(evaluate(CATALOG, tooCostly, b).reqs.find((r) => r.check.type === 'budget').ok, false, `${id}: budget passou acima da verba`);
  }
  const b15 = PHASES[IDS[2]];
  const noCam = clone(referenceC15());
  const camUid = noCam.devices.find((d) => CATALOG[d.type].roles.includes('camera-broadcast')).uid;
  noCam.cables = noCam.cables.filter((c) => c.from.uid !== camUid || c.to.uid !== camUid);
  const lostCam = noCam.devices.find((d) => d.type === 'cam-broadcast');
  noCam.devices = noCam.devices.filter((d) => d !== lostCam);
  assert.equal(evaluate(CATALOG, noCam, b15).reqs.find((r) => r.id === 'replay-in').ok, false, 'replay-in passou sem câmera');
});

test('negativo: os quatro arquivos do lote são próprios e não substituem os base', () => {
  for (const rel of [
    '../src/data/campaign-c13-c15.js', '../src/data/solutions-c13-c15.js',
    '../tests/campaign-c13-c15.test.mjs', '../tests/e2e/qa_campaign_c13_c15.py',
  ]) {
    assert.doesNotThrow(() => readFileSync(fileURLToPath(new URL(rel, import.meta.url))), `${rel}: ausente`);
  }
  assert.notEqual(CAMPAIGN_C13_C15, BRIEFINGS, 'o módulo não pode ser o BRIEFINGS');
  assert.ok(BRIEFINGS.find((b) => b.id === IDS[0]), `${IDS[0]} não integrado`);
});
