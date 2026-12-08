// Planejamento técnico como MÓDULO PURO ISOLADO.
// Origem: eddy/homologacao-expansao (venues.js + limits de graph.js), adaptado à main.
// Regras: sem DOM, sem 3D, sem segundo motor, sem catálogo paralelo.
// Equipamentos e portas vêm SEMPRE dos dados oficiais da main (equipment.js/ports.js).
// Distâncias são esquemáticas/pedagógicas: nunca viram especificação comercial.
import { CATALOG } from './equipment.js';
import { PORTS, PHYSICAL_CABLES } from './ports.js';
import { BRIEFINGS } from './briefings.js';

export const PLANNING_VERSION = 1;

// Limites pedagógicos da homologação (graph.js:CABLE_LIMITS). Não são promessas
// de fabricante: são referências didáticas para ensinar a escolher o cabo certo.
export const CABLE_LIMITS = Object.freeze({ hdmi: 10, sdi: 100, fiber: 2000, rj45: 100, xlr: 100, p10: 30 });
export const LIMIT_NOTE = Object.freeze({
  pt: 'Limites pedagógicos de referência (homologação), não especificações de fabricante.',
  en: 'Pedagogical reference limits (homologation), not manufacturer specifications.',
  es: 'Límites pedagógicos de referencia (homologación), no especificaciones de fabricante.'
});

// Planta esquemática: 11 zonas físicas e piso em metros (mesma planta da homologação).
export const FLOOR = Object.freeze({ width: 60, depth: 42 });
export const VENUE_ZONES = Object.freeze([
  { id: 'palco', name: 'Palco', x: 3, y: 4.5, w: 20, h: 6.5, outlets: 4 },
  { id: 'iluminacao', name: 'Iluminação', x: 3, y: 2, w: 20, h: 2, outlets: 2 },
  { id: 'backstage', name: 'Backstage', x: 3, y: 12, w: 10, h: 4, outlets: 2 },
  { id: 'cameras', name: 'Câmeras', x: 3, y: 17, w: 54, h: 3, outlets: 2 },
  { id: 'teloes', name: 'Telões', x: 25, y: 3, w: 14, h: 6, outlets: 2 },
  { id: 'plateia', name: 'Plateia', x: 25, y: 21, w: 28, h: 8, outlets: 2 },
  { id: 'energia', name: 'Energia', x: 3, y: 27, w: 10, h: 5, outlets: 8 },
  { id: 'house-mix', name: 'House mix', x: 3, y: 34, w: 22, h: 6, outlets: 3 },
  { id: 'controle', name: 'Controle', x: 27, y: 34, w: 12, h: 6, outlets: 2 },
  { id: 'racks', name: 'Racks', x: 41, y: 34, w: 8, h: 6, outlets: 4 },
  { id: 'internet', name: 'Internet', x: 51, y: 27, w: 7, h: 5, outlets: 1 }
].map((z) => Object.freeze(z)));
export const ZONE_IDS = Object.freeze(VENUE_ZONES.map((z) => z.id));

const DEFAULT_VENUE = Object.freeze(['local-tomada', 'local-internet']);
const CREW_ROLES = new Set(['operator', 'operator-replay', 'operator-gc', 'streaming-operator',
  'vt-operator', 'camera-operator', 'ptz-operator', 'audio-tech', 'video-tech', 'coordinator']);

// ---------- helpers puros ----------

const text = (v) => (typeof v === 'string' ? v : '');
const num = (v, fallback = 0) => (Number.isFinite(Number(v)) ? Number(v) : fallback);
const finite = (v) => v != null && v !== '' && Number.isFinite(Number(v));
const round = (n, d = 2) => { const f = 10 ** d; return Math.round(num(n) * f) / f; };
const localeOf = (locale) => (locale === 'en' || locale === 'es' ? locale : 'pt');

// Texto { pt, en, es } dos dados oficiais; string permanece string.
export function tx(v, locale = 'pt') {
  if (v == null) return '';
  if (typeof v !== 'object') return String(v);
  const code = localeOf(locale);
  return String(v[code] ?? v.pt ?? v.en ?? v.es ?? '');
}

