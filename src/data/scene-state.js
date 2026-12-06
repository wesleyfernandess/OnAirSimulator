// Contrato híbrido 2D/3D: UM estado canônico, sem inventário duplicado.
//
// A bancada 2D (`bench`) continua sendo a fonte da verdade de inventário e de
// sinal. A camada 3D só acrescenta pose (posição/rotação no espaço), uma bandeira
// de energia explícita e metadados de cabos. Toda função é pura: devolve um novo
// estado e nunca muta o que recebeu. O motor lógico (src/engine/graph.js) é a
// autoridade sobre `active`/`air`; aqui apenas lemos o resultado dele.
//
// Convenção de coordenadas: x/z são o piso em metros, y é a altura em metros.
// x/y da bancada são PIXELS do editor de cards e NÃO são metros (ver
// src/data/venues.js:291-301); por isso nunca os copiamos para a pose.
import { PORTS, carriesSignal } from './ports.js';
import { computeActive, onAir } from '../engine/graph.js';

export const SCENE_STATE_VERSION = 1;
export const VIEWS = Object.freeze(['iso', 'top', 'perspective', 'inspect']);
export const PROFILES = Object.freeze(['equilibrado', 'economico', 'alto']);

const PORT_SPACING = 0.18;   // metros entre portas na face de um equipamento
const DEVICE_HEIGHT = 0.9;   // altitude padrão da bancada
const GRID_STEP = 2;         // metros entre equipamentos sem planta
const LENGTH_FREE_M = 5;     // trecho já incluído no preço da diária do cabo
const LENGTH_STEP_M = 10;    // cobrança extra a cada 10 m

const isObject = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
const finite = (v, fallback) => {
  if (typeof v === 'number') return Number.isFinite(v) ? v : fallback;
  if (v === null || v === undefined || v === '') return fallback;
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
};
const round = (v, digits = 3) => {
  const f = 10 ** digits;
  return Math.round(v * f) / f;
};
const numberSuffix = (id) => {
  const m = String(id ?? '').match(/(\d+)$/);
  return m ? Number(m[1]) : 1;
};
const refKey = (ref) => `${ref.uid}::${ref.port}`;
const pairKey = (a, b) => [refKey(a), refKey(b)].sort().join('|');
const stableId = (text) => {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  return `lnk-${(h >>> 0).toString(36)}`;
};

export function normalizeRef(ref) {
  if (typeof ref === 'string') {
    const at = ref.indexOf('::');
    if (at <= 0 || at === ref.length - 1) return null;
    return { uid: ref.slice(0, at), port: ref.slice(at + 2) };
  }
  if (!isObject(ref)) return null;
  const uid = ref.uid, port = ref.port ?? ref.portId;
  if (typeof uid !== 'string' || typeof port !== 'string' || !uid || !port) return null;
  return { uid, port };
}

function sanitizeBench(bench) {
  const source = isObject(bench) ? bench : {};
  return {
    ...source,
    devices: (Array.isArray(source.devices) ? source.devices : []).map((d) => ({ ...(isObject(d) ? d : {}) })),
    cables: (Array.isArray(source.cables) ? source.cables : []).map((c) => ({ ...(isObject(c) ? c : {}) })),
  };
}

function normalizeVenue(venue, catalog, bench) {
  const objectVenue = !Array.isArray(venue) && isObject(venue) ? venue : {};
  const placements = [];
  const seen = new Set();
  const add = (p) => {
    const uid = p?.uid;
    if (typeof uid !== 'string' || !uid || seen.has(uid)) return;
    seen.add(uid);
    placements.push({
      uid,
      type: typeof p.type === 'string' ? p.type : null,
      fixed: p.fixed !== false,
      x: finite(p.x, 0),
      y: finite(p.z ?? p.height, DEVICE_HEIGHT),
      z: finite(p.y, 0),
      rotationY: finite(p.rotationY, 0),
      zoneId: p.zoneId ?? null,
    });
  };
  // Briefings declaram `venue` como ARRAY de tipos fixos. Não duplicamos uid:
  // se a bancada já tem o equipamento fixo, a planta reusa o uid dele.
  if (Array.isArray(venue)) {
    for (const type of venue) {
      if (typeof type !== 'string' || !type) continue;
      const existing = bench.devices.find((d) => d.type === type && catalog?.[type]?.fixed);
      add({ uid: existing?.uid || `venue:${type}`, type, fixed: true });
    }
  }
  for (const p of Array.isArray(objectVenue.placements) ? objectVenue.placements : []) add(p);
  return {
    id: objectVenue.id ?? null,
    phase: objectVenue.phase ?? null,
    placements,
    zones: (Array.isArray(objectVenue.zones) ? objectVenue.zones : []).map((z) => ({ ...z })),
    measurements: { ...(isObject(objectVenue.measurements) ? objectVenue.measurements : {}) },
    limits: { ...(isObject(objectVenue.limits) ? objectVenue.limits : {}) },
    visit: { ...(isObject(objectVenue.visit) ? objectVenue.visit : {}) },
    bounds: { width: 20, depth: 12, ...(isObject(objectVenue.bounds) ? objectVenue.bounds : {}) },
  };
}

