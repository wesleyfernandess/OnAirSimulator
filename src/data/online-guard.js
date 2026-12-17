// Fundação online do OnAirSimulator — contrato puro, offline-first.
//
// Regras deste arquivo:
//   * não importa nada, não toca DOM, não faz fetch e não lê localStorage;
//   * pode ser importado pelo jogo estático sem configuração online;
//   * o navegador monta SOMENTE a bancada e o contexto da partida. XP, dinheiro,
//     custo, estrelas, score e ranking são sempre recalculados pelo servidor;
//   * resultados locais/treinamento não viram ranking competitivo;
//   * validateImportedJson (#70) é opcional: injete-o em `options` quando o
//     módulo de validação de entradas estiver disponível.
//
// Este arquivo NÃO altera app.js, briefings.js, solutions.js nem graph.js.

export const ONLINE_GUARD_CONTRACT = 'onair.online.guard/1';
export const SUBMISSION_SCHEMA = 'submission/1';

export const LANG_CODES = Object.freeze(['pt', 'en', 'es']);
export const DEFAULT_LANG = 'pt';

export const MODES = Object.freeze(['campaign', 'sandbox', 'academy', 'sos']);
export const COMPETITIVE_MODE = 'campaign';
export const TRAINING_MODES = Object.freeze(['sandbox', 'academy', 'sos']);
export const DIFFICULTIES = Object.freeze(['facil', 'normal', 'profissional']);
export const DEFAULT_DIFFICULTY = 'normal';
export const DEFAULT_SEASON = 's1';
export const RESULT_SCOPES = Object.freeze(['local', 'competitive']);

// Campos que o cliente NUNCA deve enviar numa submissão oficial. O nome é
// normalizado (minúsculas, sem '-' nem '_') antes da comparação.
export const SERVER_AUTHORITY_FIELDS = Object.freeze([
  'stars', 'xp', 'money', 'level', 'score', 'cost', 'profit', 'budget',
  'ranking', 'position', 'result', 'status', 'verifiedat',
  'rewardsappliedat', 'rewards', 'userid', 'handle', 'displayname',
  'avatarkey', 'email', 'token', 'jwt', 'servicerole', 'secret', 'startedat'
]);

// Chaves aceitas no envelope. `state.*` cobre devices, cables e seus filhos.
export const ENVELOPE_KEYS = Object.freeze([
  'contract', 'schema', 'scope', 'phaseId', 'gameVersionId', 'seasonId',
  'mode', 'difficulty', 'clientSubmissionId', 'state', 'state.*'
]);

// Um save antigo pode conter chaves legadas arbitrárias; a integridade é
// preservada com `*` (o validador injetado ainda bloqueia chaves perigosas,
// controles, profundidade e tamanho excessivo).
export const LOCAL_SAVE_KEYS = Object.freeze(['*']);

export const BUILTIN_LIMITS = Object.freeze({
  maxDepth: 12,
  maxKeys: 300,
  maxItems: 1000,
  maxNodes: 5000,
  maxStringLength: 4096,
  maxBytes: 262144,
  maxDevices: 200,
  maxCables: 600
});