export const PLANNING_STRINGS = Object.freeze({
  'visit.score': { pt: '{n}/{total} pontos da visita identificados.', en: '{n}/{total} visit points identified.', es: '{n}/{total} puntos de la visita identificados.' },
  'visit.missed': { pt: 'Não anotado: {category} (esperado {expected}).', en: 'Not noted: {category} (expected {expected}).', es: 'No anotado: {category} (esperado {expected}).' },
  'warn.cableOver': { pt: 'Cabo {label} com {length} m passa do limite pedagógico de {limit} m.', en: '{label} cable at {length} m exceeds the pedagogical limit of {limit} m.', es: 'Cable {label} de {length} m supera el límite pedagógico de {limit} m.' },
  'warn.venueNoOutlet': { pt: 'O local não declara tomadas disponíveis: confirme a energia antes de montar.', en: 'The venue declares no available outlets: confirm power before setting up.', es: 'El local no declara tomas disponibles: confirme la energía antes de montar.' },
  'warn.missingMaterial': { pt: 'Material ausente no catálogo oficial: {type} ({uid}).', en: 'Material missing from the official catalog: {type} ({uid}).', es: 'Material ausente en el catálogo oficial: {type} ({uid}).' },
  'warn.visitIncomplete': { pt: 'Visita técnica incompleta: {n}/{total} pontos identificados.', en: 'Technical visit incomplete: {n}/{total} points identified.', es: 'Visita técnica incompleta: {n}/{total} puntos identificados.' },
  'warn.unknownCable': { pt: 'Tipo de cabo fora do catálogo oficial: {type}.', en: 'Cable type outside the official catalog: {type}.', es: 'Tipo de cable fuera del catálogo oficial: {type}.' },
  'label.materials': { pt: 'Lista de materiais', en: 'Material list', es: 'Lista de materiales' },
  'label.cables': { pt: 'Lista de cabos', en: 'Cable list', es: 'Lista de cables' },
  'label.visit': { pt: 'Visita técnica', en: 'Technical visit', es: 'Visita técnica' }
});

export function t(key, vars = {}, locale = 'pt') {
  const raw = PLANNING_STRINGS[key];
  if (!raw) return key;
  let out = tx(raw, locale);
  for (const [k, v] of Object.entries(vars || {})) out = out.replaceAll(`{${k}}`, String(v));
  return out;
}

function hash32(value) {
  const s = String(value ?? '');
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h >>> 0;
}
const seedOf = (seed) => (seed != null && seed !== '' && finite(seed)
  ? Math.abs(Math.floor(Number(seed))) >>> 0 : hash32(text(seed)));

const shuffled = (items, key) => [...items].sort((a, b) => hash32(`${key}|${a}`) - hash32(`${key}|${b}`));
const firstNumber = (s, re, fallback) => {
  const m = text(s).match(re);
  const n = m ? Number(m[1]) : NaN;
  return Number.isFinite(n) ? n : fallback;
};

export function resolvePhase(phase) {
  if (phase && typeof phase === 'object') return phase;
  const id = text(phase);
  return BRIEFINGS.find((p) => p.id === id) || { id: id || 'custom', notes: [], venue: DEFAULT_VENUE };
}

// Notas do briefing em { pt, en, es }: a leitura é feita em pt (idioma de origem).
const notesText = (phase) => (Array.isArray(phase?.notes) ? phase.notes : [phase?.notes])
  .map((n) => tx(n, 'pt')).join(' ');

