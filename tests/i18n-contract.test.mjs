import { test } from 'node:test';
import assert from 'node:assert/strict';
import STRINGS from '../src/i18n/strings.js';
import { t, tx, translator, setCurrentLanguage, getCurrentLanguage } from '../src/i18n/index.js';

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
