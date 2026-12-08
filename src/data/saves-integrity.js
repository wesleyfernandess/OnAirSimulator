// Integridade e migração de saves — módulo puro (sem DOM, sem localStorage, sem Supabase).
// Nunca apaga dados: campos desconhecidos/inválidos/chaves perigosas são preservados em
// `legacy` e sempre acompanhados de avisos localizados (pt/en/es).
// A validação estrutural do #70 é reutilizada por injeção opcional (`validateImportedJson`);
// este arquivo não duplica as regras dela — só adiciona regras de domínio de save.
// Escopo deste PR: módulo isolado. saves.js, app.js, index.html e CSP não são alterados aqui.

export const LANG_CODES = Object.freeze(['pt', 'en', 'es']);
export const DEFAULT_LANG = 'pt';
export const SAVE_FORMAT = 'onair-save';
export const ENVELOPE_VERSION = 1;
// Espelha SAVE_VERSION de saves.js; use `options.currentVersion` para sobrepor sem acoplar.
export const CURRENT_SAVE_VERSION = 3;

export const INTEGRITY_LIMITS = Object.freeze({
  maxSaveBytes: 512 * 1024,   // save serializado
  maxExportBytes: 1024 * 1024, // envelope de exportação
  maxUnknownFields: 200,      // após isso, ainda preserva: só agrupa os avisos
  maxWarnings: 40,
  maxDepth: 24,               // teto anti-estouro de pilha (não é regra de validação)
  maxNodes: 10000
});

// Campos de domínio conhecidos. Todo campo fora desta lista vai para `legacy`.
export const KNOWN_FIELDS = Object.freeze([
  'version', 'xp', 'money', 'cards', 'stars', 'level', 'role', 'phases',
  'assessments', 'competencies', 'skills', 'sync', 'migratedAt', 'difficulty',
  'state', 'seen', 'mistakes', 'mistakeLog', 'cables', 'devices', 'lang',
  'legacy', 'unknown'
]);

const MIGRATION_KEYS = Object.freeze(['migration', '__migration', '_migration', 'migrating', 'migrationState']);

export const WARNING_CODES = Object.freeze({
  TYPE_INVALID: 'TYPE_INVALID',
  LEGACY_VERSION: 'LEGACY_VERSION',
  FUTURE_VERSION: 'FUTURE_VERSION',
  INVALID_VERSION: 'INVALID_VERSION',
  UNKNOWN_FIELD_PRESERVED: 'UNKNOWN_FIELD_PRESERVED',
  DANGEROUS_KEY_QUARANTINED: 'DANGEROUS_KEY_QUARANTINED',
  MISSING_FIELD: 'MISSING_FIELD',
  INVALID_FIELD: 'INVALID_FIELD',
  CORRUPTED_STRUCTURE: 'CORRUPTED_STRUCTURE',
  TRUNCATED_JSON: 'TRUNCATED_JSON',
  MALFORMED_JSON: 'MALFORMED_JSON',
  INTERRUPTED_MIGRATION: 'INTERRUPTED_MIGRATION',
  MIGRATION_RECOVERED: 'MIGRATION_RECOVERED',
  MIGRATION_FAILED: 'MIGRATION_FAILED',
  DATA_RESTORED: 'DATA_RESTORED',
  LEGACY_MERGED: 'LEGACY_MERGED',
  DEPTH_EXCEEDED: 'DEPTH_EXCEEDED',
  STORAGE_EXCEEDED: 'STORAGE_EXCEEDED',
  STORAGE_NEAR_LIMIT: 'STORAGE_NEAR_LIMIT',
  ENVELOPE_INVALID: 'ENVELOPE_INVALID',
  ENVELOPE_VERSION: 'ENVELOPE_VERSION',
  VALIDATOR_REJECTED: 'VALIDATOR_REJECTED',
  WARNING_TRUNCATED: 'WARNING_TRUNCATED'
});