// Medições derivadas SOMENTE do briefing; não inventa distância comercial.
export function deriveMeasurements(phase, seed = 1) {
  const p = resolvePhase(phase);
  const notes = notesText(p);
  const summary = tx(p.summary || p.title, 'pt');
  const far = /longe|25\s*m|30\s*m/i.test(notes);
  const totalCams = firstNumber(notes, /(\d+)\s*c[âa]meras?/, 1);
  return {
    floor: { ...FLOOR },
    outlets: firstNumber(notes, /(\d+)\s*tomad/, 3),
    maxDistance: firstNumber(notes, /(\d+)\s*m\b/, 25),
    hdmiMax: CABLE_LIMITS.hdmi,
    cameraFar: far ? Math.max(1, Math.min(4, totalCams - 1)) : 0,
    houseMixAt: /fundo/i.test(notes) ? 'fundo' : 'lateral',
    internet: /cabeada/i.test(notes) ? 'cabeada' : 'wifi',
    space: /pequen/i.test(`${summary} ${notes}`) ? 'pequeno' : 'medio',
    passage: /passagem de cabo/i.test(notes) ? 'livre' : 'estreita',
    risk: /energia|tomada/i.test(notes) ? 'energia' : 'nenhum',
    contingency: /energia|tomada/i.test(notes) ? 'nobreak' : 'modem-4g',
    seed: seedOf(seed)
  };
}

// ---------- limites ----------

// Limites efetivos de uma fase (homologação phaseCableLimits):
// declarado > derivado do briefing (HDMI) > perfil pedagógico universal.
export function venueLimits(phase, options = {}) {
  const p = resolvePhase(phase);
  const declared = p.cableLimits || p.venueLimits || {};
  const derived = deriveMeasurements(p, options.seed ?? 1).hdmiMax;
  const limits = {};
  for (const type of Object.keys(CABLE_LIMITS)) {
    limits[type] = finite(declared[type]) ? Number(declared[type])
      : type === 'hdmi' && finite(derived) ? Number(derived)
        : CABLE_LIMITS[type];
  }
  return limits;
}

// Limites efetivos de uma planta (homologação cableLimitsFor):
// venue.limits > measurements.cableLimits > hdmiMax > minSdiDistance > perfil.
export function cableLimitsFor(venue, options = {}) {
  const declared = venue?.limits || venue?.measurements?.cableLimits || {};
  const phaseLimits = options.phase ? venueLimits(options.phase, options) : null;
  const limits = {};
  for (const type of Object.keys(CABLE_LIMITS)) {
    limits[type] = finite(declared[type]) ? Number(declared[type])
      : type === 'hdmi' && finite(venue?.measurements?.hdmiMax) ? Number(venue.measurements.hdmiMax)
        : type === 'hdmi' && finite(venue?.visit?.minSdiDistance) ? Number(venue.visit.minSdiDistance)
          : phaseLimits && finite(phaseLimits[type]) ? phaseLimits[type]
            : CABLE_LIMITS[type];
  }
  return limits;
}

// Um alias estável para quem procura a tabela de limits da homologação.
export const VENUE_LIMITS = Object.freeze({ ...CABLE_LIMITS });

// ---------- planta 2D (dados + distância, sem SVG/DOM) ----------

export function distanceBetween(a, b) {
  const pa = a?.placement || a, pb = b?.placement || b;
  const x1 = Number(pa?.x), y1 = Number(pa?.y), x2 = Number(pb?.x), y2 = Number(pb?.y);
  if (![x1, y1, x2, y2].every(Number.isFinite)) return null;
  return round(Math.hypot(x2 - x1, y2 - y1));
}

export function zoneForDevice(definition, device) {
  const type = text(device?.type || device?.uid);
  const def = definition || {};
  const roles = Array.isArray(def.roles) ? def.roles : [];
  const cat = text(def.cat).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const has = (r) => roles.includes(r);
  const starts = (r) => roles.some((x) => x === r || x.startsWith(`${r}-`));
  if (type === 'local-internet' || (has('internet') && !def.fixed)) return 'internet';
  if (type === 'local-tomada' || type === 'local-tomada-palco' || cat === 'energia'
    || (def.capacityVa > 0 && roles.some((r) => r === 'ac'))) return 'energia';
  if (type === 'local-telao') return 'teloes';
  if (type === 'local-mesa-pa' || has('lighting-controller')) return 'controle';
  if (cat === 'iluminacao') return 'iluminacao';
  if (starts('camera') || has('tripod') || has('tally')) return 'cameras';
  if (has('screen') || has('return-tv') || has('monitor')) return 'teloes';
  if (has('mic-ambient') || has('pa-speaker')) return 'plateia';
  if (starts('mic') || has('stage-monitor') || has('prompter')) return 'palco';
  if (cat === 'rede' || /rack/.test(type)) return 'racks';
  if (cat === 'suporte e equipe' || roles.some((r) => CREW_ROLES.has(r))) return 'controle';
  if (cat === 'audio') return 'controle';
  return 'house-mix';
}

