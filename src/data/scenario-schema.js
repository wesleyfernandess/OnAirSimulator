// P6 — editor declarativo de fases. Schema puro: nenhum código JS é executado,
// nenhuma função é aceita e nenhuma fase/careira é alterada por importar este módulo.
//
// CONTRATO
//  validateScenario(scenario) -> { ok, errors, scenario }  (cópia sanitizada ou null)
//  toBriefing(scenario)        -> briefing no formato de src/engine/graph.js (lança se inválido)
//  fromBriefing(phase, opts)   -> cenário editável a partir de uma fase real + referência
//  materializeReference(ref)   -> state da bancada para evaluate/stars/findProblem
//  scenarioFromJson(text)      -> validateScenario(JSON.parse(text)) sem exceções de sintaxe
//
// Referências e alternativas são ESTADOS SERIALIZÁVEIS ({ devices, cables }), nunca
// funções: o editor exporta/importa JSON e o motor recebe o mesmo state de sempre.

import { CATALOG } from './equipment.js';
import { PORTS } from './ports.js';
import { ROLES } from './roles.js';
import { BRIEFINGS, DEFAULT_DIFFICULTY, DIFFICULTIES } from './briefings.js';
import { REFERENCES, ALTERNATIVES } from './solutions.js';

export const SCHEMA_VERSION = 1;

