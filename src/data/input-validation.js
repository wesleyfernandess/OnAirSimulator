// Validação e sanitização de entradas adversariais — módulo puro.
// Sem dependências externas e sem DOM na importação: navegador e Node importam este arquivo igual.
// Contrato: toda validação devolve { ok: true, value } ou { ok: false, code, message, messages }.
// As mensagens existem em pt/en/es; `message` usa o idioma pedido (padrão pt) e `messages` traz os três.
// Escopo deste PR: módulo isolado. index.html, app.js e CSP não são alterados aqui.

export const LANG_CODES = Object.freeze(['pt', 'en', 'es']);
export const DEFAULT_LANG = 'pt';

export const LIMITS = Object.freeze({
  maxStringLength: 4096,   // caracteres por string
  maxJsonBytes: 262144,    // 256 KiB de JSON importado serializado
  maxMessageBytes: 65536,  // 64 KiB por mensagem postMessage
  maxUrlLength: 2048,      // caracteres por URL
  maxDepth: 12,            // profundidade máxima de objetos/arrays
  maxKeys: 300,            // total de chaves de objetos
  maxItems: 1000,          // itens por array e total de nós visitados
  maxNodes: 5000
});

// Esquemas aceitos em URLs. Relativas (sem esquema) são permitidas por padrão;
// protocol-relativas (//host) exigem opt-in explícito.
export const ALLOWED_SCHEMES = Object.freeze(['http:', 'https:']);

// Chaves aceitas em JSON importado. Um padrão terminado em `.*` vale para os filhos daquela chave.
export const DEFAULT_ALLOWED_KEYS = Object.freeze([
  'version', 'xp', 'money', 'cards', 'phases', 'phases.*', 'state', 'seen', 'difficulty',
  'seq', 'mistakes', 'mistakeLog', 'cables', 'devices', 'uid', 'type', 'x', 'y', 'id',
  'from', 'to', 'port', 'lang', 'open', 'dept', 'cat', 'side', 'phase', 'result', 'data', 'reason'
]);