export const WARNINGS = Object.freeze({
  TYPE_INVALID: Object.freeze({ pt: 'Entrada inválida.', en: 'Invalid input.', es: 'Entrada no válida.' }),
  LEGACY_VERSION: Object.freeze({ pt: 'Save de versão antiga; campos da versão atual podem estar ausentes.', en: 'Legacy save; current-version fields may be missing.', es: 'Guardado antiguo; pueden faltar campos de la versión actual.' }),
  FUTURE_VERSION: Object.freeze({ pt: 'Versão {version} é mais nova que a suportada ({supported}); dados preservados sem migração.', en: 'Version {version} is newer than supported ({supported}); data preserved without migration.', es: 'La versión {version} es más nueva que la compatible ({supported}); datos conservados sin migración.' }),
  INVALID_VERSION: Object.freeze({ pt: 'Versão do save inválida; detectada pela estrutura.', en: 'Invalid save version; detected from structure.', es: 'Versión del guardado no válida; detectada por la estructura.' }),
  UNKNOWN_FIELD_PRESERVED: Object.freeze({ pt: 'Campo desconhecido preservado em legacy: {path}.', en: 'Unknown field preserved in legacy: {path}.', es: 'Campo desconocido conservado en legacy: {path}.' }),
  DANGEROUS_KEY_QUARANTINED: Object.freeze({ pt: 'Chave perigosa isolada em legacy: {path}.', en: 'Dangerous key quarantined in legacy: {path}.', es: 'Clave peligrosa aislada en legacy: {path}.' }),
  MISSING_FIELD: Object.freeze({ pt: 'Campo esperado ausente: {path}.', en: 'Expected field missing: {path}.', es: 'Falta el campo esperado: {path}.' }),
  INVALID_FIELD: Object.freeze({ pt: 'Campo inválido preservado em legacy: {path}.', en: 'Invalid field preserved in legacy: {path}.', es: 'Campo no válido conservado en legacy: {path}.' }),
  CORRUPTED_STRUCTURE: Object.freeze({ pt: 'Estrutura corrompida em {path}; valor bruto preservado em legacy.', en: 'Corrupted structure at {path}; raw value preserved in legacy.', es: 'Estructura corrupta en {path}; valor original conservado en legacy.' }),
  TRUNCATED_JSON: Object.freeze({ pt: 'JSON truncado; importação recusada, dados de origem intactos.', en: 'Truncated JSON; import refused, source data intact.', es: 'JSON truncado; importación rechazada, datos de origen intactos.' }),
  MALFORMED_JSON: Object.freeze({ pt: 'JSON inválido; importação recusada, dados de origem intactos.', en: 'Invalid JSON; import refused, source data intact.', es: 'JSON no válido; importación rechazada, datos de origen intactos.' }),
  INTERRUPTED_MIGRATION: Object.freeze({ pt: 'Migração interrompida detectada em {path}; marcador preservado em legacy.', en: 'Interrupted migration detected at {path}; marker preserved in legacy.', es: 'Migración interrumpida detectada en {path}; marcador conservado en legacy.' }),
  MIGRATION_RECOVERED: Object.freeze({ pt: 'Campos recuperados do snapshot: {fields}.', en: 'Fields recovered from snapshot: {fields}.', es: 'Campos recuperados de la instantánea: {fields}.' }),
  MIGRATION_FAILED: Object.freeze({ pt: 'O migrador falhou; save original preservado.', en: 'The migrator failed; original save preserved.', es: 'El migrador falló; guardado original conservado.' }),
  DATA_RESTORED: Object.freeze({ pt: 'Campos removidos pelo migrador restaurados em legacy: {fields}.', en: 'Fields dropped by the migrator restored in legacy: {fields}.', es: 'Campos eliminados por el migrador restaurados en legacy: {fields}.' }),
  LEGACY_MERGED: Object.freeze({ pt: 'Bucket {path} mesclado em legacy, sem perda de dados.', en: 'Bucket {path} merged into legacy, without data loss.', es: 'Bloque {path} fusionado en legacy, sin pérdida de datos.' }),
  DEPTH_EXCEEDED: Object.freeze({ pt: 'Estrutura muito profunda em {path}; preservada sem travessia.', en: 'Structure too deep at {path}; preserved without traversal.', es: 'Estructura demasiado profunda en {path}; conservada sin recorrerla.' }),
  STORAGE_EXCEEDED: Object.freeze({ pt: 'Dados excedem o limite de armazenamento ({bytes} > {limit} bytes).', en: 'Data exceeds the storage limit ({bytes} > {limit} bytes).', es: 'Los datos superan el límite de almacenamiento ({bytes} > {limit} bytes).' }),
  STORAGE_NEAR_LIMIT: Object.freeze({ pt: 'Próximo do limite de armazenamento ({bytes} de {limit} bytes).', en: 'Near the storage limit ({bytes} of {limit} bytes).', es: 'Cerca del límite de almacenamiento ({bytes} de {limit} bytes).' }),
  ENVELOPE_INVALID: Object.freeze({ pt: 'Envelope de exportação inválido; importação recusada.', en: 'Invalid export envelope; import refused.', es: 'Envelope de exportación no válido; importación rechazada.' }),
  ENVELOPE_VERSION: Object.freeze({ pt: 'Versão de envelope {version} não suportada; metadados preservados em legacy.', en: 'Envelope version {version} unsupported; metadata preserved in legacy.', es: 'Versión de envelope {version} no compatible; metadatos conservados en legacy.' }),
  VALIDATOR_REJECTED: Object.freeze({ pt: 'Validador externo rejeitou a entrada ({code}).', en: 'External validator rejected the input ({code}).', es: 'El validador externo rechazó la entrada ({code}).' }),
  WARNING_TRUNCATED: Object.freeze({ pt: 'Avisos adicionais omitidos: {count}. Os dados foram preservados.', en: 'Further warnings omitted: {count}. Data was preserved.', es: 'Avisos adicionales omitidos: {count}. Los datos se conservaron.' })
});