// Uma UID -> uma entrada. A bancada vem primeiro; a planta só acrescenta itens
// que nela não existem. Nenhum equipamento é clonado para "inventário 3D".
export function devicesOf(state) {
  const out = [], seen = new Set();
  const catalog = state?.catalog || {};
  for (const d of state?.bench?.devices || []) {
    const uid = d?.uid;
    if (typeof uid !== 'string' || !uid || seen.has(uid)) continue;
    seen.add(uid);
    out.push({ uid, type: d.type ?? null, source: 'bench', fixed: Boolean(catalog[d.type]?.fixed), roles: catalog[d.type]?.roles || [] });
  }
  for (const p of state?.venue?.placements || []) {
    if (typeof p?.uid !== 'string' || !p.uid || seen.has(p.uid)) continue;
    seen.add(p.uid);
    out.push({ uid: p.uid, type: p.type ?? null, source: 'venue', fixed: p.fixed !== false, roles: catalog[p.type]?.roles || [] });
  }
  return out;
}

function poseFor(state, device, index) {
  const placement = (state.venue?.placements || []).find((p) => p.uid === device.uid);
  const gridX = (index % 6) * GRID_STEP;
  const gridZ = Math.floor(index / 6) * GRID_STEP;
  return {
    x: round(placement ? placement.x : gridX),
    y: round(placement ? placement.y : DEVICE_HEIGHT),
    z: round(placement ? placement.z : gridZ),
    rotationY: round(placement ? placement.rotationY : 0),
  };
}

function effectivePose(state, uid) {
  const index = devicesOf(state).findIndex((d) => d.uid === uid);
  const device = devicesOf(state)[index];
  const fallback = device ? poseFor(state, device, Math.max(0, index)) : { x: 0, y: DEVICE_HEIGHT, z: 0, rotationY: 0 };
  const p = state?.poses?.[uid];
  if (!p) return fallback;
  return {
    x: finite(p.x, fallback.x), y: finite(p.y, fallback.y),
    z: finite(p.z, fallback.z), rotationY: finite(p.rotationY, fallback.rotationY),
  };
}

function linksFromBench(bench) {
  return (bench.cables || []).map((c, i) => {
    const from = normalizeRef(c.from), to = normalizeRef(c.to);
    const id = String(c.id ?? `lnk-${i + 1}`);
    return { id, cableId: id, from, to, type: c.type ?? null, declared: true };
  }).filter((l) => l.from && l.to);
}

export function createSceneState({ bench, venue, catalog } = {}) {
  const canonical = sanitizeBench(bench);
  const state = {
    version: SCENE_STATE_VERSION,
    revision: 0,
    bench: canonical,
    catalog: isObject(catalog) ? catalog : {},
    venue: normalizeVenue(venue, catalog, canonical),
    poses: {},
    power: {},
    links: [],
    selected: null,
    view: 'iso',
    profile: 'equilibrado',
    reducedMotion: false,
  };
  state.links = linksFromBench(canonical);
  devicesOf(state).forEach((d, i) => {
    // Um save 2D pode trazer a pose 3D em `scene`; x/y da bancada seguem sendo pixels.
    const declared = canonical.devices.find((b) => b.uid === d.uid)?.scene;
    state.poses[d.uid] = declared && isObject(declared)
      ? {
        x: round(finite(declared.x, 0)), y: round(finite(declared.y, DEVICE_HEIGHT)),
        z: round(finite(declared.z, 0)), rotationY: round(finite(declared.rotationY, 0)),
      }
      : poseFor(state, d, i);
  });
  return state;
}

