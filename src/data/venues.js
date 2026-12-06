// Planta física 2D, visita técnica e documentação automática.
// Módulo puro: nenhuma função aqui toca no DOM, na bancada salva ou no catálogo.
// Inventário: os equipamentos são SEMPRE os da bancada (mesmo `uid`); a planta
// só associa cada uid a uma zona e a uma posição. Não existe catálogo paralelo.
import { CATALOG } from './equipment.js';
import { PORTS } from './ports.js';
import { BRIEFINGS } from './briefings.js';
import { cableLimit, CABLE_LIMITS, bill } from '../engine/graph.js';

export const VENUE_VERSION = 1;
export const FLOOR = Object.freeze({ width: 60, depth: 42 }); // metros

// Onze zonas pedidas pelo planejamento. `outlets` é a capacidade física
// estimada do local (não inventa consumo: só conta pontos declarados).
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
const BACKUP_POWER = new Set(['nobreak', 'nobreak-2kva', 'gerador', 'gerador-8']);
const CREW_ROLES = new Set(['operator', 'operator-replay', 'operator-gc', 'streaming-operator',
  'vt-operator', 'camera-operator', 'ptz-operator', 'audio-tech', 'video-tech', 'coordinator']);

const num = (v, fallback = 0) => (Number.isFinite(Number(v)) ? Number(v) : fallback);
const round = (n, d = 1) => {
  const f = 10 ** d;
  return Math.round(num(n) * f) / f;
};
const text = (v) => (typeof v === 'string' ? v : '');
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]));

function hash32(value) {
  const s = String(value ?? '');
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}
const seedOf = (seed) => {
  if (seed != null && seed !== '' && Number.isFinite(Number(seed))) return Math.abs(Math.floor(Number(seed))) >>> 0;
  return hash32(text(seed));
};

function resolvePhase(phase) {
  if (phase && typeof phase === 'object') return phase;
  const id = text(phase);
  return BRIEFINGS.find((p) => p.id === id) || { id: id || 'custom', notes: [], venue: DEFAULT_VENUE };
}