const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const HTML_ENTITIES = Object.freeze({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' });
const CONTROL_RE = /[\u0000-\u001F\u007F-\u009F\u202A-\u202E\u2066-\u2069]/g;
const FORMAT_OR_SPACE_RE = /[\p{Cf}\u0000-\u0020\u007F]/gu;

export const ERRORS = Object.freeze({
  TYPE_INVALID: Object.freeze({ pt: 'Entrada inválida.', en: 'Invalid input.', es: 'Entrada no válida.' }),
  VALUE_INVALID: Object.freeze({ pt: 'Valor inválido.', en: 'Invalid value.', es: 'Valor no válido.' }),
  TOO_LONG: Object.freeze({ pt: 'Texto muito longo.', en: 'Text too long.', es: 'Texto demasiado largo.' }),
  TOO_LARGE: Object.freeze({ pt: 'Dados muito grandes.', en: 'Data too large.', es: 'Datos demasiado grandes.' }),
  TOO_MANY_KEYS: Object.freeze({ pt: 'Muitas chaves.', en: 'Too many keys.', es: 'Demasiadas claves.' }),
  TOO_MANY_ITEMS: Object.freeze({ pt: 'Muitos itens.', en: 'Too many items.', es: 'Demasiados elementos.' }),
  DEPTH_EXCEEDED: Object.freeze({ pt: 'Estrutura muito profunda.', en: 'Structure too deep.', es: 'Estructura demasiado profunda.' }),
  KEY_NOT_ALLOWED: Object.freeze({ pt: 'Chave não permitida.', en: 'Key not allowed.', es: 'Clave no permitida.' }),
  DANGEROUS_KEY: Object.freeze({ pt: 'Chave perigosa bloqueada.', en: 'Dangerous key blocked.', es: 'Clave peligrosa bloqueada.' }),
  MALFORMED_JSON: Object.freeze({ pt: 'JSON inválido.', en: 'Invalid JSON.', es: 'JSON no válido.' }),
  INVALID_URL: Object.freeze({ pt: 'URL inválida.', en: 'Invalid URL.', es: 'URL no válida.' }),
  SCHEME_NOT_ALLOWED: Object.freeze({ pt: 'Esquema não permitido.', en: 'Scheme not allowed.', es: 'Esquema no permitido.' }),
  SESSION_INVALID: Object.freeze({ pt: 'Sessão inválida.', en: 'Invalid session.', es: 'Sesión no válida.' }),
  MESSAGE_MALFORMED: Object.freeze({ pt: 'Mensagem malformada.', en: 'Malformed message.', es: 'Mensaje mal formado.' }),
  MESSAGE_TYPE_UNKNOWN: Object.freeze({ pt: 'Tipo de mensagem desconhecido.', en: 'Unknown message type.', es: 'Tipo de mensaje desconocido.' }),
  MESSAGE_CHANNEL_INVALID: Object.freeze({ pt: 'Canal inválido.', en: 'Invalid channel.', es: 'Canal no válido.' }),
  CHANNEL_NOT_ALLOWED: Object.freeze({ pt: 'Canal não autorizado.', en: 'Channel not allowed.', es: 'Canal no autorizado.' }),
  ORIGIN_NOT_ALLOWED: Object.freeze({ pt: 'Origem não autorizada.', en: 'Origin not allowed.', es: 'Origen no autorizado.' })
});

const normLang = (lang) => (LANG_CODES.includes(lang) ? lang : DEFAULT_LANG);
export const errorMessage = (code, lang = DEFAULT_LANG) => {
  const e = ERRORS[code] || ERRORS.TYPE_INVALID;
  return e[normLang(lang)];
};
const fail = (code, lang = DEFAULT_LANG) => {
  const e = ERRORS[code] || ERRORS.TYPE_INVALID;
  return { ok: false, code, message: e[normLang(lang)], messages: { ...e } };
};
const pass = (value) => ({ ok: true, value });

// Tamanho em bytes UTF-8 sem Buffer, TextEncoder, DOM ou dependências.
export function byteLength(value) {
  const s = String(value);
  let n = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c <= 0x7f) n += 1;
    else if (c <= 0x7ff) n += 2;
    else if (c >= 0xd800 && c <= 0xdbff && i + 1 < s.length &&
      s.charCodeAt(i + 1) >= 0xdc00 && s.charCodeAt(i + 1) <= 0xdfff) { n += 4; i++; }
    else n += 3;
  }
  return n;
}

/* ---------- strings ---------- */

// Remove controles (inclusive caracteres bidirecionais, usados em "trojan source").
export function sanitizeString(value, options = {}) {
  if (typeof value !== 'string') return fail('TYPE_INVALID', options.lang);
  const max = options.maxLength ?? LIMITS.maxStringLength;
  if (value.length > max) return fail('TOO_LONG', options.lang);
  const keep = options.allowNewlines === true;
  const cleaned = value.replace(CONTROL_RE, (c) => (keep && (c === '\n' || c === '\r' || c === '\t') ? c : ''));
  return pass(cleaned);
}

