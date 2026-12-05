// Campanha 7: fase dedicada C31 (PTZ NDI + PoE), com referência, alternativa,
// encadeamento, verba, 3 estrelas e assinatura própria.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CATALOG, EQUIPMENT } from '../src/data/equipment.js';
import { ROLES } from '../src/data/roles.js';
import { PORTS, carriesSignal } from '../src/data/ports.js';
import { CAMPAIGN7 } from '../src/data/campaign7.js';
import { ALL_PHASES, CHAPTERS } from '../src/data/briefings.js';
import { REFERENCES, ALTERNATIVES } from '../src/data/solutions.js';
import { REFERENCES_C7, ALTERNATIVES_C7 } from '../src/data/solutions-campaign7.js';
import { evaluate, bill, stars, findProblem, computeActive, reachedVia } from '../src/engine/graph.js';

const CHECK_TYPES = new Set(['reach', 'count', 'perRole', 'fed', 'via', 'shows', 'through', 'monitor', 'budget', 'allActive']);
const FIXED = new Set(EQUIPMENT.filter((e) => e.fixed).map((e) => e.id));
const SIGNATURE = (state) => [...new Set(state.devices.map((d) => d.type))].sort().join('|');
const PHASE = CAMPAIGN7[0];

const withoutDevice = (state, uid) => {
  state.devices = state.devices.filter((d) => d.uid !== uid);
  state.cables = state.cables.filter((c) => c.from.uid !== uid && c.to.uid !== uid);
  return state;
};

const cameraOf = (state) => state.devices.find((d) => d.type === 'cam-ptz-ndi');
const reqOf = (state, id) => evaluate(CATALOG, state, PHASE).reqs.find((r) => r.id === id);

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

test('campanha 7: uma fase, id e regras editoriais', () => {
  assert.equal(CAMPAIGN7.length, 1, 'o lote deve ter uma fase dedicada');
  assert.equal(PHASE.id, 'c31-estudio-ptz-remoto');
  assert.equal(PHASE.title, 'C31 · Estúdio remoto com PTZ, NDI e PoE');
  assert.equal(PHASE.chapter, 'Televisão');
  assert.ok(CHAPTERS.includes(PHASE.chapter), 'capítulo precisa ser existente');
  assert.equal(PHASE.minLevel, 52);
  assert.equal(PHASE.budget, 7000);
  assert.deepEqual(PHASE.requires, ['c30-final-esportiva']);
  assert.equal(PHASE.stars.efficiency, 1.05);
  assert.equal(PHASE.stars.mistakes, 0);
  assert.ok(PHASE.client && PHASE.summary, 'cliente e resumo obrigatórios');
  assert.ok(Array.isArray(PHASE.rundown) && PHASE.rundown.length >= 4, 'roteiro curto');
  assert.ok(Array.isArray(PHASE.notes) && PHASE.notes.length >= 3, 'notas insuficientes');
  for (const id of PHASE.venue || []) assert.ok(FIXED.has(id), `venue não é fixo (${id})`);

  const ids = new Set();
  assert.ok(Array.isArray(PHASE.requirements) && PHASE.requirements.length > 0);
  for (const r of PHASE.requirements) {
    assert.ok(r.id && !ids.has(r.id), `requisito repetido (${r.id})`);
    ids.add(r.id);
    assert.ok(r.label && r.hint, `${r.id}: label ou dica ausente`);
    assert.ok(CHECK_TYPES.has(r.check?.type), `${r.id}: check inválido (${r.check?.type})`);
    if (r.check.type === 'via') assert.ok(PORTS[r.check.cable], `${r.id}: cabo inválido`);
    for (const role of [r.check.role, r.check.per, r.check.via, r.check.source].filter(Boolean)) {
      assert.ok(ROLES[role], `${r.id}: role não documentado (${role})`);
      assert.ok(EQUIPMENT.some((e) => e.roles.includes(role)), `${r.id}: nenhum equipamento com o role ${role}`);
    }
  }
});

test('campanha 7: encadeamento depois de C30 e integração em ALL_PHASES', () => {
  const prev = ALL_PHASES.find((b) => b.id === 'c30-final-esportiva');
  assert.ok(prev, 'C30 precisa existir como pré-requisito');
  assert.ok(PHASE.minLevel > prev.minLevel, 'a fase nova precisa liberar depois da anterior');
  const index = ALL_PHASES.findIndex((b) => b.id === PHASE.id);
  assert.ok(index >= 0, 'C31 precisa entrar em ALL_PHASES');
  assert.equal(ALL_PHASES[index - 1].id, prev.id, 'C31 precisa vir logo depois de C30');
  assert.equal(typeof REFERENCES[PHASE.id], 'function', 'referência integrada em solutions.js');
  assert.equal(typeof ALTERNATIVES[PHASE.id], 'function', 'alternativa integrada em solutions.js');
});