const ID_RE = /^[a-z0-9][a-z0-9-]{1,63}$/;
const UID_RE = /^[a-z0-9][a-z0-9_#.-]{0,63}$/;
const SAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
// String não pode carregar código: o cenário é dado, nunca programa.
const CODE_PATTERNS = [
  /\bfunction\s*[\w(]/i,
  /=>/,
  /\beval\s*\(/i,
  /\bnew\s+Function\s*\(/i,
  /\b(?:window|document|globalThis|localStorage|sessionStorage|fetch|XMLHttpRequest|importScripts)\s*[.[]/i,
  /\b(?:setTimeout|setInterval)\s*\(/i,
  /<script\b/i,
  /javascript:/i,
  /\bon(?:click|error|load|mouseover)\s*=/i,
  /`[^`]*\$\{/,
];
const CHECK_TYPES = new Set(['reach', 'count', 'perRole', 'allActive', 'monitor', 'budget', 'fed', 'via', 'shows', 'through', 'channel']);
const DIFFICULTY_IDS = new Set(DIFFICULTIES.map((d) => d.id));
const isObject = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
const isPlain = (v) => isObject(v) && Object.getPrototypeOf(v) === Object.prototype;
const text = (v, fallback = '') => (typeof v === 'string' && v.trim() ? v.trim() : fallback);
const number = (v, fallback = NaN) => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);
const clone = (v) => JSON.parse(JSON.stringify(v));
const unique = (list) => [...new Set(list)];

// Recusa funções, símbolos, bigint, undefined, NaN, protótipos e getters antes
// de qualquer validação de conteúdo. Nunca usamos JSON.parse reviver com código.
function sanitize(value, path, errors) {
  if (value === null) return null;
  const type = typeof value;
  if (type === 'string') {
    const bad = CODE_PATTERNS.find((re) => re.test(value));
    if (bad) errors.push(`${path}: texto contém código/programação (${String(bad)}).`);
    if (value.length > 20000) errors.push(`${path}: texto muito longo.`);
    return value;
  }
  if (type === 'number') {
    if (!Number.isFinite(value)) errors.push(`${path}: número inválido.`);
    return value;
  }
  if (type === 'boolean') return value;
  if (type !== 'object') {
    errors.push(`${path}: tipo não serializável (${type}).`);
    return null;
  }
  if (Array.isArray(value)) {
    if (value.length > 1000) errors.push(`${path}: lista muito grande.`);
    return value.map((item, i) => sanitize(item, `${path}[${i}]`, errors));
  }
  if (!isPlain(value)) {
    errors.push(`${path}: objeto com protótipo/proxy não é permitido.`);
    return null;
  }
  const out = {};
  for (const key of Object.keys(value)) {
    if (SAFE_KEYS.has(key)) {
      errors.push(`${path}.${key}: chave de protótipo proibida.`);
      continue;
    }
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (descriptor.get || descriptor.set) {
      errors.push(`${path}.${key}: getters/setters não são permitidos.`);
      continue;
    }
    out[key] = sanitize(descriptor.value, `${path}.${key}`, errors);
  }
  return out;
}

function validateRequirement(req, path, errors) {
  if (!isObject(req)) { errors.push(`${path}: requisito deve ser objeto.`); return; }
  if (!ID_RE.test(String(req.id ?? ''))) errors.push(`${path}.id: identificador inválido.`);
  if (!text(req.label)) errors.push(`${path}.label: obrigatório.`);
  const k = req.check;
  if (!isPlain(k)) { errors.push(`${path}.check: objeto simples obrigatório.`); return; }
  if (!CHECK_TYPES.has(k.type)) { errors.push(`${path}.check.type: check desconhecido (${String(k.type)}).`); return; }
  // `allActive`/`budget` não usam role; `monitor` e `channel` têm role opcional.
  if (!['allActive', 'budget', 'monitor', 'channel'].includes(k.type) && !text(k.role)) errors.push(`${path}.check.role: obrigatório.`);
  if (k.role != null && !ROLES[k.role]) errors.push(`${path}.check.role: role não documentada (${String(k.role)}).`);
  if (k.per != null && !ROLES[k.per]) errors.push(`${path}.check.per: role não documentada (${String(k.per)}).`);
  if (k.via != null && !ROLES[k.via] && !CATALOG[k.via]) errors.push(`${path}.check.via: role/equipamento desconhecido (${String(k.via)}).`);
  if (k.source != null && !ROLES[k.source]) errors.push(`${path}.check.source: role não documentada (${String(k.source)}).`);
  if (k.cable != null && !PORTS[k.cable]) errors.push(`${path}.check.cable: tipo de cabo desconhecido (${String(k.cable)}).`);
  if (k.min != null && !(Number.isInteger(number(k.min, NaN)) && number(k.min, 0) >= 1 && number(k.min, 0) <= 100)) {
    errors.push(`${path}.check.min: inteiro entre 1 e 100.`);
  }
  if (k.type === 'channel' && !(Number.isInteger(number(k.from, NaN)) && Number.isInteger(number(k.to, NaN)))) {
    errors.push(`${path}.check.from/to: índices inteiros obrigatórios.`);
  }
  if (k.type === 'budget' && Object.keys(k).some((key) => !['type'].includes(key))) {
    errors.push(`${path}.check: budget não aceita parâmetros.`);
  }
}

// Estado serializável da bancada. Cabos só ligam saída -> entrada do mesmo tipo,
// uma ligação por porta — as mesmas regras documentadas de engine/graph.js.
export function validateReferenceState(reference, path, errors) {
  if (!isPlain(reference)) { errors.push(`${path}: referência deve ser objeto simples.`); return false; }
  if (!Array.isArray(reference.devices) || reference.devices.length < 1 || reference.devices.length > 400) {
    errors.push(`${path}.devices: lista de 1 a 400 equipamentos.`);
    return false;
  }
  if (!Array.isArray(reference.cables) || reference.cables.length > 800) {
    errors.push(`${path}.cables: lista de cabos inválida.`);
    return false;
  }
  const byUid = new Map();
  for (const [i, device] of reference.devices.entries()) {
    const p = `${path}.devices[${i}]`;
    if (!isPlain(device)) { errors.push(`${p}: objeto simples obrigatório.`); continue; }
    if (!UID_RE.test(String(device.uid ?? ''))) errors.push(`${p}.uid: identificador inválido.`);
    if (!CATALOG[device.type]) errors.push(`${p}.type: equipamento não existe no catálogo (${String(device.type)}).`);
    if (byUid.has(device.uid)) errors.push(`${p}.uid: duplicado (${String(device.uid)}).`);
    byUid.set(device.uid, device.type);
    for (const axis of ['x', 'y']) {
      if (device[axis] != null && !Number.isFinite(number(device[axis], NaN))) errors.push(`${p}.${axis}: coordenada inválida.`);
    }
  }
  const busy = new Set();
  for (const [i, cable] of reference.cables.entries()) {
    const p = `${path}.cables[${i}]`;
    if (!isPlain(cable)) { errors.push(`${p}: objeto simples obrigatório.`); continue; }
    if (cable.id != null && !UID_RE.test(String(cable.id))) errors.push(`${p}.id: identificador inválido.`);
    if (!PORTS[cable.type]) { errors.push(`${p}.type: cabo desconhecido.`); continue; }
    for (const end of ['from', 'to']) {
      const ref = cable[end];
      if (!isPlain(ref) || !UID_RE.test(String(ref.uid ?? '')) || typeof ref.port !== 'string') {
        errors.push(`${p}.${end}: referência de porta inválida.`);
        continue;
      }
      const type = byUid.get(ref.uid);
      const port = type && CATALOG[type]?.ports.find((x) => x.id === ref.port);
      if (!port) { errors.push(`${p}.${end}: porta inexistente (${String(ref.uid)}:${String(ref.port)}).`); continue; }
      const expected = end === 'from' ? 'out' : 'in';
      if (port.dir !== expected) errors.push(`${p}.${end}: porta ${expected === 'out' ? 'de saída' : 'de entrada'} obrigatória.`);
      if (port.type !== cable.type) errors.push(`${p}.${end}: tipo da porta (${port.type}) ≠ cabo (${cable.type}).`);
      const key = `${ref.uid}:${ref.port}`;
      if (busy.has(key)) errors.push(`${p}.${end}: porta já ocupada (${key}).`);
      busy.add(key);
    }
  }
  return true;
}

export function materializeReference(reference) {
  const source = isPlain(reference) ? reference : {};
  return {
    devices: (Array.isArray(source.devices) ? source.devices : []).map((d, i) => ({
      uid: d.uid, type: d.type, x: number(d.x, 24 + (i % 6) * 180), y: number(d.y, 24 + Math.floor(i / 6) * 170),
    })),
    cables: (Array.isArray(source.cables) ? source.cables : []).map((c, i) => ({
      id: text(c.id, `r${i}`), from: { uid: c.from.uid, port: c.from.port },
      to: { uid: c.to.uid, port: c.to.port }, type: c.type,
    })),
    seq: (Array.isArray(source.devices) ? source.devices.length : 0),
    mistakes: 0,
    mistakeLog: [],
    routes: isPlain(source.routes) ? clone(source.routes) : {},
    selected: isPlain(source.selected) ? clone(source.selected) : {},
  };
}

export function validateScenario(scenario) {
  const errors = [];
  if (!isPlain(scenario)) return { ok: false, errors: ['scenario: objeto simples obrigatório.'], scenario: null };
  const clean = sanitize(scenario, 'scenario', errors);
  if (errors.length) return { ok: false, errors, scenario: null };

  if (clean.schemaVersion !== SCHEMA_VERSION) errors.push(`schemaVersion: esperado ${SCHEMA_VERSION}.`);
  if (!ID_RE.test(String(clean.id ?? ''))) errors.push('id: Use letras minúsculas, números e hífens (2 a 64 caracteres).');
  for (const field of ['title', 'client', 'summary', 'location']) {
    if (!text(clean[field])) errors.push(`${field}: obrigatório.`);
    if (text(clean[field]).length > 2000) errors.push(`${field}: muito longo.`);
  }
  if (!Array.isArray(clean.allowedEquipment) || clean.allowedEquipment.length < 1) errors.push('allowedEquipment: pelo menos 1 equipamento.');
  else clean.allowedEquipment.forEach((type, i) => {
    if (!CATALOG[type]) errors.push(`allowedEquipment[${i}]: equipamento desconhecido (${String(type)}).`);
  });
  if (unique(clean.allowedEquipment || []).length !== (clean.allowedEquipment || []).length) errors.push('allowedEquipment: itens duplicados.');

  if (!Array.isArray(clean.requirements) || clean.requirements.length < 1 || clean.requirements.length > 80) errors.push('requirements: de 1 a 80 requisitos.');
  else {
    const ids = new Set();
    clean.requirements.forEach((req, i) => {
      validateRequirement(req, `requirements[${i}]`, errors);
      if (ids.has(req?.id)) errors.push(`requirements[${i}].id: duplicado.`);
      ids.add(req?.id);
    });
  }

  const budget = number(clean.budget, NaN);
  if (!Number.isFinite(budget) || budget <= 0 || budget > 1e9) errors.push('budget: número positivo obrigatório.');
  if (!DIFFICULTY_IDS.has(clean.difficulty)) errors.push('difficulty: Use facilito/normal/profissional conforme DIFFICULTIES.');

  if (clean.venue != null) {
    if (!Array.isArray(clean.venue)) errors.push('venue: lista de equipamentos fixos.');
    else clean.venue.forEach((type, i) => { if (!CATALOG[type]) errors.push(`venue[${i}]: equipamento desconhecido.`); });
  }
  if (clean.minLevel != null && !(Number.isInteger(number(clean.minLevel, NaN)) && number(clean.minLevel, 0) >= 1)) errors.push('minLevel: inteiro positivo.');

  if (!Array.isArray(clean.events)) errors.push('events: roteiro (lista de linhas) obrigatório.');
  else clean.events.forEach((row, i) => {
    if (!Array.isArray(row) || row.length !== 3 || !row.every((cell) => typeof cell === 'string')) errors.push(`events[${i}]: use [horário, título, descrição].`);
  });
  if (!Array.isArray(clean.failures)) errors.push('failures: lista de imprevistos obrigatória.');
  else clean.failures.forEach((f, i) => {
    if (!isPlain(f) || !text(f.label)) errors.push(`failures[${i}].label: obrigatório.`);
    if (f.id != null && !ID_RE.test(String(f.id))) errors.push(`failures[${i}].id: inválido.`);
  });

  if (!isPlain(clean.reference)) errors.push('reference: estado serializável obrigatório.');
  else validateReferenceState(clean.reference, 'reference', errors);
  if (!Array.isArray(clean.alternatives)) errors.push('alternatives: lista obrigatória (pode ser vazia).');
  else clean.alternatives.forEach((alt, i) => {
    if (!isPlain(alt) || !ID_RE.test(String(alt.id ?? '')) || !text(alt.label)) errors.push(`alternatives[${i}]: id e label obrigatórios.`);
    if (!isPlain(alt?.state)) errors.push(`alternatives[${i}].state: estado serializável obrigatório.`);
    else validateReferenceState(alt.state, `alternatives[${i}].state`, errors);
  });

  const a = clean.assessment;
  if (!isPlain(a)) errors.push('assessment: objeto obrigatório.');
  else {
    const eff = number(a.efficiency, NaN);
    if (!Number.isFinite(eff) || eff < 0.5 || eff > 3) errors.push('assessment.efficiency: entre 0.5 e 3.');
    if (!Number.isInteger(number(a.mistakes, NaN)) || number(a.mistakes, -1) < 0 || number(a.mistakes, 0) > 20) errors.push('assessment.mistakes: inteiro entre 0 e 20.');
    if (!Number.isFinite(number(a.passScore, NaN)) || number(a.passScore, -1) < 0 || number(a.passScore, 0) > 100) errors.push('assessment.passScore: entre 0 e 100.');
    if (!Array.isArray(a.competencies) || a.competencies.some((c) => !ROLES[c])) errors.push('assessment.competencies: roles documentadas.');
  }
  return errors.length ? { ok: false, errors, scenario: null } : { ok: true, errors: [], scenario: clean };
}

export function scenarioFromJson(text) {
  try {
    return validateScenario(JSON.parse(String(text)));
  } catch (err) {
    return { ok: false, errors: [`JSON inválido: ${err.message}`], scenario: null };
  }
}

export function toBriefing(scenario) {
  const result = validateScenario(scenario);
  if (!result.ok) throw new Error(`Cenário inválido: ${result.errors.join(' | ')}`);
  const s = result.scenario;
  return {
    id: s.id,
    title: s.title,
    chapter: text(s.chapter, 'Cenários personalizados'),
    client: s.client,
    summary: s.summary,
    location: s.location,
    minLevel: s.minLevel ?? 1,
    budget: s.budget,
    stars: { efficiency: s.assessment.efficiency, mistakes: s.assessment.mistakes },
    venue: Array.isArray(s.venue) ? [...s.venue] : undefined,
    rundown: clone(s.events),
    notes: [
      `Local: ${s.location}`,
      `Dificuldade: ${s.difficulty}`,
      ...clone(s.failures).map((f) => `${f.label}: ${text(f.detail, 'imprevisto')}`),
    ],
    requirements: clone(s.requirements),
    custom: true,
    schemaVersion: SCHEMA_VERSION,
  };
}

const stateToReference = (state) => {
  const source = isPlain(state) ? state : {};
  return {
    devices: (Array.isArray(source.devices) ? source.devices : []).map((d) => ({
      uid: d.uid, type: d.type, x: number(d.x, 0), y: number(d.y, 0),
    })),
    cables: (Array.isArray(source.cables) ? source.cables : []).map((c) => ({
      id: text(c.id, 'r'), from: clone(c.from), to: clone(c.to), type: c.type,
    })),
    routes: isPlain(source.routes) ? clone(source.routes) : {},
    selected: isPlain(source.selected) ? clone(source.selected) : {},
  };
};

// Converte uma fase real (BRIEFINGS) em cenário editável. A solução de referência
// vem de solutions.js; nada é escrito em localStorage ou na carreira.
export function fromBriefing(phase, options = {}) {
  if (!isPlain(phase) || !text(phase.id)) throw new Error('fromBriefing: fase inválida.');
  const references = options.references ?? REFERENCES;
  const alternatives = options.alternatives ?? ALTERNATIVES;
  const ref = references?.[phase.id];
  const solution = typeof ref === 'function' ? ref() : ref;
  if (!isPlain(solution) || !Array.isArray(solution.devices)) {
    throw new Error(`fromBriefing: sem referência serializável para ${phase.id}.`);
  }
  const alt = alternatives?.[phase.id];
  const altSolution = typeof alt === 'function' ? alt() : alt;
  const altState = isPlain(altSolution) && Array.isArray(altSolution.devices) ? stateToReference(altSolution) : null;
  // Alternativa com porta ocupada/inválida não é propagada para o editor: o
  // schema só publica montagens serializáveis e jogáveis (caso de f18/f19).
  const altErrors = [];
  if (altState) validateReferenceState(altState, 'alternatives[0].state', altErrors);
  const requirements = clone(Array.isArray(phase.requirements) ? phase.requirements : []);
  const allowed = unique([
    ...solution.devices.map((d) => d.type),
    ...(Array.isArray(phase.venue) ? phase.venue : []),
  ]).filter((type) => CATALOG[type]);
  return {
    schemaVersion: SCHEMA_VERSION,
    id: String(phase.id),
    title: text(phase.title, String(phase.id)),
    chapter: text(phase.chapter, 'Cenários personalizados'),
    client: text(phase.client, 'Cliente do evento'),
    minLevel: Math.max(1, Math.floor(number(phase.minLevel, 1))),
    summary: text(phase.summary, 'Evento ao vivo.'),
    location: text(options.location ?? phase.location, phase.venue?.length ? `Local com ${phase.venue.join(', ')}` : 'Local do evento'),
    budget: number(phase.budget, 1000),
    difficulty: DEFAULT_DIFFICULTY,
    venue: Array.isArray(phase.venue) ? [...phase.venue] : [],
    allowedEquipment: allowed,
    requirements,
    events: clone(Array.isArray(phase.rundown) ? phase.rundown : []),
    failures: clone(Array.isArray(phase.failures) ? phase.failures : []),
    reference: stateToReference(solution),
    alternatives: altState && altErrors.length === 0
      ? [{ id: `${phase.id}-alt`, label: 'Montagem alternativa', state: altState }] : [],
    assessment: {
      efficiency: number(phase.stars?.efficiency, 1.05),
      mistakes: Math.max(0, Math.floor(number(phase.stars?.mistakes, 0))),
      passScore: 70,
      competencies: unique(requirements.map((r) => r.check?.role).filter((role) => role && ROLES[role])),
    },
  };
}

// Fase de exemplo para montar o editor sem depender de índice/HTML da raiz.
export function sampleScenario() {
  const phase = BRIEFINGS.find((p) => p.id === 'f1-forum') || BRIEFINGS[0];
  return fromBriefing(phase);
}