export const ERROR_MESSAGES = Object.freeze({
  MALFORMED_INPUT: Object.freeze({ pt: 'Entrada malformada.', en: 'Malformed input.', es: 'Entrada mal formada.' }),
  TOO_LARGE: Object.freeze({ pt: 'Dados muito grandes.', en: 'Data too large.', es: 'Datos demasiado grandes.' }),
  DEPTH_EXCEEDED: Object.freeze({ pt: 'Estrutura muito profunda.', en: 'Structure too deep.', es: 'Estructura demasiado profunda.' }),
  DANGEROUS_KEY: Object.freeze({ pt: 'Chave perigosa bloqueada.', en: 'Dangerous key blocked.', es: 'Clave peligrosa bloqueada.' }),
  VALIDATOR_REJECTED: Object.freeze({ pt: 'Validação de entrada recusou os dados.', en: 'Input validation rejected the data.', es: 'La validación de entrada rechazó los datos.' }),
  UNTRUSTED_FIELD: Object.freeze({ pt: 'Campo controlado pelo servidor rejeitado no cliente.', en: 'Server-controlled field rejected on the client.', es: 'Campo controlado por el servidor rechazado en el cliente.' }),
  ENVELOPE_TAMPERED: Object.freeze({ pt: 'Envelope alterado após a criação.', en: 'Envelope changed after creation.', es: 'Sobre modificado tras la creación.' }),
  CONTRACT_MISMATCH: Object.freeze({ pt: 'Contrato de submissão incompatível.', en: 'Incompatible submission contract.', es: 'Contrato de envío incompatible.' }),
  INVALID_CONFIG: Object.freeze({ pt: 'Configuração online inválida; o jogo segue offline.', en: 'Invalid online configuration; the game stays offline.', es: 'Configuración en línea inválida; el juego sigue sin conexión.' }),
  SECRET_LIKE_KEY: Object.freeze({ pt: 'Chave administrativa recusada no navegador.', en: 'Administrative key rejected in the browser.', es: 'Clave administrativa rechazada en el navegador.' }),
  INVALID_PHASE: Object.freeze({ pt: 'Fase inválida.', en: 'Invalid phase.', es: 'Fase no válida.' }),
  INVALID_VERSION: Object.freeze({ pt: 'Versão do jogo inválida.', en: 'Invalid game version.', es: 'Versión del juego no válida.' }),
  INVALID_SEASON: Object.freeze({ pt: 'Temporada inválida.', en: 'Invalid season.', es: 'Temporada no válida.' }),
  INVALID_MODE: Object.freeze({ pt: 'Modo inválido.', en: 'Invalid mode.', es: 'Modo no válido.' }),
  INVALID_DIFFICULTY: Object.freeze({ pt: 'Dificuldade inválida.', en: 'Invalid difficulty.', es: 'Dificultad no válida.' }),
  INVALID_SUBMISSION_ID: Object.freeze({ pt: 'Chave de idempotência inválida.', en: 'Invalid idempotency key.', es: 'Clave de idempotencia no válida.' }),
  INVALID_STATE: Object.freeze({ pt: 'Bancada inválida.', en: 'Invalid bench.', es: 'Bancada no válida.' }),
  SCOPE_MISMATCH: Object.freeze({ pt: 'Escopo de resultado incompatível.', en: 'Incompatible result scope.', es: 'Ámbito de resultado incompatible.' }),
  NON_COMPETITIVE_MODE: Object.freeze({ pt: 'Modo de treino não entra no ranking.', en: 'Training mode does not enter the ranking.', es: 'El modo de entrenamiento no entra en la clasificación.' }),
  RANKING_KEY_INVALID: Object.freeze({ pt: 'Chave de ranking inválida.', en: 'Invalid ranking key.', es: 'Clave de clasificación no válida.' }),
  SAVE_INVALID: Object.freeze({ pt: 'Save local inválido.', en: 'Invalid local save.', es: 'Partida guardada no válida.' })
});

const normLang = (lang) => (LANG_CODES.includes(lang) ? lang : DEFAULT_LANG);
export function errorMessage(code, lang = DEFAULT_LANG) {
  const e = ERROR_MESSAGES[code] || ERROR_MESSAGES.MALFORMED_INPUT;
  return e[normLang(lang)];
}
const fail = (code, lang, detail) => ({
  ok: false,
  code,
  message: errorMessage(code, lang),
  messages: { ...(ERROR_MESSAGES[code] || ERROR_MESSAGES.MALFORMED_INPUT) },
  ...(detail === undefined ? {} : { detail })
});
const pass = (value) => ({ ok: true, value });

const hasOwn = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const isRecord = (v) => v !== null && typeof v === 'object' && !Array.isArray(v) &&
  (Object.getPrototypeOf(v) === Object.prototype || Object.getPrototypeOf(v) === null);