test('campanha 7: referência e alternativa usam equipamentos e portas reais', () => {
  for (const [tag, fn] of [['ref', REFERENCES_C7[PHASE.id]], ['alt', ALTERNATIVES_C7[PHASE.id]]]) {
    const state = fn();
    assert.ok(state.devices.length > 0, `${tag}: bancada vazia`);
    assertMount(state, tag);
  }
});

test('campanha 7: referência e alternativa passam em todos os requisitos', () => {
  for (const [tag, fn] of [['ref', REFERENCES_C7[PHASE.id]], ['alt', ALTERNATIVES_C7[PHASE.id]]]) {
    const ev = evaluate(CATALOG, fn(), PHASE);
    for (const r of ev.reqs) assert.ok(r.ok, `${tag}: falhou ${r.label} (${r.detail})`);
    assert.equal(ev.allOk, true, `${tag}: allOk falso`);
  }
});

test('campanha 7: custo na verba, 3 estrelas e findProblem nulo', () => {
  const refState = REFERENCES_C7[PHASE.id]();
  const refCost = bill(CATALOG, refState).total;
  assert.ok(refCost <= PHASE.budget, `referência custa ${refCost}, acima da verba ${PHASE.budget}`);
  for (const [tag, state] of [['ref', refState], ['alt', ALTERNATIVES_C7[PHASE.id]()]]) {
    const cost = bill(CATALOG, state).total;
    assert.ok(cost <= PHASE.budget, `${tag}: custo ${cost} acima da verba`);
    assert.ok(cost <= refCost * PHASE.stars.efficiency, `${tag}: custo ${cost} acima de ref×efficiency`);
    const scored = stars(CATALOG, state, PHASE, { refCost, mistakes: 0 });
    assert.equal(scored.stars, 3, `${tag}: ${scored.stars} estrelas`);
    assert.equal(findProblem(CATALOG, state, PHASE), null, `${tag}: findProblem não é nulo`);
  }
});

test('campanha 7: assinaturas de equipamentos únicas contra todas as fases', () => {
  const existing = new Set();
  for (const b of ALL_PHASES) {
    if (b.id === PHASE.id) continue;
    if (REFERENCES[b.id]) existing.add(SIGNATURE(REFERENCES[b.id]()));
    if (ALTERNATIVES[b.id]) existing.add(SIGNATURE(ALTERNATIVES[b.id]()));
  }
  assert.ok(existing.size > 0, 'nenhuma fase existente para comparar');
  const refSig = SIGNATURE(REFERENCES_C7[PHASE.id]());
  const altSig = SIGNATURE(ALTERNATIVES_C7[PHASE.id]());
  assert.notEqual(refSig, altSig, 'alternativa repete os equipamentos da referência');
  assert.ok(!existing.has(refSig), 'referência repete assinatura de fase existente');
  assert.ok(!existing.has(altSig), 'alternativa repete assinatura de fase existente');
});

test('campanha 7: PoE na referência, AC direto na alternativa', () => {
  const ref = REFERENCES_C7[PHASE.id]();
  const refCam = cameraOf(ref);
  assert.ok(refCam, 'a referência precisa da câmera PTZ NDI');
  const poe = ref.cables.filter((c) => c.to.uid === refCam.uid && c.type === 'poe');
  assert.equal(poe.length, 1, 'a câmera da referência é alimentada por um cabo PoE');
  assert.equal(ref.cables.some((c) => c.to.uid === refCam.uid && c.type === 'ac'), false);
  assert.equal(carriesSignal('poe'), false, 'PoE alimenta, não carrega programa');

  const alt = ALTERNATIVES_C7[PHASE.id]();
  const altCam = cameraOf(alt);
  assert.ok(altCam, 'a alternativa precisa da câmera PTZ NDI');
  const ac = alt.cables.find((c) => c.to.uid === altCam.uid && c.type === 'ac');
  assert.ok(ac, 'a alternativa alimenta a câmera direto por AC');
  assert.equal(alt.cables.some((c) => c.to.uid === altCam.uid && c.type === 'poe'), false);

  const semPoe = REFERENCES_C7[PHASE.id]();
  const cam = cameraOf(semPoe);
  semPoe.cables = semPoe.cables.filter((c) => !(c.to.uid === cam.uid && c.type === 'poe'));
  assert.equal(computeActive(CATALOG, semPoe).get(cam.uid), false, 'sem PoE a câmera da referência desliga');
  assert.equal(reqOf(semPoe, 'ptz').ok, false);

  const semAc = ALTERNATIVES_C7[PHASE.id]();
  const camAlt = cameraOf(semAc);
  semAc.cables = semAc.cables.filter((c) => !(c.to.uid === camAlt.uid && c.type === 'ac'));
  assert.equal(computeActive(CATALOG, semAc).get(camAlt.uid), false, 'sem AC a câmera da alternativa desliga');
  assert.equal(reqOf(semAc, 'ptz').ok, false);
});

