// Testes adversariais controlados de src/data/input-validation.js (node --test, sem dependências).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  LANG_CODES, LIMITS, ALLOWED_SCHEMES, DEFAULT_ALLOWED_KEYS, ERRORS,
  errorMessage, byteLength, sanitizeString, escapeString, validateUrl, escapeUrl,
  validateImportedJson, isValidSessionId, validatePostMessage,
  PROTOCOL, PROTOCOL_VERSION, MESSAGE_TYPES, MESSAGE_KEYS
} from '../src/data/input-validation.js';

const LOCAL_ORIGIN = 'https://onairsimulator.com';
const localMsg = (over = {}) => ({
  protocol: PROTOCOL, version: PROTOCOL_VERSION, session: 'sess-ABC_123',
  channel: 'local', type: 'session.state', payload: { state: { devices: [] } }, ...over
});
const localOpts = (over = {}) => ({ origin: LOCAL_ORIGIN, expectedOrigin: LOCAL_ORIGIN, ...over });
const netOpts = (over = {}) => ({
  origin: 'https://parceiro.example', expectedOrigin: LOCAL_ORIGIN,
  allowedOrigins: ['https://parceiro.example'], allowNetwork: true, ...over
});
const netMsg = (over = {}) => localMsg({ channel: 'network', ...over });

/* ---------- contrato e mensagens ---------- */

test('módulo puro: constantes congeladas, idiomas e limites presentes', () => {
  assert.ok(Object.isFrozen(LANG_CODES) && Object.isFrozen(ALLOWED_SCHEMES) && Object.isFrozen(DEFAULT_ALLOWED_KEYS));
  assert.deepEqual([...LANG_CODES], ['pt', 'en', 'es']);
  assert.ok(LIMITS.maxJsonBytes > LIMITS.maxMessageBytes && LIMITS.maxDepth > 1);
  assert.ok(PROTOCOL === 'onair' && PROTOCOL_VERSION === 1);
  assert.ok(MESSAGE_TYPES.length >= 4 && MESSAGE_KEYS.includes('payload'));
});

test('toda mensagem de erro existe em pt/en/es e o fallback é pt', () => {
  for (const [code, texts] of Object.entries(ERRORS)) {
    for (const lang of LANG_CODES) assert.equal(errorMessage(code, lang), texts[lang], `${code}/${lang}`);
  }
  assert.equal(errorMessage('NAO_EXISTE', 'pt'), ERRORS.TYPE_INVALID.pt);
  assert.equal(errorMessage('TOO_LARGE', 'xx'), ERRORS.TOO_LARGE.pt);
  assert.deepEqual(Object.keys(validateImportedJson({ evil: 1 }).messages), ['pt', 'en', 'es']);
});

test('byteLength conta UTF-8 sem Buffer/DOM', () => {
  assert.equal(byteLength('abc'), 3);
  assert.equal(byteLength('São'), 4);
  assert.equal(byteLength('🙂'), 4);
});

/* ---------- strings e escape contextual ---------- */

test('sanitizeString aceita texto normal e remove controles e bidirecionais', () => {
  assert.deepEqual(sanitizeString('Cabo SDI'), { ok: true, value: 'Cabo SDI' });
  const r = sanitizeString('a\u0000b\u0008c\u202Ed\u2066e');
  assert.equal(r.ok, true);
  assert.equal(r.value, 'abcde');
});

test('sanitizeString pode preservar quebras quando autorizado', () => {
  assert.equal(sanitizeString('a\nb\tc').value, 'abc');
  assert.equal(sanitizeString('a\nb\tc', { allowNewlines: true }).value, 'a\nb\tc');
});

test('sanitizeString rejeita não-string e texto acima do limite', () => {
  assert.equal(sanitizeString(42).code, 'TYPE_INVALID');
  assert.equal(sanitizeString('a'.repeat(41), { maxLength: 40 }).code, 'TOO_LONG');
});

test('escape em texto neutraliza <script>', () => {
  assert.equal(escapeString('<script>alert(1)</script>', 'text'), '&lt;script&gt;alert(1)&lt;/script&gt;');
});

test('escape HTML/atributo cobre & < > " e apóstrofo', () => {
  assert.equal(escapeString('a"b\'c&d<e>', 'html'), 'a&quot;b&#39;c&amp;d&lt;e&gt;');
  assert.equal(escapeString('x" onmouseover="alert(1)', 'attribute'), 'x&quot; onmouseover=&quot;alert(1)');
});