const normalizeKey = (k) => String(k).toLowerCase().replace(/[-_]/g, '');
const DANGEROUS = new Set(['__proto__', 'constructor', 'prototype']);
const CONTROL_RE = /[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/;

const PHASE_RE = /^[a-z0-9][a-z0-9-]{1,63}$/;
const VERSION_RE = /^v?[0-9]+\.[0-9]+\.[0-9]+(-[a-zA-Z0-9.]+)?$/;
const SEASON_RE = /^[a-z0-9][a-z0-9-]{1,31}$/;
const SUBMISSION_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const ID_RE = /^[A-Za-z0-9._:-]{1,64}$/;

const keyMatches = (key, path, allowed) => {
  const list = allowed || ['*'];
  if (typeof list === 'function') return list(key, path) === true;
  return list.some((rule) => {
    const r = String(rule);
    if (r === '*' || r === key) return true;
    if (r.endsWith('.*')) {
      const prefix = r.slice(0, -1);
      return path.join('.').startsWith(prefix);
    }
    return false;
  });
};

// Validador embutido, usado apenas quando validateImportedJson não é injetado.
// Faz whitelist, copia para objeto novo e fail-closed; nunca mescla com o original.
function builtinValidate(input, allowedKeys, lang) {
  const ctx = { nodes: 0, keys: 0, seen: new WeakSet() };
  const walk = (value, path, depth) => {
    if (depth > BUILTIN_LIMITS.maxDepth) return fail('DEPTH_EXCEEDED', lang);
    if (++ctx.nodes > BUILTIN_LIMITS.maxNodes) return fail('TOO_LARGE', lang);
    if (typeof value === 'string') {
      if (value.length > BUILTIN_LIMITS.maxStringLength || CONTROL_RE.test(value)) return fail('TOO_LARGE', lang);
      return pass(value);
    }
    if (typeof value === 'number') return Number.isFinite(value) ? pass(value) : fail('MALFORMED_INPUT', lang);
    if (typeof value === 'boolean' || value === null) return pass(value);
    if (value === undefined || typeof value !== 'object') return fail('MALFORMED_INPUT', lang);
    if (ctx.seen.has(value)) return fail('MALFORMED_INPUT', lang);
    ctx.seen.add(value);
    if (Array.isArray(value)) {
      if (value.length > BUILTIN_LIMITS.maxItems) return fail('TOO_LARGE', lang);
      const out = [];
      for (let i = 0; i < value.length; i++) {
        if (!hasOwn(value, String(i))) return fail('MALFORMED_INPUT', lang);
        const r = walk(value[i], path.concat(String(i)), depth + 1);
        if (!r.ok) return r;
        out.push(r.value);
      }
      return pass(out);
    }
    if (!isRecord(value)) return fail('MALFORMED_INPUT', lang);
    const keys = Object.keys(value);
    if (keys.length > BUILTIN_LIMITS.maxKeys) return fail('TOO_LARGE', lang);
    ctx.keys += keys.length;
    if (ctx.keys > BUILTIN_LIMITS.maxKeys) return fail('TOO_LARGE', lang);
    const out = {};
    for (const key of keys) {
      if (DANGEROUS.has(key.toLowerCase())) return fail('DANGEROUS_KEY', lang);
      if (CONTROL_RE.test(key)) return fail('MALFORMED_INPUT', lang);
      if (!keyMatches(key, path.concat(key), allowedKeys)) return fail('MALFORMED_INPUT', lang);
      const r = walk(value[key], path.concat(key), depth + 1);
      if (!r.ok) return r;
      out[key] = r.value;
    }
    return pass(out);
  };
  return walk(input, [], 1);
}

function applyValidator(input, allowedKeys, lang, injected) {
  if (typeof injected === 'function') {
    let r;
    try {
      r = injected(input, { ...BUILTIN_LIMITS, allowedKeys, lang });
    } catch {
      return fail('VALIDATOR_REJECTED', lang, { sourceCode: 'THREW' });
    }
    if (!r || typeof r !== 'object' || r.ok !== true) {
      return fail('VALIDATOR_REJECTED', lang, { sourceCode: (r && r.code) || 'UNKNOWN' });
    }
    return pass(r.value);
  }
  return builtinValidate(input, allowedKeys, lang);
}

// Procura qualquer campo de autoridade, inclusive aninhado na bancada.
function findUntrustedField(value, path = [], depth = 0) {
  if (depth > BUILTIN_LIMITS.maxDepth || value === null || typeof value !== 'object') return null;
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i++) {
      const found = findUntrustedField(value[i], path.concat(String(i)), depth + 1);
      if (found) return found;
    }
    return null;
  }
  for (const key of Object.keys(value)) {
    if (SERVER_AUTHORITY_FIELDS.includes(normalizeKey(key))) return path.concat(key).join('.');
    if (value[key] && typeof value[key] === 'object') {
      const found = findUntrustedField(value[key], path.concat(key), depth + 1);
      if (found) return found;
    }
  }
  return null;
}

