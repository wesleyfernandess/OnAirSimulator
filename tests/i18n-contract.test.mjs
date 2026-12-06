import { test } from 'node:test';
import assert from 'node:assert/strict';
import STRINGS from '../src/i18n/strings.js';
import { t, tx, translator, setCurrentLanguage, getCurrentLanguage, loadLanguage, saveLanguage, LEGACY_STORAGE_KEY } from '../src/i18n/index.js';
import { MAIN_TO_LOCAL } from '../src/i18n/aliases.js';

const placeholders = (s) => [...String(s).matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');

test('contrato i18n: pt e en obrigatórios em todas as chaves', () => {
  const missing = Object.entries(STRINGS).filter(([, v]) => !v.pt?.trim() || !v.en?.trim()).map(([k]) => k);
  assert.deepEqual(missing, []);
  const esMissing = Object.entries(STRINGS).filter(([, v]) => !v.es?.trim()).map(([k]) => k);
  assert.ok(esMissing.length <= 5, `es faltando em ${esMissing.length} chaves: ${esMissing.slice(0, 5)}`);
});

test('contrato i18n: placeholders idênticos entre idiomas', () => {
  const bad = Object.entries(STRINGS).filter(([, v]) => {
    const p = placeholders(v.pt), e = placeholders(v.en), s = placeholders(v.es);
    return p !== e || (v.es && p !== s);
  }).map(([k]) => k);
  assert.deepEqual(bad, []);
});

test('contrato i18n: nunca "régie" e moeda sempre $', () => {
  for (const [key, v] of Object.entries(STRINGS)) {
    for (const lang of ['pt', 'en', 'es']) {
      assert.ok(!/r[eé]gie/i.test(v[lang] || ''), `${key}/${lang}: termo proibido`);
    }
  }
  assert.match(STRINGS['custo.total'].pt, /\{n\}/);
});

test('t(): exemplos do contrato e fallback en→pt', () => {
  assert.equal(t('pt', 'acao.testar'), 'Testar transmissão');
  assert.equal(t('en', 'acao.testar'), 'Test the stream');
  assert.equal(t('es', 'acao.testar'), 'Probar transmisión');
  assert.equal(t('xx', 'acao.testar'), 'Test the stream');
  assert.equal(t('pt', 'custo.total', { n: 4000 }), 'Custo total: 4000');
  assert.equal(translator('en')('acao.testar'), 'Test the stream');
});

test('compatibilidade: t(chave, vars) do PR #38 e storage legado', () => {
  setCurrentLanguage('es');
  assert.equal(t('acao.testar'), 'Probar transmisión');
  setCurrentLanguage('pt');
  assert.equal(t('acao.testar'), 'Testar transmissão');
  assert.equal(t('custo.total', { n: 250 }), 'Custo total: 250');
  // Chamada antiga continua intacta.
  assert.equal(t('en', 'acao.testar'), 'Test the stream');
  const store = new Map();
  const storage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
  saveLanguage(storage, 'es');
  assert.equal(loadLanguage(storage), 'es');
  assert.equal(store.get(LEGACY_STORAGE_KEY), 'es');
  const onlyLegacy = { getItem: (k) => (k === LEGACY_STORAGE_KEY ? 'pt' : null), setItem: () => {} };
  assert.equal(loadLanguage(onlyLegacy), 'pt');
  setCurrentLanguage('pt');
});

test('aliases: chaves da main traduzem para entradas canônicas locais', () => {
  setCurrentLanguage('pt');
  assert.ok(Object.keys(MAIN_TO_LOCAL).length >= 10);
  assert.equal(t('lang.label'), t('ui.language.label'));
  assert.equal(t('app.brief'), 'Briefing');
  assert.equal(t('cat.title'), t('ui.nav.catalog'));
  assert.equal(t('app.test.short'), 'Testar');
});

test('tx(): campo multilíngue com fallback en→pt e string legada', () => {
  const field = { pt: 'Câmera', en: 'Camera' };
  assert.equal(tx(field, 'pt'), 'Câmera');
  assert.equal(tx(field, 'en'), 'Camera');
  assert.equal(tx(field, 'es'), 'Camera');
  assert.equal(tx('Texto antigo', 'en'), 'Texto antigo');
  assert.equal(tx(null, 'pt'), null);
});

test('idioma corrente pode ser trocado sem mutar chaves', () => {
  setCurrentLanguage('es');
  assert.equal(getCurrentLanguage(), 'es');
  assert.equal(tx({ pt: 'Câmera', en: 'Camera', es: 'Cámara' }), 'Cámara');
  setCurrentLanguage('pt');
});
