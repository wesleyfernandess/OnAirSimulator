import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SLIDES, SLIDE_KEYS, DRAW_TYPES, slideKeyFor, slidesForType } from '../src/data/slides.js';
import { SLIDE_I18N, slideText, T, currentLang } from '../src/data/slides-i18n.js';
import { STRINGS } from '../src/i18n/strings.js';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');

test('slides: 12 temas, video reservado, quadros e desenhos válidos', () => {
  assert.equal(SLIDE_KEYS.length, 12);
  for (const key of SLIDE_KEYS) {
    const s = SLIDES[key];
    assert.equal(s.id, key);
    assert.equal(s.video, null);
    assert.ok(s.frames.length >= 3 && s.frames.length <= 5, `${key}: frames`);
    for (const f of s.frames) {
      assert.ok(f.title && f.text && f.draw, `${key}: frame incompleto`);
      assert.ok(DRAW_TYPES.includes(f.draw), `${key}: draw ${f.draw}`);
    }
  }
  assert.equal(slidesForType, slideKeyFor);
});

test('slides: mapeamento funciona com os ids da main', () => {
  const cases = [
    ['cam-fixa', 'camera'], ['cam-mirrorless', 'camera'],
    ['tripe', 'tripod'], ['pedestal', 'tripod'], ['monope', 'tripod'],
    ['monitor', 'monitor'], ['tv-retorno', null],
    ['switcher', 'switcher'], ['switcher-sdi', 'switcher'], ['switcher-encoder', 'encoder'],
    ['conv-hdmi-sdi', 'converter'], ['conv-sdi-hdmi', 'converter'],
    ['cap-usb', 'capture-usb'], ['cap-sdi', 'capture-pcie'], ['cap-hdmi', 'capture-pcie'],
    ['interface', 'audio-interface'],
    ['mic-fio', 'microphone'], ['mic-sf', 'microphone'],
    ['pc-encoder', 'encoder'], ['switch-rede', 'network-switch'],
    ['regua', null], ['local-tomada', null], ['', null]
  ];
  for (const [id, expected] of cases) assert.equal(slideKeyFor(id), expected, `slideKeyFor(${id})`);
  // Catálogo como objeto: roles e cat decidem quando o id não é conhecido.
  assert.equal(slideKeyFor('cam-fixa', { 'cam-fixa': { roles: ['camera'], cat: 'Vídeo' } }), 'camera');
  assert.equal(slideKeyFor('outro', { outro: { roles: ['audio-mixer'], cat: 'Áudio' } }), 'audio-mixer');
  assert.equal(slideKeyFor('mesa-som', { 'mesa-som': { roles: ['audio-mixer'], cat: 'Áudio' } }), 'audio-mixer');
});

test('slides-i18n: toda string visível dos dados tem pt/en/es', () => {
  const strings = new Set();
  for (const key of SLIDE_KEYS) {
    strings.add(SLIDES[key].name);
    for (const f of SLIDES[key].frames) { strings.add(f.title); strings.add(f.text); }
  }
  for (const s of strings) {
    const e = SLIDE_I18N[s];
    assert.ok(e, `sem tradução: ${s}`);
    assert.ok(e.en?.trim() && e.es?.trim(), `tradução vazia: ${s}`);
  }
  assert.ok(strings.size >= 70, `poucas strings de dados (${strings.size})`);
  for (const key of Object.keys(STRINGS)) {
    if (key.startsWith('slides.')) assert.ok(STRINGS[key].pt && STRINGS[key].en && STRINGS[key].es, `chave oficial incompleta: ${key}`);
  }
  // Interpolação e fallback.
  assert.equal(slideText('Quadro {n} de {total}', 'pt', { n: 2, total: 4 }), 'Quadro 2 de 4');
  assert.equal(slideText('Quadro {n} de {total}', 'en', { n: 2, total: 4 }), 'Frame 2 of 4');
  assert.equal(slideText('Câmera', 'es'), 'Cámara');
  assert.equal(slideText('Câmera', 'xx'), 'Camera');
  assert.equal(T('prev', 'es'), '← Anterior');
  assert.equal(currentLang('pt'), 'pt');
});

test('slides-ui: sem texto pt literal e chaves data-t conhecidas', async () => {
  const src = read('../src/ui/slides.js');
  assert.ok(!/[À-ÖØ-öø-ÿ]/.test(src), 'texto acentuado em src/ui/slides.js');
  for (const m of src.matchAll(/data-t="([\w.]+)"/g)) assert.ok(STRINGS['slides.' + m[1]], `data-t sem chave oficial: ${m[1]}`);
  const ui = await import('../src/ui/slides.js');
  assert.equal(typeof ui.openSlides, 'function');
  assert.equal(typeof ui.closeSlides, 'function');
  assert.ok((globalThis.onairFormationModules || []).some((m) => m.id === 'slides'), 'módulo slides não registrado');
  const mod = (globalThis.onairFormationModules || []).find((m) => m.id === 'slides');
  assert.ok(typeof mod.open === 'function' && typeof mod.available === 'function');
  assert.equal(typeof mod.label(), 'string');
  assert.equal(typeof mod.desc(), 'string');
});