function zoneForDevice(definition, device) {
  const type = text(device?.type || device?.uid);
  const def = definition || {};
  const roles = Array.isArray(def.roles) ? def.roles : [];
  const cat = text(def.cat).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const has = (r) => roles.includes(r);
  const starts = (r) => roles.some((x) => x === r || x.startsWith(r + '-'));

  if (type === 'local-internet' || (has('internet') && !def.fixed)) return 'internet';
  if (type === 'local-tomada' || type === 'local-tomada-palco' || cat === 'energia'
    || (def.capacityVa > 0 && roles.some((r) => r === 'ac'))) return 'energia';
  if (type === 'local-telao' || type === 'local-mesa-pa') return type === 'local-telao' ? 'teloes' : 'controle';
  if (has('lighting-controller')) return 'controle';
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

function positionFor(venue, zoneId, key) {
  const zone = venue.zones.find((z) => z.id === zoneId) || venue.zones[0];
  const cols = Math.max(1, Math.floor(zone.w / 3));
  const rows = Math.max(1, Math.floor(zone.h / 3));
  const h = hash32(`${venue.seed}|${zoneId}|${key}`);
  const col = h % cols, row = Math.floor(h / cols) % rows;
  const jitter = ((hash32(`${key}|j|${venue.seed}`) % 101) / 100 - 0.5) * 0.4;
  return {
    x: round(Math.min(FLOOR.width - 0.5, zone.x + (col + 0.5) * zone.w / cols + jitter), 1),
    y: round(Math.min(FLOOR.depth - 0.5, zone.y + (row + 0.5) * zone.h / rows + jitter), 1)
  };
}

function makePlacement(venue, device, options = {}) {
  const type = text(device?.type || device?.uid);
  const def = CATALOG[type] || null;
  const zoneId = options.zoneId || zoneForDevice(def, device);
  const uid = text(device?.uid || type);
  const pos = options.position || positionFor(venue, zoneId, uid);
  return {
    uid, type, zoneId, x: pos.x, y: pos.y,
    name: def?.name || type,
    fixed: Boolean(options.fixed || def?.fixed)
  };
}

const firstNumber = (texto, re, fallback) => {
  const m = text(texto).match(re);
  const n = m ? Number(m[1]) : NaN;
  return Number.isFinite(n) ? n : fallback;
};

function deriveMeasurements(phase, seed) {
  const notes = Array.isArray(phase?.notes) ? phase.notes.join(' ') : text(phase?.notes);
  const summary = text(phase?.summary || phase?.title);
  const far = /longe|25\s*m|30\s*m/i.test(notes);
  const totalCams = firstNumber(notes, /(\d+)\s*c[âa]meras?/, 1);
  return {
    floor: { ...FLOOR },
    outlets: firstNumber(notes, /(\d+)\s*tomad/, 3),
    maxDistance: firstNumber(notes, /(\d+)\s*m\b/, 25),
    hdmiMax: cableLimit('hdmi') ?? 10,
    cameraFar: far ? Math.max(1, Math.min(4, totalCams - 1)) : 0,
    houseMixAt: /fundo/i.test(notes) ? 'fundo' : 'lateral',
    internet: /cabeada/i.test(notes) ? 'cabeada' : 'wifi',
    space: /pequen/i.test(summary + ' ' + notes) ? 'pequeno' : 'medio',
    passage: /passagem de cabo/i.test(notes) ? 'livre' : 'estreita',
    risk: /energia|tomada/i.test(notes) ? 'energia' : 'nenhum',
    contingency: /energia|tomada/i.test(notes) ? 'nobreak' : 'modem-4g',
    seed
  };
}

const shuffled = (items, key) => [...items].sort((a, b) =>
  hash32(`${key}|${a}`) - hash32(`${key}|${b}`));

const point = (id, category, title, prompt, options, correct, effect, weight = 1) => ({
  id, category, title, prompt,
  options: shuffled(options, id).map((value) => ({ id: String(value), label: String(value) })),
  correct: String(correct), effect, weight
});

// Roteiro da visita técnica: nove pontos observáveis, com respostas que viram
// restrições de montagem (distâncias, tomadas, redundância, passagem).
export function technicalVisit(phase, seed = 1) {
  const p = resolvePhase(phase);
  const s = seedOf(seed);
  const m = deriveMeasurements(p, s);
  const outlets = m.outlets;
  return {
    version: VENUE_VERSION, phase: p.id, seed: s, expected: m,
    points: [
      point('energia', 'energia', 'Tomadas disponíveis',
        'Quantas tomadas o local tem perto da house mix?',
        [Math.max(1, outlets - 1), outlets, outlets + 1, outlets + 2], outlets, 'outlets'),
      point('house-mix', 'house mix', 'Posição da house mix',
        'Onde fica a house mix em relação ao palco?',
        ['fundo', 'lateral', 'palco'], m.houseMixAt, 'houseMixAt'),
      point('cameras', 'câmeras', 'Câmeras distantes',
        'Quantas câmeras ficam longe da house mix?',
        [0, 1, 2, 3, 4], m.cameraFar, 'cameraFar'),
      point('distancias', 'distâncias', 'Limite do HDMI',
        'Até quantos metros um cabo HDMI confiável chega?',
        [5, 10, 25, 100], m.hdmiMax, 'hdmiMax'),
      point('internet', 'internet', 'Ponto de internet',
        'Que tipo de link de internet o local oferece?',
        ['cabeada', 'wifi', '4g'], m.internet, 'internet'),
      point('espaco', 'espaço', 'Espaço de montagem',
        'Quanto espaço há para a equipe e os racks?',
        ['pequeno', 'medio', 'grande'], m.space, 'space'),
      point('passagem', 'passagem', 'Passagem de cabos',
        'Como é a passagem de cabo até o palco?',
        ['livre', 'estreita', 'bloqueada'], m.passage, 'passage'),
      point('riscos', 'riscos', 'Risco principal',
        'Qual risco você anotou na visita?',
        ['energia', 'umidade', 'ruido', 'nenhum'], m.risk, 'risk'),
      point('contingencia', 'contingência', 'Contingência prevista',
        'Qual contingência você leva para este local?',
        ['nobreak', 'modem-4g', 'gravador', 'nenhuma'], m.contingency, 'contingency')
    ]
  };
}

// Consequências de verdade: as respostas certas alimentam a planta (tomadas,
// distância das câmeras e passagem); as erradas viram restrição perigosa ou
// informação perdida, explicitada em `missed`.
export function validateVisit(answers, phase, options = {}) {
  const p = resolvePhase(phase);
  const s = options.seed ?? (answers && answers.seed) ?? 1;
  const visit = options.points ? { points: options.points } : technicalVisit(p, s);
  const raw = answers && typeof answers === 'object' && !Array.isArray(answers) ? answers : {};
  const m = options.expected || deriveMeasurements(p, seedOf(s));
  const correct = [], wrong = [], missed = [];
  for (const pt of visit.points) {
    const given = raw[pt.id] ?? raw[pt.category] ?? raw[pt.title];
    if (String(given ?? '') === String(pt.correct)) correct.push(pt.id);
    else { wrong.push(pt.id); missed.push({ id: pt.id, category: pt.category, expected: pt.correct, given: given ?? null }); }
  }
  const valueOf = (id) => {
    const pt = visit.points.find((x) => x.id === id);
    const given = raw[pt?.id] ?? raw[pt?.category] ?? raw[pt?.title];
    return String(given ?? pt?.correct ?? '');
  };
  const energyOk = correct.includes('energia'), cameraOk = correct.includes('cameras');
  const netOk = correct.includes('internet'), riskOk = correct.includes('riscos');
  const passageOk = correct.includes('passagem'), contOk = correct.includes('contingencia');
  const answerCont = valueOf('contingencia');
  const constraints = {
    version: VENUE_VERSION, phase: p.id,
    outlets: energyOk ? m.outlets : Math.max(1, m.outlets - 1),
    houseMixAt: correct.includes('house-mix') ? m.houseMixAt : 'desconhecido',
    cameraFar: cameraOk ? m.cameraFar : Math.max(m.cameraFar, 3),
    hdmiMax: m.hdmiMax,
    minSdiDistance: m.hdmiMax,
    maxDistance: m.maxDistance,
    internet: netOk ? m.internet : 'desconhecida',
    space: correct.includes('espaco') ? m.space : 'desconhecido',
    passage: passageOk ? m.passage : 'restrita',
    risk: riskOk ? m.risk : 'nao-identificado',
    // Informação captada vira exigência verificável na montagem.
    requiresBackupPower: riskOk && m.risk === 'energia' ? true : answerCont === 'nobreak',
    requiresBackupInternet: (contOk && answerCont === 'modem-4g') || !netOk,
    cameraDistanceBonus: cameraOk ? 0 : 8,
    cableLengthBonus: passageOk ? 0 : 4,
    missed
  };
  const score = Math.round((correct.length / Math.max(1, visit.points.length)) * 100) / 100;
  return {
    version: VENUE_VERSION, phase: p.id,
    ok: score >= 0.8, score, total: visit.points.length,
    correct, wrong, missed, constraints,
    messages: [
      `${correct.length}/${visit.points.length} pontos da visita identificados.`,
      ...missed.map((x) => `Não anotado: ${x.category} (esperado ${x.expected}).`)
    ]
  };
}

// Aplica as consequências sem mutar a planta recebida.
export function applyVisit(venue, constraints) {
  if (!venue || !constraints) return venue;
  const zones = (venue.zones || []).map((z) => {
    const relevant = ['house-mix', 'palco', 'energia', 'controle', 'racks'].includes(z.id);
    return relevant && Number.isFinite(Number(constraints.outlets))
      ? { ...z, outlets: Math.max(1, Math.round(Number(constraints.outlets))) }
      : { ...z };
  });
  const cameraBonus = num(constraints.cameraDistanceBonus);
  const placements = (venue.placements || []).map((p) => p.zoneId === 'cameras' && cameraBonus
    ? { ...p, x: round(Math.min(FLOOR.width - 0.5, p.x + cameraBonus), 1) }
    : { ...p });
  const byUid = new Map(placements.map((p) => [p.uid, p]));
  const cables = (venue.cables || []).map((c) => {
    const a = byUid.get(c.from?.uid), b = byUid.get(c.to?.uid);
    return { ...c, length: a && b ? distanceBetween(a, b) : num(c.length) };
  });
  return {
    ...venue, zones, placements, cables,
    visit: { ...constraints },
    measurements: { ...(venue.measurements || {}), ...(constraints.outlets != null ? { outlets: constraints.outlets } : {}) }
  };
}

export function buildVenue(phase, seed = 1, constraints = null) {
  const p = resolvePhase(phase);
  const s = seedOf(seed);
  const ids = Array.isArray(p.venue) && p.venue.length ? p.venue : DEFAULT_VENUE;
  const venue = {
    version: VENUE_VERSION,
    id: p.id || 'custom',
    phase: p.id || null,
    seed: s,
    zones: VENUE_ZONES.map((z) => ({ ...z })),
    measurements: deriveMeasurements(p, s),
    placements: [],
    cables: [],
    visit: null
  };
  venue.placements = ids.map((type) => makePlacement(venue, { uid: type, type }, { fixed: true }));
  return constraints ? applyVisit(venue, constraints) : venue;
}

// A bancada continua sendo a fonte da verdade: um uid -> uma posição, nada mais.
export function venueFromBench(bench, phase, options = {}) {
  const base = options.venue || buildVenue(phase, options.seed ?? 1, options.constraints ?? null);
  const devices = Array.isArray(bench?.devices) ? bench.devices : [];
  const placed = new Map(base.placements.map((p) => [p.uid, p]));
  const placements = devices.map((d) => {
    const uid = text(d?.uid || d?.type);
    // x/y da bancada são pixels do editor de cards, NÃO metros: a planta é quem
    // define a posição física. Por isso nunca copiamos x/y do device aqui.
    return placed.has(uid) ? { ...placed.get(uid) } : makePlacement(base, d);
  });
  const byUid = new Map(placements.map((p) => [p.uid, p]));
  const cables = (Array.isArray(bench?.cables) ? bench.cables : []).map((c) => {
    const a = byUid.get(c?.from?.uid), b = byUid.get(c?.to?.uid);
    return { ...c, length: a && b ? distanceBetween(a, b) : num(c?.length) };
  });
  return {
    ...base,
    placements,
    cables,
    measurements: { ...base.measurements, devices: devices.length, cables: cables.length }
  };
}

// Distância em metros no piso. Pontos inválidos viram 0 (não inventa medida).
export function distanceBetween(a, b) {
  const pa = a?.placement || a, pb = b?.placement || b;
  const x1 = Number(pa?.x), y1 = Number(pa?.y), x2 = Number(pb?.x), y2 = Number(pb?.y);
  if (![x1, y1, x2, y2].every(Number.isFinite)) return 0;
  return round(Math.hypot(x2 - x1, y2 - y1), 2);
}

// C03: limites POR CENÁRIO. A fase pode declarar `cableLimits` (ex.: uma planta
// com HDMI curto); se não declarar, usamos o que a visita técnica derivou
// (`measurements.hdmiMax`, `visit.minSdiDistance`) e só então o perfil didático
// universal. Nada é inventado: fases antigas mantêm exatamente o limite antigo.
export function phaseCableLimits(phase, seed = 1) {
  const p = resolvePhase(phase);
  const m = deriveMeasurements(p, seedOf(seed));
  const declared = p.cableLimits || p.venueLimits || {};
  const limits = {};
  for (const type of Object.keys(CABLE_LIMITS)) {
    limits[type] = Number.isFinite(Number(declared[type])) ? Number(declared[type])
      : type === 'hdmi' && Number.isFinite(m.hdmiMax) ? m.hdmiMax
        : cableLimit(type);
  }
  return limits;
}

export function cableLimitsFor(venue) {
  const declared = venue?.limits || venue?.measurements?.cableLimits || {};
  const limits = {};
  for (const type of Object.keys(CABLE_LIMITS)) {
    limits[type] = Number.isFinite(Number(declared[type])) ? Number(declared[type])
      : type === 'hdmi' && Number.isFinite(venue?.measurements?.hdmiMax) ? venue.measurements.hdmiMax
        : type === 'hdmi' && Number.isFinite(venue?.visit?.minSdiDistance) ? venue.visit.minSdiDistance
          : cableLimit(type);
  }
  return limits;
}

export function cableLengths(venue, catalog = CATALOG) {
  const byUid = new Map((venue?.placements || []).map((p) => [p.uid, p]));
  const bonus = num(venue?.visit?.cableLengthBonus);
  const limits = cableLimitsFor(venue);
  return (venue?.cables || []).map((c) => {
    const a = byUid.get(c?.from?.uid), b = byUid.get(c?.to?.uid);
    const base = a && b ? distanceBetween(a, b) : num(c?.length);
    const length = round(base + (a && b ? bonus : 0), 2);
    const limit = limits[c?.type] ?? cableLimit(c?.type);
    return {
      id: c?.id ?? null, type: c?.type ?? null,
      from: c?.from?.uid ?? null, to: c?.to?.uid ?? null,
      length, limit, over: limit != null && length > limit,
      label: PORTS[c?.type]?.label ?? text(c?.type)
    };
  });
}

const needsAc = (def, device) => {
  if (!def) return false;
  if ((def.ports || []).some((p) => p.dir === 'in' && p.type === 'ac')) return true;
  const groups = Array.isArray(def.altReq) ? def.altReq : [];
  return groups.some((g) => Array.isArray(g) && g.includes('in-ac-1'));
};
const declaredUse = (def) => {
  if (!def) return null;
  if (Number.isFinite(Number(def.consumption))) return Number(def.consumption);
  if (Number.isFinite(Number(def.power))) return Number(def.power);
  return null;
};

// Consumo por zona: só valores declarados no catálogo; equipamentos sem
// consumo aparecem em `unknown` com 0 (regra do motor: não inventar VA).
export function powerZones(venue, catalog = CATALOG) {
  const byZone = new Map((venue?.zones || []).map((z) => [z.id, {
    id: z.id, name: z.name, outlets: Number(z.outlets) || 0,
    devices: [], sources: 0, consumers: [], load: 0, unknown: [], overloaded: false
  }]));
  for (const p of venue?.placements || []) {
    const z = byZone.get(p.zoneId);
    if (!z) continue;
    const def = catalog[p.type] || CATALOG[p.type] || null;
    const isSource = def?.capacityVa > 0 || (def?.ports || []).some((port) => port.dir === 'out' && port.type === 'ac');
    if (isSource) z.sources += 1;
    const use = declaredUse(def);
    if (use == null) {
      // Mesma regra do motor: fonte sem consumo declarado não é "desconhecida";
      // consumidor sem valor declarado entra em unknown com 0, sem inventar VA.
      if (!isSource) z.unknown.push(p.uid);
    } else {
      z.consumers.push({ uid: p.uid, power: use });
      z.load = round(z.load + use, 2);
    }
    if (needsAc(def, p)) z.devices.push(p.uid);
  }
  return [...byZone.values()].map((z) => ({ ...z, overloaded: z.devices.length > z.outlets }));
}

function backupPower(venue, catalog) {
  return (venue?.placements || []).some((p) => {
    const def = catalog[p.type] || CATALOG[p.type];
    return BACKUP_POWER.has(p.type) || Boolean(def && !def.fixed && def.capacityVa > 0);
  });
}
function backupInternet(venue, catalog) {
  return (venue?.placements || []).some((p) => {
    const def = catalog[p.type] || CATALOG[p.type];
    return Boolean(def && !def.fixed && (def.roles || []).includes('internet'));
  });
}

// Problemas de planejamento (não são erros de encaixe do motor):
// comprimento, pontos de energia, pontas sem planta e restrições da visita.
export function venueProblems(venue, catalog = CATALOG) {
  const problems = [];
  const byUid = new Map((venue?.placements || []).map((p) => [p.uid, p]));
  for (const c of cableLengths(venue, catalog)) {
    if (!c.from || !c.to) continue;
    if (!byUid.has(c.from) || !byUid.has(c.to)) {
      problems.push({ kind: 'placement', id: c.id, msg: `Cabo ${c.id}: ponta sem posição na planta.` });
      continue;
    }
    if (c.over) problems.push({
      kind: 'length', id: c.id, type: c.type, length: c.length, limit: c.limit,
      msg: `Cabo ${c.label} com ${c.length} m passa do recomendado (${c.limit} m).`
    });
  }
  for (const z of powerZones(venue, catalog)) {
    if (z.overloaded) problems.push({
      kind: 'power', id: z.id, devices: z.devices.length, outlets: z.outlets,
      msg: `${z.name}: ${z.devices.length} equipamentos pedem energia e há só ${z.outlets} tomadas.`
    });
  }
  const hasInternet = (venue?.placements || []).some((p) =>
    (catalog[p.type] || CATALOG[p.type] || {}).roles?.includes('internet'));
  if (!hasInternet) problems.push({ kind: 'internet', msg: 'A planta não tem ponto de internet.' });
  const v = venue?.visit;
  if (v?.requiresBackupPower && !backupPower(venue, catalog)) problems.push({
    kind: 'contingency', id: 'backup-power', msg: 'A visita identificou risco de energia: leve nobreak ou gerador.'
  });
  if (v?.requiresBackupInternet && !backupInternet(venue, catalog)) problems.push({
    kind: 'contingency', id: 'backup-internet', msg: 'A visita pediu contingência de internet: leve um link alternativo.'
  });
  if (v?.minSdiDistance != null && (venue?.cables || []).some((c) => {
    const a = byUid.get(c.from?.uid), b = byUid.get(c.to?.uid);
    return c.type === 'hdmi' && a && b && distanceBetween(a, b) > v.minSdiDistance;
  })) problems.push({
    kind: 'restriction', id: 'hdmi-long', msg: `Cabo HDMI passa de ${v.minSdiDistance} m: use SDI ou conversor.`
  });
  return problems;
}

/* ---------- documentação derivada do estado real ---------- */

const devicesOf = (venue, bench) => {
  if (Array.isArray(bench?.devices) && bench.devices.length) return bench.devices;
  return (venue?.placements || []).map((p) => ({ uid: p.uid, type: p.type, x: p.x, y: p.y }));
};
const cablesOf = (venue, bench) => {
  if (Array.isArray(venue?.cables) && venue.cables.length) return venue.cables;
  return Array.isArray(bench?.cables) ? bench.cables : [];
};
const nameOf = (type, catalog) => (catalog[type] || CATALOG[type] || {}).name || type;

export function exportDiagram(venue, bench, catalog = CATALOG) {
  const v = venue || buildVenue(null, 1);
  const scale = 20; // 1 m = 20 px
  const px = (n) => round(num(n) * scale, 1);
  const zoneColor = {
    palco: '#3a2a1a', iluminacao: '#3a3218', backstage: '#2a2434', cameras: '#1f3546',
    teloes: '#243746', plateia: '#1e2e2a', energia: '#3a211f', 'house-mix': '#1e2c3d',
    controle: '#232e3d', racks: '#2b2637', internet: '#1c3526'
  };
  const parts = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${px(FLOOR.width)} ${px(FLOOR.depth + 3)}" role="img" aria-label="Planta física da produção">`,
    '<title>Planta física da produção</title>',
    `<desc>Fase ${esc(v.id)}. Zonas, equipamentos da bancada e cabos com comprimentos medidos.</desc>`,
    `<rect width="100%" height="100%" fill="#111820"/>`
  ];
  for (const z of v.zones || []) {
    parts.push(`<g data-zone="${esc(z.id)}"><rect x="${px(z.x)}" y="${px(z.y)}" width="${px(z.w)}" height="${px(z.h)}" rx="6" fill="${zoneColor[z.id] || '#26303b'}" stroke="#59687a" stroke-width="1.5"/>` +
      `<text x="${px(z.x) + 8}" y="${px(z.y) + 18}" fill="#e8eef6" font-family="sans-serif" font-size="13">${esc(z.name)}</text>` +
      `<text x="${px(z.x) + 8}" y="${px(z.y) + 34}" fill="#9aa8b8" font-family="sans-serif" font-size="11">${z.outlets} tomada(s)</text></g>`);
  }
  const byUid = new Map((v.placements || []).map((p) => [p.uid, p]));
  const cables = cablesOf(v, bench);
  for (const c of cables) {
    const a = byUid.get(c.from?.uid), b = byUid.get(c.to?.uid);
    if (!a || !b) continue;
    const color = PORTS[c.type]?.color || '#8b949e';
    parts.push(`<line data-cable="${esc(c.id)}" x1="${px(a.x)}" y1="${px(a.y)}" x2="${px(b.x)}" y2="${px(b.y)}" stroke="${color}" stroke-width="2" opacity="0.85"/>`);
  }
  for (const p of v.placements || []) {
    parts.push(`<g data-uid="${esc(p.uid)}"><rect x="${px(p.x) - 6}" y="${px(p.y) - 6}" width="12" height="12" rx="3" fill="#f0f4f8" stroke="#0b1016"/>` +
      `<text x="${px(p.x) + 10}" y="${px(p.y) + 4}" fill="#dbe4ee" font-family="sans-serif" font-size="10">${esc(p.uid)}</text></g>`);
  }
  let lx = 10;
  for (const type of ['hdmi', 'sdi', 'xlr', 'rj45', 'ac']) {
    parts.push(`<rect x="${lx}" y="${px(FLOOR.depth) + 8}" width="12" height="12" fill="${PORTS[type]?.color || '#888'}"/>` +
      `<text x="${lx + 17}" y="${px(FLOOR.depth) + 19}" fill="#c9d4e0" font-family="sans-serif" font-size="12">${PORTS[type]?.label || type}</text>`);
    lx += 100;
  }
  parts.push('</svg>');
  return parts.join('\n');
}

