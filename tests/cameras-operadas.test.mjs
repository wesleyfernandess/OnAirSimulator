// Câmeras operadas (docs/contratos/cameras-operadas.md): posições móveis de cada fase, referências e
// alternativas válidas (cinegrafista x PTZ com controle) e o caso em que o cliente recusa PTZ (noPtz).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG } from '../src/data/equipment.js';
import { BRIEFINGS, DIFFICULTIES } from '../src/data/briefings.js';
import { REFERENCES } from '../src/data/solutions.js';
import { evaluate, bill, stars, findProblem, applyDifficulty } from '../src/engine/graph.js';

const phase = (id) => BRIEFINGS.find((b) => b.id === id);
const clone = (o) => JSON.parse(JSON.stringify(o));
const opReq = (b) => b.requirements.find((r) => r.check.type === 'operated');
const operated = (s, b) => evaluate(CATALOG, s, b).reqs.find((r) => r.check.type === 'operated');
const cost = (s) => bill(CATALOG, s).total;
const OPERATORS = new Set(['cinegrafista', 'operador-ptz']);

// Tira quem opera câmera: pessoas (cinegrafista, operador de PTZ) e o controle de PTZ com os cabos dele.
function withoutOperators(s) {
  const t = clone(s);
  const gone = new Set(t.devices.filter((d) => OPERATORS.has(d.type) || d.type === 'controlador-ptz').map((d) => d.uid));
  t.devices = t.devices.filter((d) => !gone.has(d.uid));
  t.cables = t.cables.filter((c) => !gone.has(c.from.uid) && !gone.has(c.to.uid));
  return t;
}
// Troca as PTZ por câmeras comuns, tira o controle e põe N cinegrafistas.
function withCameraOperators(s, n) {
  const t = withoutOperators(s);
  for (const d of t.devices) if (d.type === 'cam-ptz') d.type = 'cam-fixa';
  for (let i = 0; i < n; i++) t.devices.push({ uid: `cinegrafista#alt${i}`, type: 'cinegrafista', x: 0, y: 0 });
  return t;
}
const allOk = (s, b) => {
  const r = evaluate(CATALOG, s, b);
  for (const q of r.reqs) assert.ok(q.ok, `${b.id}: falhou ${q.label?.pt ?? q.label} (${q.detail})`);
};

test('câmeras: toda fase diz quantas posições móveis o roteiro pede', () => {
  const expected = { 'f1-forum': 1, 'f2-podcast': 0, 'f3-culto': 0, 'f4-culto-completo': 1, 'f5-show': 2, 'f6-futsal': 2, 'f7-webinar': 0 };
  for (const b of BRIEFINGS) {
    assert.equal(b.cameras?.moving ?? 0, expected[b.id] ?? 0, `${b.id}: cameras.moving`);
    const r = opReq(b);
    if (b.cameras.moving > 0) {
      assert.ok(r, `${b.id}: fase com câmera móvel precisa do requisito operated`);
      for (const k of ['pt', 'en', 'es']) assert.ok(r.label[k]?.trim() && r.hint[k]?.trim(), `${b.id}: label/dica de operated em ${k}`);
      // O roteiro diz em texto quais posições são móveis.
      assert.ok(JSON.stringify([b.rundown, b.notes]).match(/móve(l|is)|seguem a bola/), `${b.id}: roteiro sem as posições móveis`);
    } else assert.equal(r, undefined, `${b.id}: requisito operated sem posição móvel`);
  }
  // noPtz só onde o cliente recusa PTZ no texto.
  for (const b of BRIEFINGS) {
    const refuses = b.notes.some((n) => /não quer câmera PTZ/.test(n.pt));
    assert.equal(!!b.cameras.noPtz, refuses, `${b.id}: noPtz sem justificativa do cliente (ou o contrário)`);
  }
});

test('câmeras: em cada fase com posição móvel, sem cinegrafista e sem PTZ controlada não passa', () => {
  for (const b of BRIEFINGS.filter((x) => x.cameras.moving > 0)) {
    const ref = REFERENCES[b.id]();
    assert.equal(operated(ref, b).ok, true, `${b.id}: referência cumpre`);
    const t = withoutOperators(ref);
    const r = operated(t, b);
    assert.equal(r.ok, false, `${b.id}: sem ninguém operando`);
    assert.equal(r.detail, `0/${b.cameras.moving}`);
    assert.equal(findProblem(CATALOG, t, b)?.kind, 'missing', `${b.id}: a carta aponta o que falta`);
    // PTZ que ficou na bancada sem o controle também não conta.
    if (ref.devices.some((d) => d.type === 'cam-ptz')) assert.ok(t.devices.some((d) => d.type === 'cam-ptz'));
  }
});