// Posição esquemática determinística (a bancada continua sendo a fonte da verdade:
// x/y da bancada são pixels do editor, nunca metros).
function positionFor(seed, zoneId, key) {
  const zone = VENUE_ZONES.find((z) => z.id === zoneId) || VENUE_ZONES[0];
  const cols = Math.max(1, Math.floor(zone.w / 3));
  const rows = Math.max(1, Math.floor(zone.h / 3));
  const h = hash32(`${seed}|${zoneId}|${key}`);
  const col = h % cols, row = Math.floor(h / cols) % rows;
  const jitter = ((hash32(`${key}|j|${seed}`) % 101) / 100 - 0.5) * 0.4;
  return {
    x: round(Math.min(FLOOR.width - 0.5, zone.x + (col + 0.5) * zone.w / cols + jitter), 1),
    y: round(Math.min(FLOOR.depth - 0.5, zone.y + (row + 0.5) * zone.h / rows + jitter), 1)
  };
}

export function floorPlan(bench, options = {}) {
  const catalog = options.catalog || CATALOG;
  const seed = seedOf(options.seed ?? 1);
  const devices = Array.isArray(bench?.devices) ? bench.devices : [];
  const placements = devices.map((d) => {
    const uid = text(d?.uid || d?.type);
    const type = text(d?.type || d?.uid);
    const def = catalog[type] || null;
    const zoneId = zoneForDevice(def, d);
    const override = options.placements?.[uid];
    const pos = override && finite(override.x) && finite(override.y)
      ? { x: Number(override.x), y: Number(override.y) } : positionFor(seed, zoneId, uid);
    return {
      uid, type, zoneId, x: pos.x, y: pos.y,
      name: def?.name ? tx(def.name, options.locale) : type,
      fixed: Boolean(def?.fixed)
    };
  });
  const byUid = new Map(placements.map((p) => [p.uid, p]));
  const cables = (Array.isArray(bench?.cables) ? bench.cables : []).map((c) => {
    const a = byUid.get(c?.from?.uid), b = byUid.get(c?.to?.uid);
    return { id: c?.id ?? null, type: text(c?.type), from: c?.from?.uid ?? null,
      to: c?.to?.uid ?? null, length: distanceBetween(a, b) };
  });
  return { version: PLANNING_VERSION, kind: 'floor-plan', floor: { ...FLOOR },
    zones: VENUE_ZONES.map((z) => ({ ...z })), seed, placements, cables };
}

// ---------- visita técnica ----------