function normalizeState(raw, lang) {
  if (!isRecord(raw)) return fail('INVALID_STATE', lang);
  const devices = raw.devices;
  const cables = raw.cables;
  if (!Array.isArray(devices) || !Array.isArray(cables)) return fail('INVALID_STATE', lang);
  if (devices.length > BUILTIN_LIMITS.maxDevices || cables.length > BUILTIN_LIMITS.maxCables) {
    return fail('TOO_LARGE', lang);
  }
  const outDevices = [];
  for (const d of devices) {
    if (!isRecord(d) || typeof d.uid !== 'string' || typeof d.type !== 'string' ||
        d.uid.length < 1 || d.uid.length > 64 || d.type.length < 1 || d.type.length > 64 ||
        (d.x !== undefined && !Number.isFinite(d.x)) || (d.y !== undefined && !Number.isFinite(d.y))) {
      return fail('INVALID_STATE', lang);
    }
    const item = { uid: d.uid, type: d.type };
    if (d.x !== undefined) item.x = d.x;
    if (d.y !== undefined) item.y = d.y;
    outDevices.push(item);
  }
  const outCables = [];
  for (const c of cables) {
    if (!isRecord(c) || !isRecord(c.from) || !isRecord(c.to) || typeof c.type !== 'string' ||
        c.type.length < 1 || c.type.length > 32 ||
        typeof c.from.uid !== 'string' || typeof c.from.port !== 'string' ||
        typeof c.to.uid !== 'string' || typeof c.to.port !== 'string' ||
        [c.from.uid, c.from.port, c.to.uid, c.to.port].some((s) => s.length < 1 || s.length > 64)) {
      return fail('INVALID_STATE', lang);
    }
    outCables.push({
      from: { uid: c.from.uid, port: c.from.port },
      to: { uid: c.to.uid, port: c.to.port },
      type: c.type
    });
  }
  return pass({ devices: outDevices, cables: outCables });
}

export function createRankingKey(input, options = {}) {
  const lang = normLang(options.lang);
  try {
    if (!isRecord(input)) return fail('RANKING_KEY_INVALID', lang);
    const mode = input.mode == null ? COMPETITIVE_MODE : input.mode;
    if (mode !== COMPETITIVE_MODE) return fail('NON_COMPETITIVE_MODE', lang);
    const seasonId = input.seasonId == null ? DEFAULT_SEASON : input.seasonId;
    const difficulty = input.difficulty == null ? DEFAULT_DIFFICULTY : input.difficulty;
    if (typeof seasonId !== 'string' || !SEASON_RE.test(seasonId)) return fail('INVALID_SEASON', lang);
    if (typeof input.phaseId !== 'string' || !PHASE_RE.test(input.phaseId)) return fail('INVALID_PHASE', lang);
    if (!MODES.includes(mode)) return fail('INVALID_MODE', lang);
    if (!DIFFICULTIES.includes(difficulty)) return fail('INVALID_DIFFICULTY', lang);
    if (typeof input.gameVersionId !== 'string' || !VERSION_RE.test(input.gameVersionId)) {
      return fail('INVALID_VERSION', lang);
    }
    return pass([seasonId, input.phaseId, mode, difficulty, input.gameVersionId].join('|'));
  } catch {
    return fail('RANKING_KEY_INVALID', lang);
  }
}