export function setDevicePose(state, uid, pose) {
  if (!isObject(state) || !isObject(pose) || !devicesOf(state).some((d) => d.uid === uid)) return state;
  const current = effectivePose(state, uid);
  const next = {
    x: round(finite(pose.x, current.x)), y: round(finite(pose.y, current.y)),
    z: round(finite(pose.z, current.z)), rotationY: round(finite(pose.rotationY, current.rotationY)),
  };
  return { ...state, poses: { ...state.poses, [uid]: next }, revision: state.revision + 1 };
}

export function setDevicePower(state, uid, on) {
  if (!isObject(state) || !devicesOf(state).some((d) => d.uid === uid)) return state;
  const value = Boolean(on);
  return {
    ...state,
    revision: state.revision + 1,
    power: { ...state.power, [uid]: value },
    // Espelhado na bancada: a mesma UIDs e a mesma bandeira nas 2 representações.
    bench: {
      ...state.bench,
      devices: state.bench.devices.map((d) => (d.uid === uid ? { ...d, power: value } : d)),
    },
  };
}

export function portWorldPosition(state, uid, portId) {
  if (!isObject(state)) return null;
  const device = devicesOf(state).find((d) => d.uid === uid);
  if (!device) return null;
  const ports = state.catalog?.[device.type]?.ports;
  if (!Array.isArray(ports) || !ports.some((p) => p?.id === portId)) return null;
  const pose = effectivePose(state, uid);
  const index = numberSuffix(portId);
  const localX = (index - (ports.length + 1) / 2) * PORT_SPACING;
  const c = Math.cos(pose.rotationY), s = Math.sin(pose.rotationY);
  return {
    x: round(pose.x + localX * c),
    y: round(pose.y),
    z: round(pose.z - localX * s),
  };
}

export function linkEndpoints(state, from, to) {
  if (!isObject(state)) return state;
  const a = normalizeRef(from), b = normalizeRef(to);
  if (!a || !b) return state;
  const known = devicesOf(state);
  const valid = (r) => known.some((d) => d.uid === r.uid)
    && (state.catalog?.[dType(known, r.uid)]?.ports || []).some((p) => p?.id === r.port);
  if (!valid(a) || !valid(b)) return state;
  const key = pairKey(a, b);
  if (state.links.some((l) => pairKey(l.from, l.to) === key)) return state; // sem duplicação
  const cable = state.bench.cables.find((c) => pairKey(normalizeRef(c.from), normalizeRef(c.to)) === key);
  const id = String(cable?.id ?? stableId(key));
  if (state.links.some((l) => l.id === id)) return state;
  return {
    ...state, revision: state.revision + 1,
    links: [...state.links, { id, cableId: id, from: a, to: b, type: cable?.type ?? null, declared: Boolean(cable) }],
  };
}

const dType = (devices, uid) => devices.find((d) => d.uid === uid)?.type;

function endpointsOf(state, cableId) {
  const link = state.links.find((l) => l.id === String(cableId));
  if (link) return link;
  const cable = state.bench.cables.find((c) => String(c.id) === String(cableId));
  if (!cable) return null;
  return { id: String(cable.id), from: normalizeRef(cable.from), to: normalizeRef(cable.to), type: cable.type ?? null };
}

export function cableLength(state, cableId) {
  const link = endpointsOf(state, cableId);
  if (!link?.from || !link?.to) return null;
  const a = portWorldPosition(state, link.from.uid, link.from.port);
  const b = portWorldPosition(state, link.to.uid, link.to.port);
  if (!a || !b) return null;
  const bonus = finite(state.venue?.visit?.cableLengthBonus, 0);
  return round(Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) + bonus, 2);
}

export function cableCost(state, cableId) {
  const link = endpointsOf(state, cableId);
  if (!link) return 0;
  const base = finite(PORTS[link.type]?.cost, 0);
  const length = cableLength(state, cableId);
  if (length == null) return round(base, 2);
  const extra = Math.max(0, Math.ceil((length - LENGTH_FREE_M) / LENGTH_STEP_M));
  return round(base + extra, 2);
}