const VISIT_POINTS = Object.freeze([
  { id: 'energia', effect: 'outlets', category: { pt: 'Energia', en: 'Power', es: 'Energía' },
    title: { pt: 'Tomadas disponíveis', en: 'Available outlets', es: 'Tomas disponibles' },
    prompt: { pt: 'Quantas tomadas o local tem perto da house mix?', en: 'How many outlets are there near the house mix?', es: '¿Cuántas tomas hay cerca del house mix?' } },
  { id: 'house-mix', effect: 'houseMixAt', category: { pt: 'House mix', en: 'House mix', es: 'House mix' },
    title: { pt: 'Posição da house mix', en: 'House mix position', es: 'Posición del house mix' },
    prompt: { pt: 'Onde fica a house mix em relação ao palco?', en: 'Where is the house mix relative to the stage?', es: '¿Dónde está el house mix respecto al escenario?' } },
  { id: 'cameras', effect: 'cameraFar', category: { pt: 'Câmeras', en: 'Cameras', es: 'Cámaras' },
    title: { pt: 'Câmeras distantes', en: 'Distant cameras', es: 'Cámaras lejanas' },
    prompt: { pt: 'Quantas câmeras ficam longe da house mix?', en: 'How many cameras are far from the house mix?', es: '¿Cuántas cámaras están lejos del house mix?' } },
  { id: 'distancias', effect: 'hdmiMax', category: { pt: 'Distâncias', en: 'Distances', es: 'Distancias' },
    title: { pt: 'Limite do HDMI', en: 'HDMI limit', es: 'Límite del HDMI' },
    prompt: { pt: 'Até quantos metros um cabo HDMI confiável chega (limite pedagógico)?', en: 'How far does a reliable HDMI cable reach (pedagogical limit)?', es: '¿Hasta cuántos metros llega un cable HDMI fiable (límite pedagógico)?' } },
  { id: 'internet', effect: 'internet', category: { pt: 'Internet', en: 'Internet', es: 'Internet' },
    title: { pt: 'Ponto de internet', en: 'Internet drop', es: 'Punto de internet' },
    prompt: { pt: 'Que tipo de link de internet o local oferece?', en: 'What kind of internet link does the venue offer?', es: '¿Qué tipo de enlace de internet ofrece el local?' } },
  { id: 'espaco', effect: 'space', category: { pt: 'Espaço', en: 'Space', es: 'Espacio' },
    title: { pt: 'Espaço de montagem', en: 'Setup space', es: 'Espacio de montaje' },
    prompt: { pt: 'Quanto espaço há para a equipe e os racks?', en: 'How much space is there for the crew and racks?', es: '¿Cuánto espacio hay para el equipo y los racks?' } },
  { id: 'passagem', effect: 'passage', category: { pt: 'Passagem', en: 'Cable run', es: 'Paso de cable' },
    title: { pt: 'Passagem de cabos', en: 'Cable path', es: 'Paso de cables' },
    prompt: { pt: 'Como é a passagem de cabo até o palco?', en: 'How is the cable path to the stage?', es: '¿Cómo es el paso de cable hasta el escenario?' } },
  { id: 'riscos', effect: 'risk', category: { pt: 'Riscos', en: 'Risks', es: 'Riesgos' },
    title: { pt: 'Risco principal', en: 'Main risk', es: 'Riesgo principal' },
    prompt: { pt: 'Qual risco você anotou na visita?', en: 'Which risk did you note during the visit?', es: '¿Qué riesgo anotaste en la visita?' } },
  { id: 'contingencia', effect: 'contingency', category: { pt: 'Contingência', en: 'Contingency', es: 'Contingencia' },
    title: { pt: 'Contingência prevista', en: 'Planned contingency', es: 'Contingencia prevista' },
    prompt: { pt: 'Qual contingência você leva para este local?', en: 'Which contingency do you bring to this venue?', es: '¿Qué contingencia llevas a este lugar?' } }
]);

const VISIT_OPTIONS = Object.freeze({
  energia: [0, 1, 2, 3, 4, 5, 6, 8],
  'house-mix': ['fundo', 'lateral', 'palco'],
  cameras: [0, 1, 2, 3, 4],
  distancias: [5, 10, 25, 100],
  internet: ['cabeada', 'wifi', '4g'],
  espaco: ['pequeno', 'medio', 'grande'],
  passagem: ['livre', 'estreita', 'bloqueada'],
  riscos: ['energia', 'umidade', 'ruido', 'nenhum'],
  contingencia: ['nobreak', 'modem-4g', 'gravador', 'nenhuma']
});