const hasOwn = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const isObj = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v)
  && Object.prototype.toString.call(v) === '[object Object]';
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const DANGEROUS = new Set(['__proto__', 'constructor', 'prototype']);
const isDangerous = (k) => DANGEROUS.has(String(k).toLowerCase());
const normLang = (l) => (LANG_CODES.includes(l) ? l : DEFAULT_LANG);

function render(text, vars) {
  return String(text).replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
}

function issue(code, opts, vars = {}, path = '') {
  const e = WARNINGS[code] || WARNINGS.TYPE_INVALID;
  const all = { ...vars, path };
  const messages = Object.fromEntries(LANG_CODES.map((c) => [c, render(e[c] || e[DEFAULT_LANG], all)]));
  return { code, path, vars: all, message: messages[opts.lang], messages };
}

export function warningMessage(code, lang = DEFAULT_LANG, vars = {}) {
  const e = WARNINGS[code] || WARNINGS.TYPE_INVALID;
  return render(e[normLang(lang)] || e[DEFAULT_LANG], vars);
}

// Localiza um registro já produzido por validateSave/importSave (útil na UI).
export function issueMessage(record, lang = DEFAULT_LANG) {
  if (!record) return '';
  const code = normLang(lang);
  if (record.messages && record.messages[code]) return record.messages[code];
  return warningMessage(record.code, code, record.vars || {});
}

// Tamanho UTF-8 sem Buffer/DOM (necessário no modo autônomo; com validador injetado ele faz a contagem).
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

function resolveOptions(options = {}) {
  const numOr = (v, fallback) => (isNum(v) && v > 0 ? v : fallback);
  const fn = (...names) => {
    for (const n of names) if (typeof options[n] === 'function') return options[n];
    return null;
  };
  return {
    lang: normLang(options.lang),
    validator: fn('validateImportedJson', 'validator'),
    migrate: fn('migrate', 'migrateSave'),
    maxSaveBytes: numOr(options.maxSaveBytes, INTEGRITY_LIMITS.maxSaveBytes),
    maxExportBytes: numOr(options.maxExportBytes, INTEGRITY_LIMITS.maxExportBytes),
    maxDepth: numOr(options.maxDepth, INTEGRITY_LIMITS.maxDepth),
    maxNodes: numOr(options.maxNodes, INTEGRITY_LIMITS.maxNodes),
    maxUnknownFields: numOr(options.maxUnknownFields, INTEGRITY_LIMITS.maxUnknownFields),
    maxWarnings: numOr(options.maxWarnings, INTEGRITY_LIMITS.maxWarnings),
    currentVersion: numOr(options.currentVersion, CURRENT_SAVE_VERSION),
    now: options.now
  };
}