test('escape JS quebra </script>, &, <, > e U+2028/U+2029', () => {
  const out = escapeString('</script><img src=x>\u2028\u2029&', 'js');
  assert.ok(!out.includes('</script>'));
  assert.ok(out.includes('\\u003c') && out.includes('\\u003e') && out.includes('\\u0026'));
  assert.ok(out.includes('\\u2028') && out.includes('\\u2029'));
});

test('escape fail-closed: contexto desconhecido e valor nulo', () => {
  assert.equal(escapeString('<b>x</b>', 'bogus'), '');
  assert.equal(escapeString(null, 'html'), '');
});

/* ---------- URLs ---------- */

test('URLs https e relativas são aceitas', () => {
  assert.equal(validateUrl('https://onairsimulator.com/fases?x=1&y=2').ok, true);
  assert.equal(validateUrl('/simulador-corte/index.html').ok, true);
  assert.equal(validateUrl('docs/contratos/i18n.md').ok, true);
});

test('javascript: é rejeitado em caixa, controle, %XX e entidade', () => {
  for (const bad of [
    'javascript:alert(1)', 'JaVaScRiPt:alert(1)', 'javascript%3Aalert(1)',
    '&#106;avascript:alert(1)', 'java\u200Bscript:alert(1)', 'javascript&colon;alert(1)',
    'ｊａｖａｓｃｒｉｐｔ：alert(1)'
  ]) {
    const r = validateUrl(bad);
    assert.equal(r.ok, false, bad);
    assert.equal(r.code, 'SCHEME_NOT_ALLOWED', bad);
  }
});

test('data:, vbscript:, file: e blob: são rejeitados', () => {
  for (const bad of ['data:text/html,<script>alert(1)</script>', 'vbscript:msgbox(1)', 'file:///etc/passwd', 'blob:https://x/y']) {
    assert.equal(validateUrl(bad).code, 'SCHEME_NOT_ALLOWED', bad);
  }
});

test('URLs malformadas, protocol-relativas e com credenciais são rejeitadas', () => {
  assert.equal(validateUrl('//evil.example/x').code, 'INVALID_URL');
  assert.equal(validateUrl('https://user@evil.example/').code, 'INVALID_URL');
  assert.equal(validateUrl('https:evil.example').code, 'INVALID_URL');
  assert.equal(validateUrl('/ok\\evil').code, 'INVALID_URL');
  assert.equal(validateUrl('https://x/\u0000').code, 'INVALID_URL');
  assert.equal(validateUrl('').code, 'TYPE_INVALID');
  assert.equal(validateUrl(null).code, 'TYPE_INVALID');
});

test('limites e whitelist de esquemas de URL', () => {
  assert.equal(validateUrl('https://x/' + 'a'.repeat(3000)).code, 'TOO_LONG');
  assert.equal(validateUrl('/relativa', { allowRelative: false }).code, 'INVALID_URL');
  assert.equal(validateUrl('mailto:contato@example.com', { allowedSchemes: ['mailto:'] }).ok, true);
  assert.equal(validateUrl('https://x/', { allowedSchemes: ['mailto:'] }).code, 'SCHEME_NOT_ALLOWED');
});

test('escapeUrl fail-closed e escapa & para atributo', () => {
  assert.equal(escapeUrl('https://x/?a=1&b=2'), 'https://x/?a=1&amp;b=2');
  assert.equal(escapeUrl('javascript:alert(1)'), '');
});

/* ---------- JSON importado ---------- */

test('JSON válido (texto e objeto) é copiado com chaves permitidas', () => {
  const obj = { version: 1, state: { devices: [{ uid: 'a', type: 'camera', x: 10, y: 20 }], cables: [] }, phases: { 'f1-forum': { seen: true } } };
  const fromText = validateImportedJson(JSON.stringify(obj));
  assert.equal(fromText.ok, true, fromText.message);
  assert.deepEqual(fromText.value, obj);
  const fromObj = validateImportedJson(obj);
  assert.equal(fromObj.ok, true);
  assert.notEqual(fromObj.value.state, obj.state);
});

test('JSON malformado, vazio e com bytes excessivos', () => {
  assert.equal(validateImportedJson('{"x":').code, 'MALFORMED_JSON');
  assert.equal(validateImportedJson('').code, 'MALFORMED_JSON');
  assert.equal(validateImportedJson('{"data":"' + 'a'.repeat(300000) + '"}').code, 'TOO_LARGE');
  assert.equal(validateImportedJson({ data: 'x'.repeat(5000) }).code, 'TOO_LONG');
});