export function parseRankingKey(key, options = {}) {
  const lang = normLang(options.lang);
  if (typeof key !== 'string') return fail('RANKING_KEY_INVALID', lang);
  const parts = key.split('|');
  if (parts.length !== 5) return fail('RANKING_KEY_INVALID', lang);
  const [seasonId, phaseId, mode, difficulty, gameVersionId] = parts;
  const check = createRankingKey({ seasonId, phaseId, mode, difficulty, gameVersionId }, { lang });
  if (!check.ok) return check;
  return pass({ seasonId, phaseId, mode, difficulty, gameVersionId });
}

// Envelope oficial: só montagem, contexto e idempotência. Padrão é local —
// competitividade precisa ser pedida explicitamente e passar por todas as checagens.
export function createSubmissionEnvelope(input, options = {}) {
  const lang = normLang(options.lang);
  try {
    if (!isRecord(input)) return fail('MALFORMED_INPUT', lang);
    const untrusted = findUntrustedField(input);
    if (untrusted) return fail('UNTRUSTED_FIELD', lang, { field: untrusted });
    const checked = applyValidator(input, ENVELOPE_KEYS, lang, options.validateImportedJson);
    if (!checked.ok) return checked;
    const raw = checked.value;
    const scope = raw.scope == null ? 'local' : raw.scope;
    if (!RESULT_SCOPES.includes(scope)) return fail('SCOPE_MISMATCH', lang);
    const mode = raw.mode == null ? COMPETITIVE_MODE : raw.mode;
    if (!MODES.includes(mode)) return fail('INVALID_MODE', lang);
    const difficulty = raw.difficulty == null ? DEFAULT_DIFFICULTY : raw.difficulty;
    if (!DIFFICULTIES.includes(difficulty)) return fail('INVALID_DIFFICULTY', lang);
    if (typeof raw.phaseId !== 'string' || !PHASE_RE.test(raw.phaseId)) return fail('INVALID_PHASE', lang);
    if (typeof raw.gameVersionId !== 'string' || !VERSION_RE.test(raw.gameVersionId)) {
      return fail('INVALID_VERSION', lang);
    }
    const state = normalizeState(raw.state, lang);
    if (!state.ok) return state;

    let seasonId = null;
    let clientSubmissionId = null;
    let rankingKey = null;
    if (scope === 'competitive') {
      if (mode !== COMPETITIVE_MODE) return fail('NON_COMPETITIVE_MODE', lang);
      if (typeof raw.seasonId !== 'string' || !SEASON_RE.test(raw.seasonId)) return fail('INVALID_SEASON', lang);
      if (typeof raw.clientSubmissionId !== 'string' || !SUBMISSION_RE.test(raw.clientSubmissionId)) {
        return fail('INVALID_SUBMISSION_ID', lang);
      }
      const key = createRankingKey({
        seasonId: raw.seasonId, phaseId: raw.phaseId, mode, difficulty, gameVersionId: raw.gameVersionId
      }, { lang });
      if (!key.ok) return key;
      seasonId = raw.seasonId;
      clientSubmissionId = raw.clientSubmissionId;
      rankingKey = key.value;
    } else {
      // Modo local nunca herda contexto de ranking, mesmo que o chamador tente enviá-lo.
      // `null` é o valor canônico de "sem ranking"; valores presentes são validados.
      if (raw.seasonId != null && (typeof raw.seasonId !== 'string' || !SEASON_RE.test(raw.seasonId))) {
        return fail('INVALID_SEASON', lang);
      }
      if (raw.clientSubmissionId != null &&
          (typeof raw.clientSubmissionId !== 'string' || !SUBMISSION_RE.test(raw.clientSubmissionId))) {
        return fail('INVALID_SUBMISSION_ID', lang);
      }
    }

    return pass({
      contract: ONLINE_GUARD_CONTRACT,
      schema: SUBMISSION_SCHEMA,
      scope,
      phaseId: raw.phaseId,
      gameVersionId: raw.gameVersionId,
      mode,
      difficulty,
      seasonId,
      clientSubmissionId,
      state: state.value,
      rankingKey
    });
  } catch {
    return fail('MALFORMED_INPUT', lang);
  }
}