function addIssue(list, opts, code, vars, path) {
  const rec = issue(code, opts, vars, path);
  if (list.length < opts.maxWarnings) { list.push(rec); return rec; }
  const tail = list[list.length - 1];
  const count = tail && tail.code === 'WARNING_TRUNCATED' ? (tail.vars.count || 1) + 1 : 1;
  list[list.length - 1] = issue('WARNING_TRUNCATED', opts, { count });
  return rec;
}

const addWarning = addIssue;
const addError = addIssue;

function makeResult() {
  return {
    ok: true, value: null, version: 0, warnings: [], errors: [],
    interrupted: false, recovered: false, stats: { bytes: 0, unknown: 0, quarantined: 0, invalid: 0 }
  };
}

function finish(result) {
  result.ok = result.errors.length === 0;
  return result;
}

// ---------- parsing / injeção do validador do #70 ----------

function looksTruncated(text) {
  const s = String(text).trimEnd();
  let open = 0, inString = false, escaped = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (inString) {
      if (escaped) { escaped = false; continue; }
      if (c === '\\') { escaped = true; continue; }
      if (c === '"') inString = false;
      continue;
    }
    if (c === '"') { inString = true; continue; }
    if (c === '{' || c === '[') open++;
    else if (c === '}' || c === ']') open--;
  }
  return inString || escaped || open > 0 || s.length === 0;
}

function parseInput(input, opts, result) {
  if (typeof input === 'string') {
    if (opts.validator) {
      // Delega limites, profundidade, chaves e parsing ao #70. `allowedKeys` aceita campos
      // desconhecidos de save (queremos preservá-los); chaves perigosas continuam bloqueadas lá.
      const vopts = { lang: opts.lang, allowedKeys: () => true };
      if (opts.maxSaveBytes !== INTEGRITY_LIMITS.maxSaveBytes) vopts.maxBytes = opts.maxSaveBytes;
      let checked;
      try { checked = opts.validator(input, vopts); }
      catch (err) {
        addError(result.errors, opts, 'VALIDATOR_REJECTED', { code: 'THREW' });
        return { ok: false };
      }
      if (!checked || checked.ok !== true) {
        const code = checked && checked.code ? checked.code : 'TYPE_INVALID';
        addError(result.errors, opts, 'VALIDATOR_REJECTED', { code });
        if (checked && checked.message) result.errors[result.errors.length - 1].validatorMessage = checked.message;
        if (checked && checked.messages) result.errors[result.errors.length - 1].validatorMessages = { ...checked.messages };
        return { ok: false };
      }
      return { ok: true, value: checked.value };
    }
    if (byteLength(input) > opts.maxSaveBytes) {
      addError(result.errors, opts, 'STORAGE_EXCEEDED', { bytes: byteLength(input), limit: opts.maxSaveBytes });
      return { ok: false };
    }
    let data;
    try { data = JSON.parse(input); }
    catch {
      addError(result.errors, opts, looksTruncated(input) ? 'TRUNCATED_JSON' : 'MALFORMED_JSON');
      return { ok: false };
    }
    return { ok: true, value: data };
  }
  return { ok: true, value: input };
}

// ---------- cópia segura (nunca Object.assign com entrada não confiável) ----------

