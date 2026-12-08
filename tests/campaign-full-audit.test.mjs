// Auditoria de fechamento da campanha: TODAS as 49 fases (F1-F16, B1-B2, C1-C31),
// não apenas as 11 fases C do PR consolidado. Nenhuma funcionalidade nova: só provas.
// Executado na árvore materializada 2aaa121 (checkpoint 648d3be), sem push/merge.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BRIEFINGS, DIFFICULTIES, UPCOMING } from '../src/data/briefings.js';
import { CATALOG, EQUIPMENT } from '../src/data/equipment.js';
import { PORTS } from '../src/data/ports.js';
import { REFERENCES } from '../src/data/solutions.js';
import { applyDifficulty, bill, evaluate, findProblem, stars } from '../src/engine/graph.js';
import { dataText } from '../src/ui/engmsg.js';
import { tx } from '../src/i18n/i18n.js';

const LANGS = ['pt', 'en', 'es'];
// Base origin/main: 9 fases (F1-F7 + B1-B2). O #88 acrescenta 40 (F8-F16 + C1-C31).
const BASE_IDS = [
  'f1-forum', 'f2-podcast', 'f3-culto', 'f4-culto-completo', 'f5-show', 'f6-futsal', 'f7-webinar',
  'b1-gravacao', 'b2-reuniao'
];
const F8_F16 = [
  'f8-camara', 'f9-telejornal', 'f10-debate', 'f11-formatura', 'f12-leilao', 'f13-casamento',
  'f14-entrevista', 'f15-podcast-4', 'f16-congresso'
];
const C_IDS = BRIEFINGS.filter((b) => /^c\d+-/.test(b.id)).map((b) => b.id);
const byId = new Map(BRIEFINGS.map((b) => [b.id, b]));

test('auditoria 49 fases: registro único e contagens F1-F7 + F8-F16 + B1-B2 + C1-C31', () => {
  assert.equal(BRIEFINGS.length, 49, 'esperadas 49 fases registradas');
  assert.equal(byId.size, 49, 'ids repetidos em BRIEFINGS');
  assert.equal(C_IDS.length, 31, 'C1-C31 incompletas');
  assert.deepEqual(
    C_IDS.map((id) => Number(id.match(/^c(\d+)-/)[1])).sort((a, b) => a - b),
    Array.from({ length: 31 }, (_, i) => i + 1),
    'numeração C1-C31 com falha'
  );
  assert.equal(BRIEFINGS.filter((b) => /^f\d+-/.test(b.id)).length, 16, 'F1-F16 preservadas');
  assert.equal(BRIEFINGS.filter((b) => /^b\d+-/.test(b.id)).length, 2, 'B1-B2 preservadas');
  for (const id of [...BASE_IDS, ...F8_F16, ...C_IDS]) assert.ok(byId.has(id), `${id}: ausente de BRIEFINGS`);
  assert.equal(BRIEFINGS.filter((b) => !BASE_IDS.includes(b.id)).length, 40, '#88 deve acrescentar 40 fases (F8-F16 + C1-C31)');
  for (const b of BRIEFINGS) {
    assert.ok(b.title && b.client && b.summary && Array.isArray(b.rundown) && Array.isArray(b.notes), `${b.id}: dados incompletos`);
    assert.ok(b.requirements.length > 0, `${b.id}: sem requisitos`);
  }
});

test('auditoria 49 fases: todo texto visível tem pt/en/es não vazio e dataText resolve', () => {
  const texts = [];
  const add = (path, v) => texts.push([path, v]);
  for (const d of DIFFICULTIES) { add(`dif ${d.id}.name`, d.name); add(`dif ${d.id}.summary`, d.summary); }
  for (const u of UPCOMING) add(`${u.id}.title`, u.title);
  for (const b of BRIEFINGS) {
    add(`${b.id}.title`, b.title); add(`${b.id}.client`, b.client); add(`${b.id}.summary`, b.summary);
    b.rundown.forEach(([time, what, detail], i) => {
      add(`${b.id}.rundown[${i}].${time}.item`, what);
      add(`${b.id}.rundown[${i}].${time}.detail`, detail);
    });
    b.notes.forEach((n, i) => add(`${b.id}.notes[${i}]`, n));
    for (const r of b.requirements) {
      add(`${b.id}/${r.id}.label`, r.label);
      add(`${b.id}/${r.id}.hint`, r.hint);
      for (const lang of LANGS) {
        assert.equal(dataText(r.label.pt, lang, b), r.label[lang], `${b.id}/${r.id}/${lang}: dataText divergente`);
      }
      assert.equal(`${r.label}`, r.label.pt, `${b.id}/${r.id}: o motor recebe o pt`);
    }
  }
  for (const [path, v] of texts) {
    assert.ok(v && typeof v === 'object', `${path}: não é { pt, en, es }`);
    for (const lang of LANGS) {
      assert.equal(typeof v[lang], 'string', `${path}/${lang}: não é string`);
      assert.ok(v[lang].trim(), `${path}/${lang}: texto vazio`);
      assert.equal(tx(v, lang), v[lang], `${path}/${lang}: tx() divergente`);
    }
  }
});

