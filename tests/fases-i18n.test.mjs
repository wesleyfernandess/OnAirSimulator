// Fases e dificuldades nas três línguas (docs/contratos/i18n.md, Etapa 2).
// Todo texto visível de briefings.js é { pt, en, es } não vazio; o motor continua recebendo o pt.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BRIEFINGS, UPCOMING, DIFFICULTIES } from '../src/data/briefings.js';
import { CATALOG } from '../src/data/equipment.js';
import { findProblem } from '../src/engine/graph.js';
import { tx, fromBase } from '../src/i18n/i18n.js';

const LANGS3 = ['pt', 'en', 'es'];

// [caminho, valor] de cada texto visível.
function visibleTexts() {
  const out = [];
  for (const d of DIFFICULTIES) out.push([`dif ${d.id}.name`, d.name], [`dif ${d.id}.summary`, d.summary]);
  for (const u of UPCOMING) out.push([`${u.id}.title`, u.title]);
  for (const b of BRIEFINGS) {
    out.push([`${b.id}.title`, b.title], [`${b.id}.client`, b.client], [`${b.id}.summary`, b.summary]);
    b.rundown.forEach(([time, what, detail], i) => out.push([`${b.id}.rundown[${i}].${time}.item`, what], [`${b.id}.rundown[${i}].${time}.detail`, detail]));
    b.notes.forEach((n, i) => out.push([`${b.id}.notes[${i}]`, n]));
    for (const r of b.requirements) out.push([`${b.id}/${r.id}.label`, r.label], [`${b.id}/${r.id}.hint`, r.hint]);
  }
  return out;
}

test('fases i18n: todo texto visível das fases e dificuldades tem pt, en e es não vazios', () => {
  const bad = [];
  for (const [path, v] of visibleTexts()) {
    if (!v || typeof v !== 'object') { bad.push(`${path}: não é { pt, en, es }`); continue; }
    for (const c of LANGS3) if (typeof v[c] !== 'string' || !v[c].trim()) bad.push(`${path}: falta ${c}`);
  }
  assert.deepEqual(bad, []);
});

test('fases i18n: textos longos traduzidos de verdade (en diferente do pt) e sem "régie" nem valor em $', () => {
  const bad = [];
  for (const [path, v] of visibleTexts()) {
    if (v.pt.length > 40 && v.en === v.pt) bad.push(`${path}: en igual ao pt`);
    for (const c of LANGS3) {
      if (/r[ée]gie/i.test(v[c])) bad.push(`${path} (${c}): use "house mix"`);
      if (/(R\$|\$\s?\d)/.test(v[c])) bad.push(`${path} (${c}): valor fixo de verba no texto`);
    }
  }
  assert.deepEqual(bad, []);
});

test('fases i18n: "house mix" aparece igual nas três línguas', () => {
  for (const [path, v] of visibleTexts()) {
    if (!v.pt.includes('house mix')) continue;
    for (const c of ['en', 'es']) assert.ok(v[c].includes('house mix'), `${path} (${c}): mantenha "house mix"`);
  }
});

test('fases i18n: tx() resolve cada idioma e o motor recebe o rótulo em pt', () => {
  const f1 = BRIEFINGS.find((b) => b.id === 'f1-forum');
  const cams = f1.requirements.find((r) => r.id === 'cams');
  assert.equal(tx(cams.label, 'pt'), '3 câmeras chegando no ar');
  assert.equal(tx(cams.label, 'en'), '3 cameras on air');
  assert.equal(tx(cams.label, 'es'), '3 cámaras llegando al aire');
  assert.equal(tx(f1.title, 'en'), 'Phase 1 · Forum with a talk');
  // `${label}` (como o motor usa) vira o pt; as chaves visíveis continuam só pt, en, es.
  for (const b of BRIEFINGS) for (const r of b.requirements) {
    assert.equal(`${r.label}`, r.label.pt, `${b.id}/${r.id}: rótulo no motor deve ser o pt`);
    assert.deepEqual(Object.keys(r.label).sort(), ['en', 'es', 'pt']);
  }
});

test('fases i18n: aviso do motor começa pelo rótulo pt e o molde eng.* preserva o rótulo para a UI trocar', () => {
  // Bancada vazia: findProblem aponta o primeiro requisito que falta, com "<rótulo pt>: ...".
  for (const b of BRIEFINGS) {
    const p = findProblem(CATALOG, { devices: [], cables: [] }, b);
    if (!p || p.kind === 'budget') continue;
    const r = b.requirements.find((q) => p.msg.startsWith(`${q.label.pt}:`));
    assert.ok(r, `${b.id}: aviso sem rótulo pt conhecido: ${p.msg}`);
    assert.ok(!p.msg.includes('[object Object]'), `${b.id}: rótulo virou [object Object]`);
    for (const c of ['en', 'es']) {
      const out = fromBase(p.msg, 'eng.', c);
      assert.ok(out.startsWith(`${r.label.pt}:`), `${b.id} (${c}): molde eng.* perdeu o rótulo: ${out}`);
      // A UI troca o rótulo pt pelo traduzido (tx). Fica sem pt no começo da frase.
      const shown = `${tx(r.label, c)}${out.slice(r.label.pt.length)}`;
      assert.ok(shown.startsWith(`${r.label[c]}:`), `${b.id} (${c}): ${shown}`);
    }
  }
});