function cloneSafe(value, path, depth, ctx) {
  ctx.nodes++;
  if (value === null || typeof value !== 'object') return value;
  if (depth > ctx.opts.maxDepth || ctx.nodes > ctx.opts.maxNodes) {
    addWarning(ctx.warnings, ctx.opts, 'DEPTH_EXCEEDED', {}, path || '<root>');
    return value; // preservado por referência; nunca percorrido nem escrito em protótipo
  }
  if (Array.isArray(value)) {
    const out = [];
    for (let i = 0; i < value.length; i++) {
      const d = Object.getOwnPropertyDescriptor(value, String(i));
      if (!d || !hasOwn(d, 'value')) continue; // getters herdados não são dados do save
      out.push(cloneSafe(d.value, `${path}[${i}]`, depth + 1, ctx));
    }
    return out;
  }
  if (!isObj(value)) {
    addWarning(ctx.warnings, ctx.opts, 'CORRUPTED_STRUCTURE', {}, path || '<root>');
    return value;
  }
  const out = {};
  for (const key of Object.keys(value)) {
    const d = Object.getOwnPropertyDescriptor(value, key);
    if (!d || !hasOwn(d, 'value')) continue;
    const childPath = path ? `${path}.${key}` : key;
    if (isDangerous(key)) {
      // Chaveia pelo caminho para que `a.constructor` e `a.constructor.prototype` não se sobrescrevam.
      // defineProperty cria propriedade própria: __proto__ não dispara o setter.
      Object.defineProperty(ctx.quarantine, childPath, {
        value: cloneSafe(d.value, childPath, depth + 1, ctx),
        enumerable: true, configurable: true, writable: true
      });
      ctx.quarantined++;
      addWarning(ctx.warnings, ctx.opts, 'DANGEROUS_KEY_QUARANTINED', {}, childPath);
      continue;
    }
    out[key] = cloneSafe(d.value, childPath, depth + 1, ctx);
  }
  return out;
}

function freshLegacy() {
  return {};
}

function legacyBucket(legacy, name) {
  if (!isObj(legacy[name])) legacy[name] = {};
  return legacy[name];
}

function putLegacy(legacy, key, value) {
  Object.defineProperty(legacy, key, {
    value, enumerable: true, configurable: true, writable: true
  });
}

// ---------- versão, campos e migração interrompida ----------

export function detectSaveVersion(raw) {
  if (!isObj(raw)) return 0;
  if (raw.version != null && isNum(Number(raw.version)) && Number(raw.version) >= 1) {
    return Math.floor(Number(raw.version));
  }
  const looksOld = Boolean(raw.phases || raw.fases || raw.phaseResults || raw.xp != null ||
    raw.experiencia != null || raw.stars != null || raw.dinheiro != null || raw.money != null);
  return looksOld ? 1 : 0;
}

const FIELD_RULES = Object.freeze({
  xp: (v) => isNum(v) && v >= 0,
  money: (v) => isNum(v),
  cards: (v) => isNum(v) && v >= 0,
  stars: (v) => isNum(v) && v >= 0,
  level: (v) => isNum(v) && v >= 1,
  role: (v) => typeof v === 'string',
  phases: isObj,
  assessments: isObj,
  competencies: isObj,
  skills: isObj,
  sync: isObj,
  migratedAt: (v) => typeof v === 'string' || isNum(v),
  difficulty: (v) => typeof v === 'string',
  lang: (v) => typeof v === 'string'
});

const REQUIRED_FIELDS = Object.freeze(['version', 'xp', 'money', 'cards', 'phases']);

function migrationMarker(save) {
  for (const key of MIGRATION_KEYS) {
    if (save[key] != null) return { key, marker: save[key] };
  }
  return null;
}

function markerInterrupted(marker, version) {
  if (marker === true) return true;
  if (!isObj(marker)) return false;
  if (['active', 'inProgress', 'pending', 'interrupted', 'partial'].some((k) => marker[k] === true)) return true;
  if (isNum(marker.to) && version < marker.to) return true;
  return Boolean((isObj(marker.snapshot) || isObj(marker.backup)) && marker.completed !== true);
}