const OPTION_LABELS = Object.freeze({
  fundo: { pt: 'Fundo', en: 'Back', es: 'Fondo' },
  lateral: { pt: 'Lateral', en: 'Side', es: 'Lateral' },
  palco: { pt: 'Palco', en: 'Stage', es: 'Escenario' },
  cabeada: { pt: 'Cabeada', en: 'Wired', es: 'Por cable' },
  wifi: { pt: 'Wi-Fi', en: 'Wi-Fi', es: 'Wi-Fi' },
  '4g': { pt: '4G', en: '4G', es: '4G' },
  pequeno: { pt: 'Pequeno', en: 'Small', es: 'Pequeño' },
  medio: { pt: 'Médio', en: 'Medium', es: 'Medio' },
  grande: { pt: 'Grande', en: 'Large', es: 'Grande' },
  livre: { pt: 'Livre', en: 'Clear', es: 'Libre' },
  estreita: { pt: 'Estreita', en: 'Narrow', es: 'Estrecho' },
  bloqueada: { pt: 'Bloqueada', en: 'Blocked', es: 'Bloqueado' },
  energia: { pt: 'Energia', en: 'Power', es: 'Energía' },
  umidade: { pt: 'Umidade', en: 'Humidity', es: 'Humedad' },
  ruido: { pt: 'Ruído', en: 'Noise', es: 'Ruido' },
  nenhum: { pt: 'Nenhum', en: 'None', es: 'Ninguno' },
  nobreak: { pt: 'Nobreak', en: 'UPS', es: 'UPS' },
  'modem-4g': { pt: 'Modem 4G', en: '4G modem', es: 'Módem 4G' },
  gravador: { pt: 'Gravador', en: 'Recorder', es: 'Grabador' },
  nenhuma: { pt: 'Nenhuma', en: 'None', es: 'Ninguna' }
});

const optionLabel = (value, locale) => OPTION_LABELS[value] ? tx(OPTION_LABELS[value], locale) : String(value);

// 9 pontos observáveis com respostas que viram restrições de montagem.
export function technicalVisit(phase, options = {}) {
  const p = resolvePhase(phase);
  const locale = localeOf(options.locale);
  const seed = seedOf(options.seed ?? 1);
  const expected = deriveMeasurements(p, seed);
  const points = VISIT_POINTS.map((pt) => {
    const correct = String(expected[pt.effect]);
    let values = VISIT_OPTIONS[pt.id] || [];
    if (!values.includes(correct)) values = [...values, correct];
    return {
      id: pt.id, category: tx(pt.category, locale), effect: pt.effect,
      title: tx(pt.title, locale), prompt: tx(pt.prompt, locale),
      options: shuffled(values, `${seed}|${pt.id}`).map((v) => ({ id: String(v), label: optionLabel(v, locale) })),
      correct
    };
  });
  return { version: PLANNING_VERSION, kind: 'technical-visit', phase: p.id, seed, locale, expected, points };
}

// Validação: respostas certas alimentam a planta; erradas viram restrição perigosa.
export function validateVisit(answers, phase, options = {}) {
  const p = resolvePhase(phase);
  const locale = localeOf(options.locale);
  const seed = options.seed ?? (answers && answers.seed) ?? 1;
  const visit = options.points ? { points: options.points } : technicalVisit(p, { seed, locale });
  const raw = answers && typeof answers === 'object' && !Array.isArray(answers) ? answers : {};
  const expected = options.expected || deriveMeasurements(p, seed);
  const correct = [], wrong = [], missed = [];
  const givenOf = (pt) => {
    const cat = VISIT_POINTS.find((v) => v.id === pt.id)?.category;
    return raw[pt.id] ?? raw[pt.category] ?? raw[cat?.pt] ?? raw[cat?.en] ?? raw[cat?.es] ?? raw[pt.title] ?? null;
  };
  for (const pt of visit.points) {
    const given = givenOf(pt);
    if (String(given ?? '') === String(pt.correct)) correct.push(pt.id);
    else wrong.push(pt.id), missed.push({
      id: pt.id, category: pt.category, expected: pt.correct, given: given ?? null
    });
  }
  const valueOf = (id) => {
    const pt = visit.points.find((x) => x.id === id);
    const given = pt ? givenOf(pt) : null;
    return String(given ?? pt?.correct ?? '');
  };
  const has = (id) => correct.includes(id);
  const answerCont = valueOf('contingencia');
  const constraints = {
    version: PLANNING_VERSION, phase: p.id,
    outlets: has('energia') ? expected.outlets : Math.max(1, expected.outlets - 1),
    houseMixAt: has('house-mix') ? expected.houseMixAt : 'desconhecido',
    cameraFar: has('cameras') ? expected.cameraFar : Math.max(expected.cameraFar, 3),
    hdmiMax: CABLE_LIMITS.hdmi,
    minSdiDistance: CABLE_LIMITS.hdmi,
    maxDistance: expected.maxDistance,
    internet: has('internet') ? expected.internet : 'desconhecida',
    space: has('espaco') ? expected.space : 'desconhecido',
    passage: has('passagem') ? expected.passage : 'restrita',
    risk: has('riscos') ? expected.risk : 'nao-identificado',
    requiresBackupPower: has('riscos') && expected.risk === 'energia' ? true : answerCont === 'nobreak',
    requiresBackupInternet: (has('contingencia') && answerCont === 'modem-4g') || !has('internet'),
    cameraDistanceBonus: has('cameras') ? 0 : 8,
    cableLengthBonus: has('passagem') ? 0 : 4,
    missed: missed.map((m) => ({ ...m }))
  };
  const score = Math.round((correct.length / Math.max(1, visit.points.length)) * 100) / 100;
  return {
    version: PLANNING_VERSION, kind: 'visit-validation', phase: p.id, locale,
    ok: score >= 0.8, score, total: visit.points.length, correct, wrong, missed, constraints,
    messages: [
      t('visit.score', { n: correct.length, total: visit.points.length }, locale),
      ...missed.map((m) => t('visit.missed', { category: m.category, expected: m.expected }, locale))
    ]
  };
}