export function syncFrom2D(state, bench) {
  if (!isObject(state)) return state;
  const fresh = createSceneState({ bench, venue: state.venue, catalog: state.catalog });
  const alive = new Set(devicesOf(fresh).map((d) => d.uid));
  // Equipamento novo entra com pose padrão; sobreviventes mantêm a pose 3D.
  const poses = { ...fresh.poses };
  const power = { ...fresh.power };
  for (const uid of Object.keys(state.poses || {})) if (alive.has(uid)) poses[uid] = state.poses[uid];
  for (const uid of Object.keys(state.power || {})) if (alive.has(uid)) power[uid] = state.power[uid];
  for (const d of fresh.bench.devices) if (d.power !== undefined && alive.has(d.uid)) power[d.uid] = Boolean(d.power);
  const kept = fresh.links.filter((l) => state.links.some((old) => old.id === l.id));
  const extra = state.links.filter((l) => !l.declared && !kept.some((k) => k.id === l.id)
    && alive.has(l.from?.uid) && alive.has(l.to?.uid));
  return {
    ...fresh, revision: state.revision + 1, poses, power,
    links: [...kept, ...extra],
    selected: alive.has(state.selected) ? state.selected : null,
    view: state.view, profile: state.profile, reducedMotion: state.reducedMotion,
  };
}

export function to2DBench(state) {
  if (!isObject(state)) return { devices: [], cables: [] };
  const bench = state.bench || {};
  return {
    ...bench,
    devices: (bench.devices || []).map((d) => {
      const next = { ...d };
      const p = state.poses?.[d.uid];
      // Nunca sobrescreve x/y: na bancada eles são PIXELS, a pose é em metros.
      if (p) next.scene = {
        x: round(finite(p.x, 0)), y: round(finite(p.y, DEVICE_HEIGHT)),
        z: round(finite(p.z, 0)), rotationY: round(finite(p.rotationY, 0)),
      };
      if (Object.prototype.hasOwnProperty.call(state.power || {}, d.uid)) next.power = Boolean(state.power[d.uid]);
      return next;
    }),
    cables: (bench.cables || []).map((c) => ({ ...c })),
  };
}

export function sceneSummary(state) {
  if (!isObject(state)) {
    return { version: SCENE_STATE_VERSION, revision: 0, devices: [], cables: [], metrics: {}, engine: { active: [], air: [] } };
  }
  let active = new Map(), air = new Set();
  try {
    active = computeActive(state.catalog || {}, state.bench || { devices: [], cables: [] });
    air = onAir(state.catalog || {}, state.bench || { devices: [], cables: [] }, active);
  } catch { /* bancada malformada não derruba a renderização */ }
  const devices = devicesOf(state).map((d) => {
    const pose = effectivePose(state, d.uid);
    const powered = state.power?.[d.uid] !== false;
    const ports = ((state.catalog?.[d.type]?.ports) || []).map((p) => ({
      id: p.id, type: p.type, dir: p.dir, world: portWorldPosition(state, d.uid, p.id),
    }));
    return {
      uid: d.uid, type: d.type, source: d.source, fixed: d.fixed, roles: d.roles,
      x: pose.x, y: pose.y, z: pose.z, rotationY: pose.rotationY,
      powered, active: active.get(d.uid) === true, inAir: powered && air.has(d.uid),
      ports,
    };
  });
  const cables = state.links.map((l) => {
    const length = cableLength(state, l.id);
    const fromPowered = state.power?.[l.from?.uid] !== false;
    const toPowered = state.power?.[l.to?.uid] !== false;
    return {
      id: l.id, type: l.type, from: l.from, to: l.to, declared: Boolean(l.declared),
      length, cost: cableCost(state, l.id),
      live: Boolean(carriesSignal(l.type) && fromPowered && toPowered && air.has(l.from?.uid) && air.has(l.to?.uid)),
    };
  });
  const lengths = cables.map((c) => c.length).filter(Number.isFinite);
  const limits = state.venue?.limits || {};
  const overLimit = cables.filter((c) => {
    const limit = limits[c.type] ?? (c.type === 'hdmi' ? state.venue?.measurements?.hdmiMax : undefined);
    return Number.isFinite(c.length) && Number.isFinite(limit) && c.length > limit;
  }).length;
  return {
    version: SCENE_STATE_VERSION,
    revision: state.revision,
    view: state.view, profile: state.profile, selected: state.selected,
    reducedMotion: Boolean(state.reducedMotion),
    venueId: state.venue?.id ?? null,
    devices, cables,
    metrics: {
      deviceCount: devices.length,
      cableCount: cables.length,
      totalLength: round(lengths.reduce((a, b) => a + b, 0), 2),
      totalCost: round(cables.reduce((a, c) => a + c.cost, 0), 2),
      maxLength: lengths.length ? Math.max(...lengths) : 0,
      overLimit,
      bounds: { ...(state.venue?.bounds || {}) },
    },
    engine: {
      active: [...active.entries()].filter(([, v]) => v).map(([uid]) => uid).sort(),
      air: [...air].sort(),
    },
  };
}