test('campanha 7: NDI leva o programa; ctrl e tally não', () => {
  const ref = REFERENCES_C7[PHASE.id]();
  const cam = cameraOf(ref);
  assert.ok(ref.cables.some((c) => c.from.uid === cam.uid && c.type === 'ndi'), 'a PTZ entrega vídeo por NDI');
  assert.equal(carriesSignal('ndi'), true);
  assert.ok(reachedVia(CATALOG, ref, 'camera-ptz', 'ndi').has(cam.uid), 'a câmera chega na internet por NDI');
  assert.equal(reachedVia(CATALOG, ref, 'camera-ptz', 'ctrl').size, 0, 'controle PTZ não é caminho de programa');
  assert.equal(reachedVia(CATALOG, ref, 'camera-ptz', 'tally').size, 0, 'tally não é caminho de programa');
  assert.equal(carriesSignal('ctrl'), false);
  assert.equal(carriesSignal('tally'), false);
  assert.ok(ref.cables.some((c) => c.to.uid === cam.uid && c.type === 'ctrl'), 'o controle PTZ está ligado na câmera');

  const semNdi = REFERENCES_C7[PHASE.id]();
  const camSem = cameraOf(semNdi);
  semNdi.cables = semNdi.cables.filter((c) => !(c.from.uid === camSem.uid && c.type === 'ndi'));
  assert.equal(computeActive(CATALOG, semNdi).get(camSem.uid), true, 'a câmera continua ligada no PoE e no ctrl');
  assert.equal(reqOf(semNdi, 'ptz').ok, false, 'sem NDI a imagem da PTZ não chega na internet');
  assert.equal(reqOf(semNdi, 'ndi').ok, false, 'o ctrl não substitui o cabo NDI');
});

test('campanha 7: decoder, monitor, backup e operadores são verificados', () => {
  const ref = REFERENCES_C7[PHASE.id]();
  const dec = ref.devices.find((d) => d.type === 'conv-ndi-hdmi');
  const mon = ref.devices.find((d) => d.type === 'monitor-sdi');
  const backup = ref.devices.find((d) => d.type === 'modem-4g');
  const ptzOp = ref.devices.find((d) => d.type === 'operador-ptz');
  const tally = ref.devices.find((d) => d.type === 'tally-controller');
  const op = ref.devices.find((d) => d.type === 'operador');
  for (const d of [dec, mon, backup, ptzOp, tally, op]) assert.ok(d, `a referência precisa de ${d}`);

  assert.equal(reqOf(withoutDevice(REFERENCES_C7[PHASE.id](), dec.uid), 'decoder').ok, false);
  assert.equal(reqOf(withoutDevice(REFERENCES_C7[PHASE.id](), dec.uid), 'ndi').ok, false, 'sem decoder o NDI não vira programa');
  assert.equal(reqOf(withoutDevice(REFERENCES_C7[PHASE.id](), mon.uid), 'mv').ok, false);
  assert.equal(reqOf(withoutDevice(REFERENCES_C7[PHASE.id](), backup.uid), 'backup').ok, false);
  assert.equal(reqOf(withoutDevice(REFERENCES_C7[PHASE.id](), ptzOp.uid), 'ptz-op').ok, false);
  assert.equal(reqOf(withoutDevice(REFERENCES_C7[PHASE.id](), tally.uid), 'tally').ok, false);
  assert.equal(reqOf(withoutDevice(REFERENCES_C7[PHASE.id](), op.uid), 'op').ok, false);
});

test('campanha 7: módulos e teste são arquivos próprios', () => {
  for (const rel of ['../src/data/campaign7.js', '../src/data/solutions-campaign7.js', '../tests/campaign7.test.mjs']) {
    const file = fileURLToPath(new URL(rel, import.meta.url));
    assert.doesNotThrow(() => readFileSync(file), `${rel}: arquivo ausente`);
  }
});