test('auditoria 49 fases: referência jogável nas 3 dificuldades com equipamentos do catálogo real', () => {
  const mount = (state, tag) => {
    const devices = new Map(state.devices.map((d) => [d.uid, d]));
    const used = new Set();
    assert.ok(state.devices.length > 0 && state.cables.length > 0, `${tag}: bancada de referência vazia`);
    for (const d of state.devices) {
      assert.ok(CATALOG[d.type], `${tag}: equipamento ${d.type} fora do catálogo`);
      assert.ok(EQUIPMENT.some((e) => e.id === d.type), `${tag}: ${d.type} ausente de EQUIPMENT`);
    }
    for (const c of state.cables) {
      const from = devices.get(c.from.uid), to = devices.get(c.to.uid);
      assert.ok(from && to, `${tag}: ponta de cabo inexistente`);
      const pf = CATALOG[from.type].ports.find((p) => p.id === c.from.port);
      const pt = CATALOG[to.type].ports.find((p) => p.id === c.to.port);
      assert.ok(pf && pt, `${tag}: porta inexistente (${c.from.port} → ${c.to.port})`);
      assert.equal(pf.dir, 'out', `${tag}: origem não é saída`);
      assert.equal(pt.dir, 'in', `${tag}: destino não é entrada`);
      assert.equal(pf.type, pt.type, `${tag}: tipos de porta diferentes`);
      for (const ref of [c.from, c.to]) {
        const key = `${ref.uid}/${ref.port}`;
        assert.ok(!used.has(key), `${tag}: porta repetida ${key}`);
        used.add(key);
      }
    }
  };
  for (const b of BRIEFINGS) {
    assert.equal(typeof REFERENCES[b.id], 'function', `${b.id}: sem solução de referência`);
    const state = REFERENCES[b.id]();
    mount(state, b.id);
    const refCost = bill(CATALOG, state).total;
    for (const d of DIFFICULTIES) {
      const adjusted = applyDifficulty(b, d);
      const ev = evaluate(CATALOG, state, adjusted);
      assert.ok(ev.allOk, `${b.id}/${d.id}: ${ev.reqs.filter((r) => !r.ok).map((r) => r.id).join(', ')}`);
      assert.equal(findProblem(CATALOG, state, adjusted), null, `${b.id}/${d.id}: findProblem não nulo`);
      const s = stars(CATALOG, state, adjusted, { refCost, mistakes: 0 });
      assert.equal(s.stars, 3, `${b.id}/${d.id}: ${s.stars} estrelas`);
      assert.equal(s.withinBudget, true, `${b.id}/${d.id}: fora da verba`);
    }
  }
});

test('auditoria catálogo: 421 equipamentos únicos, sem duplicatas, papéis disponíveis e ponte C31 presente', () => {
  const ids = EQUIPMENT.map((e) => e.id);
  assert.equal(ids.length, 421, 'inventário conferido na árvore 2aaa121');
  assert.equal(new Set(ids).size, ids.length, 'EQUIPMENT com ids duplicados');
  assert.deepEqual(Object.keys(CATALOG).sort(), [...ids].sort(), 'CATALOG e EQUIPMENT divergentes');
  for (const e of EQUIPMENT) {
    assert.equal(CATALOG[e.id], e, `${e.id}: CATALOG não aponta para EQUIPMENT`);
    for (const lang of LANGS) assert.ok(typeof e.name[lang] === 'string' && e.name[lang].trim(), `${e.id}/${lang}: nome sem tradução`);
    for (const p of e.ports) assert.ok(p.id && p.dir && p.type && p.label, `${e.id}: porta mal formada`);
  }
  const roles = new Set(EQUIPMENT.flatMap((e) => e.roles || []));
  const missing = [];
  for (const b of BRIEFINGS) for (const r of b.requirements || []) {
    for (const key of ['role', 'via', 'skip', 'source', 'per']) {
      const role = r.check?.[key];
      if (typeof role === 'string' && !roles.has(role)) missing.push(`${b.id}/${r.id}: ${key}=${role}`);
    }
  }
  assert.deepEqual(missing, [], 'requisito sem equipamento disponível no catálogo');
  for (const id of ['cam-ptz-ndi', 'conv-ndi-hdmi', 'conv-ndi-hdmi-4', 'switch-rede-poe-8', 'switch-rede-12']) {
    assert.ok(CATALOG[id], `${id}: dependência da C31 ausente`);
  }
  assert.ok(PORTS.ctrl, 'porta ctrl da C31 ausente');
});

test('auditoria UPCOMING: nenhuma das 49 fases jogáveis é anunciada como futura', () => {
  assert.deepEqual(UPCOMING, [], 'a árvore fechada não anuncia fase futura');
  const playable = new Set(BRIEFINGS.map((b) => b.id));
  for (const u of UPCOMING) {
    assert.ok(!playable.has(u.id), `${u.id}: anunciada e jogável ao mesmo tempo`);
    for (const lang of LANGS) assert.ok(typeof u.title?.[lang] === 'string' && u.title[lang].trim(), `${u.id}/${lang}: título sem tradução`);
  }
});