// Verificação de autoridade: o envelope recebido deve ser idêntico ao envelope
// canônico reconstruído a partir dos campos permitidos. Qualquer campo de
// resultado, timestamp ou identidade do servidor é recusado.
export function validateAuthority(envelope, options = {}) {
  const lang = normLang(options.lang);
  try {
    if (!isRecord(envelope)) return fail('MALFORMED_INPUT', lang);
    if (envelope.contract !== ONLINE_GUARD_CONTRACT || envelope.schema !== SUBMISSION_SCHEMA) {
      return fail('CONTRACT_MISMATCH', lang);
    }
    const untrusted = findUntrustedField(envelope);
    if (untrusted) return fail('UNTRUSTED_FIELD', lang, { field: untrusted });
    const checked = applyValidator(envelope, [...ENVELOPE_KEYS, 'rankingKey'], lang, options.validateImportedJson);
    if (!checked.ok) return checked;
    const raw = checked.value;
    const canonical = createSubmissionEnvelope({
      scope: raw.scope, phaseId: raw.phaseId, gameVersionId: raw.gameVersionId,
      mode: raw.mode, difficulty: raw.difficulty, seasonId: raw.seasonId,
      clientSubmissionId: raw.clientSubmissionId, state: raw.state
    }, { lang, validateImportedJson: options.validateImportedJson });
    if (!canonical.ok) return canonical;
    if (JSON.stringify(canonical.value) !== JSON.stringify(raw)) {
      return fail('ENVELOPE_TAMPERED', lang);
    }
    return pass({
      envelope: canonical.value,
      authority: 'server',
      clientMaySend: ['state', 'phaseId', 'gameVersionId', 'mode', 'difficulty', 'scope', 'seasonId', 'clientSubmissionId'],
      serverComputes: [...SERVER_AUTHORITY_FIELDS]
    });
  } catch {
    return fail('MALFORMED_INPUT', lang);
  }
}

// Separa resultado local/treinamento de resultado competitivo. Nunca promove
// sandbox/academy/sos ao ranking, mesmo se o chamador pedir `competitive`.
export function classifyResult(input, options = {}) {
  const lang = normLang(options.lang);
  try {
    if (!isRecord(input)) return fail('MALFORMED_INPUT', lang);
    const mode = input.mode == null ? COMPETITIVE_MODE : input.mode;
    if (!MODES.includes(mode)) return fail('INVALID_MODE', lang);
    const difficulty = input.difficulty == null ? DEFAULT_DIFFICULTY : input.difficulty;
    if (!DIFFICULTIES.includes(difficulty)) return fail('INVALID_DIFFICULTY', lang);
    const scope = input.scope == null ? 'local' : input.scope;
    if (!RESULT_SCOPES.includes(scope)) return fail('SCOPE_MISMATCH', lang);
    if (scope === 'competitive') {
      if (mode !== COMPETITIVE_MODE) return fail('NON_COMPETITIVE_MODE', lang);
      const key = createRankingKey({ ...input, mode, difficulty }, { lang });
      if (!key.ok) return key;
      return pass({
        scope: 'competitive', competitive: true, mode, difficulty,
        rankingKey: key.value, authority: 'server', requiresOnline: true
      });
    }
    return pass({
      scope: 'local', competitive: false, mode, difficulty,
      rankingKey: null, authority: 'local', requiresOnline: false
    });
  } catch {
    return fail('MALFORMED_INPUT', lang);
  }
}