test('F1: referência (2 comuns + 1 PTZ com controle) é a mais barata; cinegrafista e 3 PTZ também cumprem', () => {
  const b = phase('f1-forum'), ref = REFERENCES[b.id]();
  assert.deepEqual(ref.devices.filter((d) => d.type.startsWith('cam-')).map((d) => d.type).sort(), ['cam-fixa', 'cam-fixa', 'cam-ptz']);
  assert.ok(ref.devices.some((d) => d.type === 'controlador-ptz'));
  assert.ok(!ref.devices.some((d) => OPERATORS.has(d.type)), 'referência sem cinegrafista');

  // Alternativa 1: 3 câmeras comuns + 1 cinegrafista.
  const cine = withCameraOperators(ref, 1);
  allOk(cine, b);
  // Alternativa 2: 3 PTZ, todas no mesmo controle (saídas 2 e 3 livres).
  const ptz = clone(ref);
  const ctrl = ptz.devices.find((d) => d.type === 'controlador-ptz').uid;
  ptz.devices.filter((d) => d.type === 'cam-fixa').forEach((d, i) => {
    d.type = 'cam-ptz';
    ptz.cables.push({ id: `alt${i}`, from: { uid: ctrl, port: `out-rj45-ctrl-${i + 2}` }, to: { uid: d.uid, port: 'in-rj45-ctrl' }, type: 'rj45' });
  });
  allOk(ptz, b);
  assert.equal(operated(ptz, b).detail, '1/1');

  assert.ok(cost(ref) < cost(cine) && cost(ref) < cost(ptz), `referência ${cost(ref)} x cinegrafista ${cost(cine)} x 3 PTZ ${cost(ptz)}`);
  assert.equal(cost(cine) - cost(ref), 175, 'cinegrafista custa $ 175 a mais que a referência');
  // As duas alternativas cabem na verba (2 estrelas na Normal; na Fácil o cinegrafista também leva a 3ª).
  for (const s of [cine, ptz]) assert.ok(stars(CATALOG, s, b, { refCost: cost(ref) }).stars >= 2);
  const facil = applyDifficulty(b, DIFFICULTIES.find((d) => d.id === 'facil'));
  assert.equal(stars(CATALOG, cine, facil, { refCost: cost(ref) }).stars, 3);
});

test('F1: PTZ sem cabo do controle não conta e a carta aponta a câmera', () => {
  const b = phase('f1-forum'), s = clone(REFERENCES[b.id]());
  const ptz = s.devices.find((d) => d.type === 'cam-ptz').uid;
  s.cables = s.cables.filter((c) => !(c.to.uid === ptz && c.type === 'rj45'));
  assert.equal(operated(s, b).ok, false);
  const p = findProblem(CATALOG, s, b);
  assert.equal(p.kind, 'signal');
  assert.equal(p.uid, ptz);
});

test('noPtz: com o cliente recusando PTZ, a PTZ controlada não conta', () => {
  // F1 com noPtz (variação de teste): a referência deixa de cumprir; com cinegrafista volta a cumprir.
  const f1 = phase('f1-forum');
  const noPtz = { ...f1, cameras: { moving: 1, noPtz: true } };
  assert.equal(operated(REFERENCES[f1.id](), noPtz).ok, false);
  assert.equal(findProblem(CATALOG, REFERENCES[f1.id](), noPtz).role, 'camera-operator');
  assert.equal(operated(withCameraOperators(REFERENCES[f1.id](), 1), noPtz).ok, true);

  // F6 (a liga não quer PTZ): trocar os 2 cinegrafistas por 2 PTZ com controle não fecha.
  const f6 = phase('f6-futsal'), s = withoutOperators(REFERENCES[f6.id]());
  const cams = s.devices.filter((d) => d.type === 'cam-fixa').slice(0, 2);
  s.devices.push({ uid: 'ctrl#x', type: 'controlador-ptz', x: 0, y: 0 });
  cams.forEach((d, i) => {
    d.type = 'cam-ptz';
    s.cables.push({ id: `p${i}`, from: { uid: 'ctrl#x', port: i ? `out-rj45-ctrl-${i + 1}` : 'out-rj45-ctrl' }, to: { uid: d.uid, port: 'in-rj45-ctrl' }, type: 'rj45' });
  });
  const r = operated(s, f6);
  assert.equal(r.ok, false);
  assert.equal(r.detail, '0/2');
});

test('F4 e F5: cinegrafistas no lugar das PTZ também cumprem, mas custam mais que a referência', () => {
  for (const id of ['f4-culto-completo', 'f5-show']) {
    const b = phase(id), ref = REFERENCES[id]();
    const alt = withCameraOperators(ref, b.cameras.moving);
    allOk(alt, b);
    assert.ok(cost(alt) > cost(ref), `${id}: cinegrafista ${cost(alt)} x referência ${cost(ref)}`);
  }
});

test('câmeras: verbas rebalanceadas ≈ referência × 1,15 nas fases que mudaram', () => {
  for (const id of ['f1-forum', 'f4-culto-completo', 'f5-show']) {
    const b = phase(id), ratio = b.budget / cost(REFERENCES[id]());
    assert.ok(ratio >= 1.14 && ratio <= 1.16, `${id}: ${ratio.toFixed(3)}`);
  }
});