function applyDomainChecks(save, result, opts, quarantine) {
  const legacy = freshLegacy();
  const preserved = new Set(); // campos vindos do snapshot voltam ao seu lugar, não viram "desconhecidos"

  // bucket `unknown` legado é mesclado, nunca descartado.
  if (isObj(save.unknown)) {
    const bucket = legacyBucket(legacy, '__merged__');
    for (const [k, v] of Object.entries(save.unknown)) bucket[k] = v;
    delete save.unknown;
    addWarning(result.warnings, opts, 'LEGACY_MERGED', {}, 'unknown');
  }

  if (quarantinedCount(quarantine) > 0) putLegacy(legacy, '__dangerous__', quarantine);

  const version = detectSaveVersion(save, opts);
  const declared = save.version;
  if (declared == null) {
    if (version > 0) addWarning(result.warnings, opts, 'LEGACY_VERSION', {}, 'version');
    else addWarning(result.warnings, opts, 'INVALID_VERSION', {}, 'version');
  } else if (!isNum(Number(declared)) || Number(declared) < 1) {
    addWarning(result.warnings, opts, 'INVALID_VERSION', {}, 'version');
  } else if (version > opts.currentVersion) {
    addWarning(result.warnings, opts, 'FUTURE_VERSION', { version, supported: opts.currentVersion }, 'version');
  } else if (version < opts.currentVersion) {
    addWarning(result.warnings, opts, 'LEGACY_VERSION', {}, 'version');
  }
  result.version = version;

  // Migração interrompida: retoma do snapshot sem sobrescrever nada do estado atual.
  const found = migrationMarker(save);
  const existingLegacy = isObj(save.legacy) ? save.legacy : null;
  if (existingLegacy) {
    for (const [k, v] of Object.entries(existingLegacy)) putLegacy(legacy, k, v);
    delete save.legacy;
  }
  if (found && markerInterrupted(found.marker, version)) {
    result.interrupted = true;
    addWarning(result.warnings, opts, 'INTERRUPTED_MIGRATION', {}, found.key);
    const snap = isObj(found.marker) ? (found.marker.snapshot || found.marker.backup || found.marker.data || found.marker.save) : null;
    if (isObj(snap)) {
      const recovered = [];
      if ((save.version == null || !isNum(Number(save.version))) && snap.version != null) {
        save.version = snap.version;
        recovered.push('version');
      }
      for (const [k, v] of Object.entries(snap)) {
        if (k === 'version' || isDangerous(k) || MIGRATION_KEYS.includes(k)) continue;
        if (save[k] == null) { save[k] = v; recovered.push(k); preserved.add(k); }
      }
      if (recovered.length) {
        result.recovered = true;
        addWarning(result.warnings, opts, 'MIGRATION_RECOVERED', { fields: recovered.join(', ') }, found.key);
      }
    }
    putLegacy(legacyBucket(legacy, '__migration__'), found.key, found.marker);
    delete save[found.key];
  } else if (found) {
    // Marcador já concluído: preserva como dado histórico.
    putLegacy(legacyBucket(legacy, '__migration__'), found.key, found.marker);
    delete save[found.key];
  }

  // Campos conhecidos: tipos inválidos são deslocados para legacy (não apagados).
  for (const [key, ok] of Object.entries(FIELD_RULES)) {
    if (!hasOwn(save, key)) continue;
    if (ok(save[key])) continue;
    legacyBucket(legacy, '__invalid__')[key] = save[key];
    result.stats.invalid++;
    addWarning(result.warnings, opts, 'INVALID_FIELD', {}, key);
    delete save[key];
  }

  for (const key of REQUIRED_FIELDS) {
    if (!hasOwn(save, key) || save[key] == null) {
      addWarning(result.warnings, opts, 'MISSING_FIELD', {}, key);
    }
  }

  // Desconhecidos de primeiro nível: preservados em legacy, com aviso e limite de avisos.
  let unknown = 0;
  for (const key of Object.keys(save)) {
    if (KNOWN_FIELDS.includes(key) || MIGRATION_KEYS.includes(key) || preserved.has(key)) continue;
    unknown++;
    legacy[key] = save[key];
    delete save[key];
    if (unknown <= opts.maxUnknownFields) {
      addWarning(result.warnings, opts, 'UNKNOWN_FIELD_PRESERVED', {}, key);
    } else {
      addWarning(result.warnings, opts, 'WARNING_TRUNCATED', { count: unknown - opts.maxUnknownFields }, 'legacy');
    }
  }
  result.stats.unknown = unknown;

  if (Object.keys(legacy).length > 0) save.legacy = legacy;
  return save;
}