// Preserva saves offline antigos sem exigir configuração online e sem apagar
// chaves legadas. O objeto original nunca é mutado.
export function preserveLocalSave(save, options = {}) {
  const lang = normLang(options.lang);
  try {
    if (!isRecord(save)) return fail('SAVE_INVALID', lang);
    const checked = applyValidator(save, LOCAL_SAVE_KEYS, lang, options.validateImportedJson);
    if (!checked.ok) return checked;
    return pass({
      save: checked.value,
      scope: 'local',
      rankingKey: null,
      requiresOnline: false,
      online: null
    });
  } catch {
    return fail('SAVE_INVALID', lang);
  }
}

// Decisão de runtime: ausência de configuração é um estado normal, não erro.
export function resolveRuntimeMode(config, options = {}) {
  const lang = normLang(options.lang);
  if (config == null) return pass({ mode: 'offline', reason: 'no-config', requiresOnline: false });
  if (!isRecord(config)) return fail('INVALID_CONFIG', lang);
  const url = config.url == null ? '' : config.url;
  const publicKey = config.publicKey == null ? '' : config.publicKey;
  if (typeof url !== 'string' || typeof publicKey !== 'string') return fail('INVALID_CONFIG', lang);
  if (/service_role|sb_secret|sbp_|eyj[A-Za-z0-9_-]{20,}/i.test(publicKey)) {
    return fail('SECRET_LIKE_KEY', lang);
  }
  const validUrl = /^https:\/\/[^\s<>]+$/i.test(url) ||
    /^http:\/\/(localhost|127\.0\.0\.1)(:\d{2,5})?\/?$/i.test(url);
  if (!validUrl || url.includes('<>') || publicKey.trim() === '') {
    return pass({ mode: 'offline', reason: 'incomplete-config', requiresOnline: false });
  }
  return pass({ mode: 'online', reason: 'configured', requiresOnline: true });
}

export function describeContract() {
  return {
    contract: ONLINE_GUARD_CONTRACT,
    submissionSchema: SUBMISSION_SCHEMA,
    modes: [...MODES],
    trainingModes: [...TRAINING_MODES],
    competitiveMode: COMPETITIVE_MODE,
    difficulties: [...DIFFICULTIES],
    scopes: [...RESULT_SCOPES],
    requiresOnline: false,
    authority: 'server',
    serverComputes: [...SERVER_AUTHORITY_FIELDS],
    optionalValidator: 'validateImportedJson (#70) via options.validateImportedJson'
  };
}

// Fábrica opcional: permite ligar o validador do #70 uma vez e reusar os métodos.
export function createOnlineGuard(options = {}) {
  const base = { lang: options.lang, validateImportedJson: options.validateImportedJson };
  const withBase = (extra = {}) => ({ ...base, ...extra });
  return Object.freeze({
    contract: ONLINE_GUARD_CONTRACT,
    resolveRuntimeMode: (config, extra) => resolveRuntimeMode(config, withBase(extra)),
    createSubmissionEnvelope: (input, extra) => createSubmissionEnvelope(input, withBase(extra)),
    validateAuthority: (envelope, extra) => validateAuthority(envelope, withBase(extra)),
    createRankingKey: (input, extra) => createRankingKey(input, withBase(extra)),
    parseRankingKey: (key, extra) => parseRankingKey(key, withBase(extra)),
    classifyResult: (input, extra) => classifyResult(input, withBase(extra)),
    preserveLocalSave: (save, extra) => preserveLocalSave(save, withBase(extra)),
    errorMessage: (code, lang) => errorMessage(code, normLang(lang == null ? options.lang : lang)),
    describeContract
  });
}