// ---------- listas derivadas da bancada ----------

export function materialList(bench, catalog = CATALOG, options = {}) {
  const locale = localeOf(options.locale);
  const devices = Array.isArray(bench?.devices) ? bench.devices : [];
  return devices.map((d) => {
    const type = text(d?.type || d?.uid);
    const uid = text(d?.uid || type);
    const def = catalog[type] || null;
    return {
      uid, type,
      name: def?.name ? tx(def.name, locale) : type,
      category: def?.cat ? tx(def.cat, locale) : '',
      price: def && finite(def.price) ? Number(def.price) : 0,
      quantity: 1, fixed: Boolean(def?.fixed), missing: !def, source: 'bench'
    };
  });
}

export function cableList(bench, catalog = CATALOG, options = {}) {
  const locale = localeOf(options.locale);
  const cables = Array.isArray(bench?.cables) ? bench.cables : [];
  const limits = options.limits || (options.venue
    ? cableLimitsFor(options.venue, { phase: options.phase, locale })
    : options.phase ? venueLimits(options.phase, options) : CABLE_LIMITS);
  const lengths = options.lengths || {};
  // Só uma planta com posições reais (ou um comprimento explicitamente declarado
  // na bancada) autoriza dizer que um cabo passou do limite. A planta gerada é
  // esquemática: nela o comprimento é estimativa, nunca medição comercial.
  const hasVenuePlacements = Array.isArray(options.venue?.placements) && options.venue.placements.length > 0;
  const plan = options.floorPlan || (hasVenuePlacements
    ? { placements: options.venue.placements, cables: [] }
    : floorPlan(bench, { catalog, seed: options.seed, locale, placements: options.placements }));
  const planned = new Map((plan?.cables || []).map((c) => [c.id, c]));
  const byUid = new Map((plan?.placements || []).map((p) => [p.uid, p]));
  return cables.map((c) => {
    const type = text(c?.type);
    const id = c?.id ?? null;
    const declared = lengths[id] ?? c?.length ?? c?.meters;
    const declaredOk = finite(declared);
    const a = byUid.get(c?.from?.uid), b = byUid.get(c?.to?.uid);
    const measured = distanceBetween(a, b);
    const estimated = !declaredOk && !hasVenuePlacements && measured != null;
    const length = declaredOk ? Number(declared) : measured;
    const limit = finite(limits[type]) ? Number(limits[type]) : (CABLE_LIMITS[type] ?? null);
    const port = PORTS[type] || null;
    return {
      id, type,
      label: port?.label ? tx(port.label, locale) : type,
      from: c?.from?.uid ?? null, fromPort: c?.from?.port ?? null,
      to: c?.to?.uid ?? null, toPort: c?.to?.port ?? null,
      length: length == null ? null : round(length),
      limit, estimated,
      over: length != null && limit != null && length > limit && !estimated,
      cost: port?.cost ?? 0, quantity: 1,
      physical: PHYSICAL_CABLES.includes(type), missing: !port,
      source: 'bench', fromPlannedCable: planned.has(id)
    };
  });
}