test('prototype pollution: __proto__, constructor e prototype são bloqueados em qualquer nível', () => {
  for (const key of ['__proto__', '__PROTO__', 'constructor', 'prototype', 'Prototype']) {
    const bad = JSON.parse(`{"${key}":{"polluted":true}}`);
    assert.equal(validateImportedJson(bad).code, 'DANGEROUS_KEY', key);
    assert.equal(validateImportedJson({ state: bad }).code, 'DANGEROUS_KEY', key);
  }
  assert.equal({}.polluted, undefined);
  const withWhitelist = validateImportedJson(JSON.parse('{"__proto__":{"a":1}}'), { allowedKeys: ['__proto__'] });
  assert.equal(withWhitelist.code, 'DANGEROUS_KEY');
});

test('chaves de controle e chaves fora da whitelist são rejeitadas', () => {
  assert.equal(validateImportedJson(JSON.parse('{"st\\u0000ate":1}')).code, 'KEY_NOT_ALLOWED');
  assert.equal(validateImportedJson({ evil: 1 }).code, 'KEY_NOT_ALLOWED');
  assert.equal(validateImportedJson({ data: 1 }, { allowedKeys: ['state'] }).code, 'KEY_NOT_ALLOWED');
});

test('limites de profundidade, chaves, itens e nós', () => {
  let deep = { state: 1 };
  for (let i = 0; i < 14; i++) deep = { state: deep };
  assert.equal(validateImportedJson(deep).code, 'DEPTH_EXCEEDED');
  const many = {};
  for (let i = 0; i < 301; i++) many['k' + i] = 1;
  assert.equal(validateImportedJson(many, { allowedKeys: ['*'] }).code, 'TOO_MANY_KEYS');
  assert.equal(validateImportedJson({ cables: new Array(1001).fill(0) }).code, 'TOO_MANY_ITEMS');
  assert.equal(validateImportedJson({ state: 1 }, { maxNodes: 1 }).code, 'TOO_MANY_ITEMS');
});

test('valores não-JSON e getters/toJSON são rejeitados', () => {
  assert.equal(validateImportedJson({ xp: Infinity }).code, 'VALUE_INVALID');
  assert.equal(validateImportedJson({ xp: undefined }).code, 'TYPE_INVALID');
  const getter = {};
  Object.defineProperty(getter, 'state', { enumerable: true, get() { return {}; } });
  assert.equal(validateImportedJson(getter).code, 'VALUE_INVALID');
  assert.equal(validateImportedJson({ toJSON() { return {}; } }).code, 'TYPE_INVALID');
});

test('arrays, objeto sem protótipo e stringContext funcionam', () => {
  assert.deepEqual(validateImportedJson([1, 'a', null, true]).value, [1, 'a', null, true]);
  const bare = Object.assign(Object.create(null), { version: 1 });
  assert.equal(validateImportedJson(bare).ok, true);
  const escaped = validateImportedJson({ data: '<script>x</script>' }, { allowedKeys: ['data'], stringContext: 'html' });
  assert.equal(escaped.value.data, '&lt;script&gt;x&lt;/script&gt;');
});

/* ---------- postMessage ---------- */

test('mensagem local e de rede válidas passam', () => {
  const a = validatePostMessage(localMsg(), localOpts());
  assert.equal(a.ok, true, a.message);
  assert.equal(a.value.session, 'sess-ABC_123');
  const b = validatePostMessage(netMsg({ channel: 'network' }), netOpts());
  assert.equal(b.ok, true, b.message);
});

test('forma de sessão, protocolo, versão e tipo são validados', () => {
  assert.equal(isValidSessionId('sess-ABC_123'), true);
  assert.equal(isValidSessionId('sess com espaço'), false);
  assert.equal(isValidSessionId(''), false);
  assert.equal(validatePostMessage(localMsg({ session: ' Ruim!' }), localOpts()).code, 'SESSION_INVALID');
  assert.equal(validatePostMessage(localMsg(), localOpts({ session: 'outra' })).code, 'SESSION_INVALID');
  assert.equal(validatePostMessage(localMsg({ protocol: 'evil' }), localOpts()).code, 'MESSAGE_MALFORMED');
  assert.equal(validatePostMessage(localMsg({ version: 2 }), localOpts()).code, 'MESSAGE_MALFORMED');
  assert.equal(validatePostMessage(localMsg({ type: 'evil.exec' }), localOpts()).code, 'MESSAGE_TYPE_UNKNOWN');
  assert.equal(validatePostMessage(localMsg({ ts: NaN }), localOpts()).code, 'MESSAGE_MALFORMED');
});