export function exportBom(venue, bench, catalog = CATALOG) {
  const devices = devicesOf(venue, bench);
  const cables = cablesOf(venue, bench);
  const state = { devices, cables };
  let total = 0, gear = 0;
  const items = devices.map((d) => {
    const def = catalog[d.type] || CATALOG[d.type] || { name: d.type, price: 0, cat: '' };
    gear += Number(def.price) || 0;
    total += Number(def.price) || 0;
    return {
      uid: d.uid, type: d.type, name: def.name || d.type, category: def.cat || '',
      price: Number(def.price) || 0, quantity: 1, fixed: Boolean(def.fixed)
    };
  });
  for (const c of cables) if (PORTS[c.type]) total += (PORTS[c.type].cost || 0);
  const safeCatalog = devices.every((d) => catalog[d.type]) ? catalog : CATALOG;
  const b = bill(safeCatalog, state);
  return JSON.stringify({
    version: VENUE_VERSION, kind: 'bom', phase: venue?.id ?? null,
    source: 'bancada', items,
    totals: { items: items.length, gears: gear, cableCost: b.cableCost, total: b.total, computedTotal: total },
    note: 'Diárias fictícias da moeda do jogo; nenhum item é inventado pela planta.'
  }, null, 2);
}

const csvCell = (v) => {
  const s = String(v ?? '');
  return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function exportCableList(venue, bench, catalog = CATALOG) {
  const lengths = new Map(cableLengths(venue).map((c) => [c.id, c]));
  const cables = cablesOf(venue, bench);
  const rows = [['id', 'tipo', 'origem', 'porta_origem', 'destino', 'porta_destino', 'comprimento_m', 'limite_m', 'status', 'custo']];
  for (const c of cables) {
    const l = lengths.get(c.id) || cableLengths({ ...venue, cables: [c] })[0] || {};
    rows.push([
      c.id, PORTS[c.type]?.label || c.type,
      c.from?.uid ?? '', c.from?.port ?? '', c.to?.uid ?? '', c.to?.port ?? '',
      l.length ?? '', l.limit ?? '', l.over ? 'ACIMA DO LIMITE' : 'ok', PORTS[c.type]?.cost ?? 0
    ]);
  }
  return '\uFEFF' + rows.map((r) => r.map(csvCell).join(';')).join('\r\n') + '\r\n';
}

export function exportPortMap(venue, bench, catalog = CATALOG) {
  const devices = devicesOf(venue, bench);
  const cables = cablesOf(venue, bench);
  const used = (uid, port) => cables.some((c) =>
    (c.from?.uid === uid && c.from?.port === port) || (c.to?.uid === uid && c.to?.port === port));
  return JSON.stringify({
    version: VENUE_VERSION, kind: 'port-map', phase: venue?.id ?? null,
    devices: devices.map((d) => {
      const def = catalog[d.type] || CATALOG[d.type] || {};
      const zone = (venue?.placements || []).find((p) => p.uid === d.uid);
      return {
        uid: d.uid, type: d.type, name: nameOf(d.type, catalog),
        zone: zone?.zoneId ?? null,
        ports: (def.ports || []).map((p) => ({ ...p, usedBy: used(d.uid, p.id) ? 'cabo' : null }))
      };
    }),
    connections: cables.map((c) => ({ id: c.id, type: c.type, from: c.from ?? null, to: c.to ?? null }))
  }, null, 2);
}

export function exportChecklist(venue, bench, catalog = CATALOG) {
  const devices = devicesOf(venue, bench);
  const cables = cablesOf(venue, bench);
  const problems = venueProblems(venue || {}, catalog);
  const lines = [
    `<section class="onair-checklist" data-phase="${esc(venue?.id)}">`,
    `<h3>Checklist de montagem · ${esc(venue?.id || 'local')}</h3>`,
    `<p>${devices.length} equipamento(s), ${cables.length} cabo(s), ${(venue?.zones || []).length} zonas.</p>`,
    '<ul>'
  ];
  for (const z of powerZones(venue || {}, catalog)) {
    lines.push(`<li data-zone="${esc(z.id)}">${esc(z.name)}: ${z.devices.length}/${z.outlets} tomadas usadas, ${z.load} VA declarados${z.overloaded ? ' — sobrecarga de pontos' : ''}.</li>`);
  }
  for (const c of cableLengths(venue || {})) {
    lines.push(`<li data-cable="${esc(c.id)}">${esc(c.label)} ${c.from} → ${c.to}: ${c.length} m${c.over ? ' — acima do limite' : ''}.</li>`);
  }
  for (const p of problems) lines.push(`<li class="problem" data-kind="${esc(p.kind)}">${esc(p.msg)}</li>`);
  if (!problems.length) lines.push('<li>Sem problemas de planta encontrados.</li>');
  lines.push('</ul></section>');
  return lines.join('\n');
}

export function exportContingency(venue, bench, catalog = CATALOG) {
  const devices = devicesOf(venue, bench);
  const problems = venueProblems(venue || {}, catalog);
  const visit = venue?.visit || null;
  const actions = [];
  if (visit?.requiresBackupPower && !backupPower({ placements: devices.map((d) => ({ ...d, type: d.type })) }, catalog)) {
    actions.push({ id: 'backup-power', action: 'Levar nobreak ou gerador', item: 'nobreak' });
  }
  if (visit?.requiresBackupInternet && !backupInternet({ placements: devices.map((d) => ({ ...d, type: d.type })) }, catalog)) {
    actions.push({ id: 'backup-internet', action: 'Levar link alternativo', item: 'modem-4g' });
  }
  for (const p of problems.filter((x) => x.kind === 'length' || x.kind === 'restriction')) {
    actions.push({ id: p.id ?? 'cabo', action: 'Trocar HDMI por SDI/fibra ou encurtar o caminho', item: 'conv-hdmi-sdi' });
  }
  for (const id of visit?.missed || []) actions.push({ id: id.id, action: `Refazer a pergunta de ${id.category}`, item: null });
  return JSON.stringify({
    version: VENUE_VERSION, kind: 'contingency', phase: venue?.id ?? null,
    visit: visit ? {
      outlets: visit.outlets, passage: visit.passage, internet: visit.internet,
      requiresBackupPower: Boolean(visit.requiresBackupPower),
      requiresBackupInternet: Boolean(visit.requiresBackupInternet),
      missed: visit.missed || []
    } : null,
    problems: problems.map((p) => ({ kind: p.kind, id: p.id ?? null, msg: p.msg })),
    actions
  }, null, 2);
}

export const VENUE_EXPORTS = Object.freeze({
  diagram: exportDiagram, bom: exportBom, cableList: exportCableList,
  portMap: exportPortMap, checklist: exportChecklist, contingency: exportContingency
});