// ---------- resumo ----------

// Resumo único: nada é buscado no DOM, nada é salvo, nada é inventado.
export function planSummary(bench, options = {}) {
  const catalog = options.catalog || CATALOG;
  const locale = localeOf(options.locale);
  const phase = resolvePhase(options.phase);
  const venue = options.venue || null;
  const limits = options.limits || (venue
    ? cableLimitsFor(venue, { phase, locale })
    : venueLimits(phase, { locale, seed: options.seed }));
  const materials = materialList(bench, catalog, { locale });
  const cables = cableList(bench, catalog, { venue, phase, locale, limits,
    lengths: options.lengths, seed: options.seed, placements: options.placements });
  const visit = options.visit || (options.answers
    ? validateVisit(options.answers, phase, { seed: options.seed, locale }) : null);
  const warnings = [];
  for (const c of cables) {
    if (c.over) warnings.push({ id: c.id, code: 'cable-over-limit', severity: 'warning',
      message: t('warn.cableOver', { label: c.label, length: c.length, limit: c.limit }, locale) });
    if (c.missing) warnings.push({ id: c.id, code: 'unknown-cable', severity: 'warning',
      message: t('warn.unknownCable', { type: c.type }, locale) });
  }
  const zones = Array.isArray(venue?.zones) ? venue.zones : [];
  const declaredOutlets = zones.reduce((s, z) => s + num(z?.outlets), 0);
  const venueOutlets = finite(venue?.measurements?.outlets) ? Number(venue.measurements.outlets) : null;
  const benchHasOutlet = materials.some((m) => m.type === 'local-tomada' || m.type === 'local-tomada-palco');
  if (venue && (declaredOutlets === 0 || venueOutlets === 0) && !benchHasOutlet) {
    warnings.push({ id: 'local-tomada', code: 'venue-without-outlet', severity: 'error',
      message: t('warn.venueNoOutlet', {}, locale) });
  }
  for (const m of materials.filter((m) => m.missing)) {
    warnings.push({ id: m.uid, code: 'missing-material', severity: 'error',
      message: t('warn.missingMaterial', { type: m.type, uid: m.uid }, locale) });
  }
  if (visit && !visit.ok) warnings.push({ id: 'visita', code: 'visit-incomplete', severity: 'info',
    message: t('warn.visitIncomplete', { n: Math.round(visit.score * visit.total), total: visit.total }, locale) });
  const gear = materials.reduce((s, m) => s + m.price, 0);
  const cableCost = cables.reduce((s, c) => s + c.cost, 0);
  return {
    version: PLANNING_VERSION, kind: 'plan-summary', phase: phase.id, locale,
    labels: { materials: t('label.materials', {}, locale), cables: t('label.cables', {}, locale), visit: t('label.visit', {}, locale) },
    limitNote: tx(LIMIT_NOTE, locale),
    limits: { ...limits },
    materials, cables,
    visit: visit ? { ok: visit.ok, score: visit.score, total: visit.total,
      correct: [...visit.correct], wrong: [...visit.wrong], missed: visit.missed.map((m) => ({ ...m })),
      constraints: { ...visit.constraints }, messages: [...visit.messages] } : null,
    warnings,
    totals: {
      items: materials.length, gears: gear, cables: cables.length, cableCost,
      total: round(gear + cableCost),
      overLimit: cables.filter((c) => c.over).length,
      missing: materials.filter((m) => m.missing).length
    },
    ok: !warnings.some((w) => w.severity === 'warning' || w.severity === 'error')
  };
}

export const TECHNICAL_PLANNING_EXPORTS = Object.freeze({
  venueLimits, cableLimitsFor, materialList, cableList, technicalVisit, validateVisit,
  floorPlan, planSummary, distanceBetween, deriveMeasurements, tx, t
});