function quarantinedCount(quarantine) {
  return Object.keys(quarantine).length;
}

// ---------- API ----------

export function validateSave(input, options = {}) {
  const opts = resolveOptions(options);
  const result = makeResult();
  const parsed = parseInput(input, opts, result);
  if (!parsed.ok) return finish(result);

  if (!isObj(parsed.value)) {
    addError(result.errors, opts, 'TYPE_INVALID');
    return finish(result);
  }

  const ctx = { opts, warnings: result.warnings, quarantine: {}, nodes: 0, quarantined: 0 };
  const clone = cloneSafe(parsed.value, '', 0, ctx);
  result.stats.quarantined = ctx.quarantined;
  if (!isObj(clone)) {
    addError(result.errors, opts, 'CORRUPTED_STRUCTURE', {}, '<root>');
    return finish(result);
  }
  result.value = applyDomainChecks(clone, result, opts, ctx.quarantine);
  try { result.stats.bytes = byteLength(JSON.stringify(result.value)); } catch { result.stats.bytes = 0; }
  if (result.stats.bytes > opts.maxSaveBytes) {
    addError(result.errors, opts, 'STORAGE_EXCEEDED', { bytes: result.stats.bytes, limit: opts.maxSaveBytes });
  }
  return finish(result);
}

// Envolve um migrador externo (ex.: saves.js migrateSave) e restaura tudo que ele deixou cair.
export function migrateSaveIntegrity(input, options = {}) {
  const opts = resolveOptions(options);
  const first = validateSave(input, options);
  if (!first.ok || !opts.migrate) return first;

  let out;
  try { out = opts.migrate(first.value, { at: opts.now }); }
  catch {
    addError(first.errors, opts, 'MIGRATION_FAILED');
    return finish(first);
  }
  if (!isObj(out)) {
    addError(first.errors, opts, 'MIGRATION_FAILED');
    return finish(first);
  }

  const second = validateSave(out, options);
  if (!second.ok) return second;

  const restored = [];
  const baseLegacy = isObj(second.value.legacy) ? second.value.legacy : (second.value.legacy = {});
  for (const [k, v] of Object.entries(first.value)) {
    if (k === 'legacy') continue;
    if (!hasOwn(second.value, k)) {
      legacyBucket(baseLegacy, '__restored__')[k] = v;
      restored.push(k);
    }
  }
  if (isObj(first.value.legacy)) {
    for (const [k, v] of Object.entries(first.value.legacy)) {
      if (!hasOwn(baseLegacy, k)) putLegacy(baseLegacy, k, v);
    }
  }
  if (restored.length) {
    addWarning(second.warnings, opts, 'DATA_RESTORED', { fields: restored.join(', ') }, 'legacy');
    second.stats.bytes = byteLength(JSON.stringify(second.value));
    if (second.stats.bytes > opts.maxSaveBytes) {
      addError(second.errors, opts, 'STORAGE_EXCEEDED', { bytes: second.stats.bytes, limit: opts.maxSaveBytes });
    }
  }
  second.originalVersion = first.version;
  second.warnings = [...first.warnings, ...second.warnings];
  if (second.warnings.length > opts.maxWarnings) {
    const dropped = second.warnings.length - opts.maxWarnings;
    second.warnings = second.warnings.slice(0, opts.maxWarnings);
    addWarning(second.warnings, opts, 'WARNING_TRUNCATED', { count: dropped }, 'warnings');
  }
  return finish(second);
}

export function exportSave(input, options = {}) {
  const opts = resolveOptions(options);
  const checked = validateSave(input, options);
  const out = {
    ok: false, text: null, warnings: checked.warnings, errors: checked.errors,
    version: checked.version, stats: { ...checked.stats }
  };
  if (!checked.ok) return out;
  const envelope = {
    format: SAVE_FORMAT,
    envelopeVersion: ENVELOPE_VERSION,
    version: checked.version,
    exportedAt: opts.now || new Date().toISOString(),
    save: checked.value
  };
  let text;
  try { text = JSON.stringify(envelope); }
  catch { addError(out.errors, opts, 'CORRUPTED_STRUCTURE', {}, 'envelope'); return out; }
  const bytes = byteLength(text);
  out.stats.exportBytes = bytes;
  if (bytes > opts.maxExportBytes) {
    addError(out.errors, opts, 'STORAGE_EXCEEDED', { bytes, limit: opts.maxExportBytes });
    return finishEnvelope(out);
  }
  out.ok = true;
  out.text = text;
  return finishEnvelope(out);
}