test('mensagens malformadas e payload inválido', () => {
  const bads = [null, undefined, 'texto', 42, [], Object.create(null)];
  for (let i = 0; i < bads.length; i++) {
    const r = validatePostMessage(bads[i], localOpts());
    assert.equal(r.ok, false, `bad #${i}`);
    assert.equal(r.code, 'MESSAGE_MALFORMED', `bad #${i}`);
  }
  const noProtocol = localMsg(); delete noProtocol.protocol;
  assert.equal(validatePostMessage(noProtocol, localOpts()).code, 'MESSAGE_MALFORMED');
  assert.equal(validatePostMessage(localMsg({ payload: null }), localOpts()).code, 'MESSAGE_MALFORMED');
  assert.equal(validatePostMessage(localMsg({ payload: '<script>x</script>' }), localOpts()).code, 'MESSAGE_MALFORMED');
});

test('canal inválido e opt-in de rede', () => {
  assert.equal(validatePostMessage(localMsg({ channel: 'lan' }), localOpts()).code, 'MESSAGE_CHANNEL_INVALID');
  assert.equal(validatePostMessage(netMsg(), netOpts({ allowNetwork: false })).code, 'CHANNEL_NOT_ALLOWED');
  assert.equal(validatePostMessage(netMsg(), netOpts({ allowedOrigins: [] })).code, 'ORIGIN_NOT_ALLOWED');
  assert.equal(validatePostMessage(netMsg(), netOpts({ origin: 'https://evil.example' })).code, 'ORIGIN_NOT_ALLOWED');
  assert.equal(validatePostMessage(netMsg(), netOpts({ origin: undefined })).code, 'ORIGIN_NOT_ALLOWED');
});

test('origem local e rede nunca são confundidas', () => {
  assert.equal(validatePostMessage(localMsg(), localOpts({ origin: 'https://evil.example' })).code, 'ORIGIN_NOT_ALLOWED');
  assert.equal(validatePostMessage(localMsg(), { origin: LOCAL_ORIGIN }).code, 'ORIGIN_NOT_ALLOWED');
  assert.equal(validatePostMessage(netMsg(), localOpts()).code, 'CHANNEL_NOT_ALLOWED');
  // Origin de rede presente no allowlist não autoriza mensagem que se diz local.
  assert.equal(validatePostMessage(localMsg(), netOpts()).code, 'ORIGIN_NOT_ALLOWED');
});

test('limite de tamanho e chaves perigosas em mensagens', () => {
  assert.equal(validatePostMessage(localMsg({ payload: { data: 'x'.repeat(70000) } }), localOpts()).code, 'TOO_LARGE');
  assert.equal(validatePostMessage(localMsg({ evil: 1 }), localOpts()).code, 'KEY_NOT_ALLOWED');
  assert.equal(validatePostMessage(localMsg({ payload: { evil: 1 } }), localOpts()).code, 'KEY_NOT_ALLOWED');
  assert.equal(validatePostMessage(localMsg({ payload: JSON.parse('{"__proto__":{"x":1}}') }), localOpts()).code, 'DANGEROUS_KEY');
  assert.equal(validatePostMessage(JSON.parse('{"protocol":"onair","version":1,"session":"a","channel":"local","type":"session.bye","payload":{},"constructor":{}}'), localOpts()).code, 'DANGEROUS_KEY');
});

test('tipos customizados podem ser autorizados pelo chamador', () => {
  const r = validatePostMessage(localMsg({ type: 'custom.ping' }), localOpts({ allowedTypes: ['custom.ping'] }));
  assert.equal(r.ok, true, r.message);
});

test('erros de mensagem vêm em pt/en/es', () => {
  const r = validatePostMessage(null, localOpts({ lang: 'es' }));
  assert.equal(r.code, 'MESSAGE_MALFORMED');
  assert.equal(r.message, 'Mensaje mal formado.');
  assert.equal(r.messages.en, 'Malformed message.');
  assert.equal(r.messages.pt, 'Mensagem malformada.');
});