// Escape por contexto. Fail-closed: contexto desconhecido ou string inválida devolve ''.
// 'text' = nó de texto; 'html'/'attribute' = HTML com aspas; 'js' = literal de string dentro de <script>;
// 'url' = URL validada e escapada para atributo.
export function escapeString(value, context = 'html', options = {}) {
  const raw = value == null ? '' : String(value);
  const s = sanitizeString(raw, { ...options, maxLength: options.maxLength ?? LIMITS.maxStringLength });
  if (!s.ok) return '';
  const text = s.value;
  switch (context) {
    case 'text':
      return text.replace(/[&<>]/g, (c) => HTML_ENTITIES[c]);
    case 'html':
    case 'attribute':
      return text.replace(/[&<>"']/g, (c) => HTML_ENTITIES[c]);
    case 'js': {
      const escaped = JSON.stringify(text).replace(/[<>&\u2028\u2029]/g, (c) => ({
        '<': '\\u003c', '>': '\\u003e', '&': '\\u0026',
        '\u2028': '\\u2028', '\u2029': '\\u2029'
      })[c]);
      return escaped;
    }
    case 'url':
      return escapeUrl(text, options);
    default:
      return '';
  }
}

/* ---------- URLs ---------- */

const schemeSet = (list) => new Set((Array.isArray(list) ? list : ALLOWED_SCHEMES)
  .map((s) => String(s).toLowerCase().replace(/:$/, '')));
const schemeOf = (s) => {
  const m = /^([a-z][a-z0-9+.-]*):/.exec(s);
  return m ? m[1] : null;
};
const decodeNumericEntities = (s) => s.replace(/&#(?:x([0-9a-f]+)|([0-9]+));/gi, (m, hex, dec) => {
  const n = parseInt(hex || dec, hex ? 16 : 10);
  try { return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : m; } catch { return m; }
}).replace(/&(colon|tab|newline);/gi, (m, name) => ({
  colon: ':', tab: '\t', newline: '\n'
}[name.toLowerCase()] || m));

// Cópia usada SÓ na checagem de esquema: tira espaços/formatos, decodifica %XX e entidades numéricas,
// aplica NFKC (pega ":" fullwidth) e baixa a caixa. O valor devolvido ao chamador é o original.
function normalizedForScheme(value) {
  let v = String(value).replace(FORMAT_OR_SPACE_RE, '');
  for (let i = 0; i < 2; i++) {
    let d;
    try { d = decodeURIComponent(v); } catch { break; }
    if (d === v) break;
    v = d;
  }
  return decodeNumericEntities(v).normalize('NFKC').toLowerCase();
}

export function validateUrl(value, options = {}) {
  const lang = options.lang;
  if (typeof value !== 'string' || value.trim() === '') return fail('TYPE_INVALID', lang);
  const raw = value.trim();
  if (raw.length > (options.maxLength ?? LIMITS.maxUrlLength)) return fail('TOO_LONG', lang);
  if (/[\u0000-\u001f\u007f]/.test(raw)) return fail('INVALID_URL', lang);
  if (raw.includes('\\')) return fail('INVALID_URL', lang);

  const norm = normalizedForScheme(raw);
  const scheme = schemeOf(norm);
  if (scheme) {
    if (!schemeSet(options.allowedSchemes).has(scheme)) return fail('SCHEME_NOT_ALLOWED', lang);
    if (scheme === 'http' || scheme === 'https') {
      if (!/^https?:\/\/[^\/?#\s]+/.test(raw)) return fail('INVALID_URL', lang);
      const authority = raw.slice(raw.indexOf('://') + 3).split(/[\/?#]/)[0];
      if (authority.includes('@')) return fail('INVALID_URL', lang);
    }
  } else {
    if (options.allowRelative === false) return fail('INVALID_URL', lang);
    if (norm.startsWith('//') && options.allowProtocolRelative !== true) return fail('INVALID_URL', lang);
  }
  return pass(raw);
}

// Devolve a URL segura para href/src entre aspas; inválida => '' (fail-closed).
export function escapeUrl(value, options = {}) {
  const r = validateUrl(value, options);
  return r.ok ? r.value.replace(/[&<>"']/g, (c) => HTML_ENTITIES[c]) : '';
}

/* ---------- JSON importado ---------- */

const hasOwn = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const matchKey = (key, path, allowed) => {
  if (typeof allowed === 'function') return allowed(key, path) === true;
  const list = allowed == null ? DEFAULT_ALLOWED_KEYS : [...allowed];
  const full = path.join('.');
  return list.some((p) => {
    const rule = String(p);
    return rule === '*' || rule === key ? true
      : rule.endsWith('.*') ? full.startsWith(rule.slice(0, -1)) : false;
  });
};

function walk(value, path, depth, ctx, lang) {
  if (depth > ctx.maxDepth) return fail('DEPTH_EXCEEDED', lang);
  if (++ctx.nodes > ctx.maxNodes) return fail('TOO_MANY_ITEMS', lang);

  if (typeof value === 'string') {
    const s = sanitizeString(value, { maxLength: ctx.maxStringLength, lang });
    if (!s.ok) return s;
    return pass(ctx.stringContext ? escapeString(s.value, ctx.stringContext, { lang }) : s.value);
  }
  if (typeof value === 'number') return Number.isFinite(value) ? pass(value) : fail('VALUE_INVALID', lang);
  if (typeof value === 'boolean' || value === null) return pass(value);
  if (typeof value !== 'object') return fail('TYPE_INVALID', lang);

  if (Array.isArray(value)) {
    if (value.length > ctx.maxItems) return fail('TOO_MANY_ITEMS', lang);
    const out = [];
    for (let i = 0; i < value.length; i++) {
      const d = Object.getOwnPropertyDescriptor(value, String(i));
      if (!d || !hasOwn(d, 'value')) return fail('VALUE_INVALID', lang);
      const r = walk(d.value, path.concat(String(i)), depth + 1, ctx, lang);
      if (!r.ok) return r;
      out.push(r.value);
    }
    return pass(out);
  }
  if (Object.prototype.toString.call(value) !== '[object Object]') return fail('TYPE_INVALID', lang);

  const keys = Object.keys(value);
  if (keys.length > ctx.maxKeys) return fail('TOO_MANY_KEYS', lang);
  ctx.totalKeys += keys.length;
  if (ctx.totalKeys > ctx.maxKeys) return fail('TOO_MANY_KEYS', lang);

  const out = {};
  for (const key of keys) {
    if (DANGEROUS_KEYS.has(key.toLowerCase())) return fail('DANGEROUS_KEY', lang);
    if (/[\u0000-\u001f\u007f]/.test(key)) return fail('KEY_NOT_ALLOWED', lang);
    if (!matchKey(key, path.concat(key), ctx.allowedKeys)) return fail('KEY_NOT_ALLOWED', lang);
    const d = Object.getOwnPropertyDescriptor(value, key);
    if (!d || !hasOwn(d, 'value')) return fail('VALUE_INVALID', lang);
    const r = walk(d.value, path.concat(key), depth + 1, ctx, lang);
    if (!r.ok) return r;
    out[key] = r.value;
  }
  return pass(out);
}

// Aceita texto JSON ou valor já parseado. Nunca mescla com Object.assign: as chaves perigosas
// são rejeitadas antes da cópia, e a saída é um objeto/array novo e simples.
export function validateImportedJson(input, options = {}) {
  const lang = options.lang;
  const maxBytes = options.maxBytes ?? LIMITS.maxJsonBytes;
  let data = input;
  if (typeof input === 'string') {
    if (byteLength(input) > maxBytes) return fail('TOO_LARGE', lang);
    try { data = JSON.parse(input); } catch { return fail('MALFORMED_JSON', lang); }
  } else {
    if (data && typeof data === 'object' && typeof data.toJSON === 'function') return fail('TYPE_INVALID', lang);
    let text;
    try { text = JSON.stringify(data); } catch { return fail('MALFORMED_JSON', lang); }
    if (byteLength(text) > maxBytes) return fail('TOO_LARGE', lang);
  }
  const ctx = {
    allowedKeys: options.allowedKeys,
    maxDepth: options.maxDepth ?? LIMITS.maxDepth,
    maxKeys: options.maxKeys ?? LIMITS.maxKeys,
    maxItems: options.maxItems ?? LIMITS.maxItems,
    maxNodes: options.maxNodes ?? LIMITS.maxNodes,
    maxStringLength: options.maxStringLength ?? LIMITS.maxStringLength,
    stringContext: options.stringContext ?? null,
    totalKeys: 0, nodes: 0
  };
  return walk(data, [], 1, ctx, lang);
}

/* ---------- mensagens postMessage ---------- */

export const PROTOCOL = 'onair';
export const PROTOCOL_VERSION = 1;
export const MESSAGE_TYPES = Object.freeze(['session.hello', 'session.state', 'session.result', 'session.bye']);
export const MESSAGE_CHANNELS = Object.freeze(['local', 'network']);
export const MESSAGE_KEYS = Object.freeze(['protocol', 'version', 'session', 'channel', 'type', 'payload', 'ts']);
export const DEFAULT_PAYLOAD_KEYS = Object.freeze(['id', 'state', 'phase', 'difficulty', 'result', 'data', 'reason']);

const SESSION_RE = /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/;
export const isValidSessionId = (id) => typeof id === 'string' && SESSION_RE.test(id);
const inList = (list, key) => (Array.isArray(list) ? list : [...list]).includes(key);

// `data` = event.data. Origens são passadas pelo chamador (event.origin, location.origin) porque
// este módulo não toca DOM. 'local' exige origem igual à esperada; 'network' exige allowlist E
// allowNetwork: true — mensagem de rede nunca é aceita como se fosse local.
export function validatePostMessage(data, options = {}) {
  const lang = options.lang;
  const maxBytes = options.maxBytes ?? LIMITS.maxMessageBytes;
  if (data === null || typeof data !== 'object' || Array.isArray(data)) return fail('MESSAGE_MALFORMED', lang);
  let text;
  try { text = JSON.stringify(data); } catch { return fail('MESSAGE_MALFORMED', lang); }
  if (byteLength(text) > maxBytes) return fail('TOO_LARGE', lang);
  const tsDesc = Object.getOwnPropertyDescriptor(data, 'ts');
  if (tsDesc && hasOwn(tsDesc, 'value') &&
      (typeof tsDesc.value !== 'number' || !Number.isFinite(tsDesc.value))) {
    return fail('MESSAGE_MALFORMED', lang);
  }

  const payloadKeys = [...DEFAULT_PAYLOAD_KEYS, ...DEFAULT_ALLOWED_KEYS, ...(options.allowedPayloadKeys || [])];
  const allowedKeys = (key, path) => path.length === 1
    ? inList(MESSAGE_KEYS, key)
    : path[0] === 'payload' && matchKey(key, path.slice(1), payloadKeys);
  const checked = validateImportedJson(data, {
    allowedKeys, maxBytes, maxStringLength: options.maxStringLength, lang
  });
  if (!checked.ok) return checked;
  const m = checked.value;

  if (m.protocol !== PROTOCOL || !Number.isInteger(m.version) || m.version !== PROTOCOL_VERSION ||
      !m.payload || typeof m.payload !== 'object' || Array.isArray(m.payload) ||
      (hasOwn(m, 'ts') && (!Number.isFinite(m.ts) || typeof m.ts !== 'number'))) {
    return fail('MESSAGE_MALFORMED', lang);
  }
  if (!isValidSessionId(m.session) || (options.session != null && m.session !== options.session)) {
    return fail('SESSION_INVALID', lang);
  }
  if (!inList(MESSAGE_CHANNELS, m.channel)) return fail('MESSAGE_CHANNEL_INVALID', lang);
  const types = options.allowedTypes ?? MESSAGE_TYPES;
  if (!inList(types, m.type)) return fail('MESSAGE_TYPE_UNKNOWN', lang);

  const origin = options.origin;
  if (typeof origin !== 'string' || origin === '') return fail('ORIGIN_NOT_ALLOWED', lang);
  if (m.channel === 'local') {
    if (typeof options.expectedOrigin !== 'string' || options.expectedOrigin === '' || origin !== options.expectedOrigin) {
      return fail('ORIGIN_NOT_ALLOWED', lang);
    }
  } else {
    if (options.allowNetwork !== true) return fail('CHANNEL_NOT_ALLOWED', lang);
    if (!inList(options.allowedOrigins ?? [], origin)) return fail('ORIGIN_NOT_ALLOWED', lang);
  }
  return pass(m);
}