function finishEnvelope(out) {
  out.ok = out.errors.length === 0;
  if (!out.ok) out.text = null;
  return out;
}

export function importSave(input, options = {}) {
  const opts = resolveOptions(options);
  const result = makeResult();
  result.envelope = null;
  const parsed = parseInput(input, opts, result);
  if (!parsed.ok) return finish(result);

  let data = parsed.value;
  // Só suspeita de envelope quando há marcador explícito: um campo de save chamado `save`
  // continua sendo dado comum e deve ser preservado, não recusado.
  if (isObj(data) && (hasOwn(data, 'format') || hasOwn(data, 'envelopeVersion'))) {
    if (data.format !== SAVE_FORMAT || !isObj(data.save)) {
      addError(result.errors, opts, 'ENVELOPE_INVALID', {}, 'format');
      return finish(result);
    }
    const ev = Number(data.envelopeVersion);
    result.envelope = {
      format: data.format,
      envelopeVersion: isNum(ev) ? ev : 0,
      exportedAt: data.exportedAt
    };
    if (isNum(ev) && ev > ENVELOPE_VERSION) {
      addWarning(result.warnings, opts, 'ENVELOPE_VERSION', { version: ev }, 'envelopeVersion');
    }
    data = data.save;
  }

  if (!isObj(data)) {
    addError(result.errors, opts, 'TYPE_INVALID', {}, 'save');
    return finish(result);
  }

  const ctx = { opts, warnings: result.warnings, quarantine: {}, nodes: 0, quarantined: 0 };
  const clone = cloneSafe(data, '', 0, ctx);
  if (!isObj(clone)) {
    addError(result.errors, opts, 'CORRUPTED_STRUCTURE', {}, '<root>');
    return finish(result);
  }
  result.stats.quarantined = ctx.quarantined;
  result.value = applyDomainChecks(clone, result, opts, ctx.quarantine);

  // Metadados de envelope não interpretados também são preservados.
  if (result.envelope) {
    const extra = {};
    for (const [k, v] of Object.entries(parsed.value)) {
      if (k !== 'format' && k !== 'envelopeVersion' && k !== 'exportedAt' && k !== 'save') extra[k] = v;
    }
    if (Object.keys(extra).length) {
      const legacy = isObj(result.value.legacy) ? result.value.legacy : (result.value.legacy = {});
      legacyBucket(legacy, '__envelope__').extra = extra;
      addWarning(result.warnings, opts, 'LEGACY_MERGED', {}, 'envelope');
    }
  }

  try { result.stats.bytes = byteLength(JSON.stringify(result.value)); } catch { result.stats.bytes = 0; }
  if (result.stats.bytes > opts.maxSaveBytes) {
    addError(result.errors, opts, 'STORAGE_EXCEEDED', { bytes: result.stats.bytes, limit: opts.maxSaveBytes });
  }
  return finish(result);
}

export function storageBudget(value, options = {}) {
  const opts = resolveOptions(options);
  let bytes = 0;
  try { bytes = byteLength(JSON.stringify(value)); } catch { bytes = 0; }
  const limit = opts.maxSaveBytes;
  const ratio = limit > 0 ? bytes / limit : 0;
  const level = ratio > 1 ? 'exceeded' : ratio >= 0.9 ? 'near' : 'ok';
  const warnings = [];
  if (level !== 'ok') {
    addWarning(warnings, opts, level === 'exceeded' ? 'STORAGE_EXCEEDED' : 'STORAGE_NEAR_LIMIT',
      { bytes, limit });
  }
  return {
    bytes, limit, remaining: Math.max(0, limit - bytes), ratio, level,
    ok: level !== 'exceeded', warnings
  };
}
