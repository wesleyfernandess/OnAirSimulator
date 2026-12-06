// MOD-07 / P3 — Estúdio de podcast 3D navegável, com estado real da bancada.
// Módulo autocontido: nada de DOM é tocado na importação. O renderizador é um
// pipeline 3D em Canvas2D (projeção perspectiva, malhas, iluminação e sombras de
// contato), sem dependência de THREE/CDN — compatível com o CSP do projeto.
//
// Uso:
//   import { mountStudio3d } from './studio3d.js';
//   const handle = mountStudio3d({ doc, win, host, state, catalog, layout, onAction });
//   await handle.ready;                 // scene-state opcional já aplicado
//   handle.getSnapshot();               // estado verificável (sem DOM)
//   handle.destroy();
//
// scene-state (outro agente): o módulo é usado POR NOME quando injetado em
// `sceneState` ou exposto como `window.OnAirSceneState`. Nomes aceitos:
//   getPose/getDevicePose, setPose/setDevicePose, getCables/listCables,
//   connect/connectPorts, disconnect/disconnectCable, isPowered/getPower,
//   setPower/powerDevice, serialize/serializeScene, hydrate/hydrateScene.
// Sem o módulo, o adaptador lê/escreve o PRÓPRIO `state` recebido (poses,
// cables, power) — nunca cria um segundo estado de equipamento.
//
// CSS: src/ui/studio3d.css (carregado pelo documento, não importado aqui).
import { CATALOG } from '../data/equipment.js';
import { PORTS, carriesSignal } from '../data/ports.js';
import { computeActive, onAir, liveCables, canConnect, programOutput } from '../engine/graph.js';
import {
  STUDIO_LAYOUT, STUDIO_LAYOUT_CONTRACT, STUDIO_ROOM, STUDIO_ACOUSTIC,
  STUDIO_DOORS, STUDIO_CABLE_ZONES, STUDIO_LIGHTS, findEquipment, portsOf,
  portLocal, portWorld, cableLength, studioTo2D, studioBenchState
} from '../data/studio-layout.js';
import { createBatch, createStudioGl, cameraBasis } from './studio3d-gl.js';

export const STUDIO3D_CONTRACT = 'onair.studio3d/1';
export const STUDIO3D_STORAGE_KEY = 'onair-studio3d-v1';
export const STUDIO_VIEWS = Object.freeze(['iso', 'top', 'front', 'perspective']);
export const STUDIO_FACES = Object.freeze(['front', 'back']);

const VIEWS = Object.freeze({
  iso: { yaw: 0.82, pitch: 0.52, dist: 8.4, target: { x: 0, y: 1.00, z: 0.05 } },
  top: { yaw: 0.0, pitch: 1.52, dist: 9.4, target: { x: 0, y: 0.20, z: 0.05 } },
  front: { yaw: 0.0, pitch: 0.13, dist: 8.2, target: { x: 0, y: 1.05, z: -0.30 } },
  perspective: { yaw: 0.36, pitch: 0.28, dist: 4.6, target: { x: 0, y: 0.85, z: -0.20 } }
});

const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const finite = (n, fallback = 0) => (Number.isFinite(n) ? n : fallback);
const r3 = (n) => Math.round(n * 1000) / 1000;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]));
const rgb = (hex) => {
  const h = String(hex || '#888888').replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const norm = (v) => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const material = (color, opts = {}) => ({
  color: rgb(color), roughness: opts.roughness ?? 0.65, metalness: opts.metalness ?? 0,
  emissive: opts.emissive ? rgb(opts.emissive) : [0, 0, 0],
  glow: opts.glow ?? 0, edge: opts.edge ?? null, double: opts.double ?? false
});

const M = Object.freeze({
  floor: material('#5b4635', { roughness: 0.86 }),
  floorLine: material('#3e3025', { roughness: 0.9 }),
  wall: material('#242a31', { roughness: 0.96 }),
  wallTrim: material('#171c22', { roughness: 0.7, metalness: 0.2 }),
  acoustic: material('#2b363e', { roughness: 1 }),
  acousticAlt: material('#35454e', { roughness: 1 }),
  wood: material('#7d5b3a', { roughness: 0.66 }),
  woodDark: material('#513a26', { roughness: 0.72 }),
  metal: material('#a8b2be', { roughness: 0.32, metalness: 0.82 }),
  darkMetal: material('#282e36', { roughness: 0.42, metalness: 0.62 }),
  black: material('#14171c', { roughness: 0.78 }),
  rubber: material('#111418', { roughness: 0.98 }),
  fabric: material('#323a43', { roughness: 1 }),
  fabricLight: material('#48545e', { roughness: 1 }),
  glass: material('#0b1b2a', { roughness: 0.10, metalness: 0.18, emissive: '#0c2b40', glow: 0.18 }),
  screenOff: material('#0a1016', { roughness: 0.24, emissive: '#04070a', glow: 0.05 }),
  screenOn: material('#10465c', { roughness: 0.2, emissive: '#25b9dc', glow: 0.62 }),
  screenWarn: material('#5a2a12', { roughness: 0.3, emissive: '#ff7a3d', glow: 0.5 }),
  ledGreen: material('#1b7a44', { emissive: '#2fcf63', glow: 0.8, roughness: 0.4 }),
  ledAmber: material('#8a5f0d', { emissive: '#ffb21e', glow: 0.8, roughness: 0.4 }),
  ledRed: material('#8a211c', { emissive: '#ec3b32', glow: 0.85, roughness: 0.4 }),
  diffuser: material('#f1e6cf', { emissive: '#ffe7b8', glow: 0.42, roughness: 0.95 }),
  brass: material('#b58a4a', { roughness: 0.34, metalness: 0.75 }),
  door: material('#5d4030', { roughness: 0.72 }),
  doorInset: material('#4a3226', { roughness: 0.8 })
});

// ---------------------------------------------------------------------------
// Adaptador de scene-state — um único dono do estado.
// ---------------------------------------------------------------------------
const pickFn = (mod, names) => {
  for (const n of names) if (typeof mod?.[n] === 'function') return mod[n];
  return null;
};
const normalizePose = (p, fallback) => {
  if (!p) return fallback ? { ...fallback } : { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 };
  const pos = p.pose || p.position || p;
  const rot = p.rotation || {};
  return {
    x: finite(pos.x, fallback?.x ?? 0), y: finite(pos.y, fallback?.y ?? 0), z: finite(pos.z, fallback?.z ?? 0),
    yaw: finite(p.yaw ?? p.rotationY ?? rot.yaw ?? rot.rotationY, fallback?.yaw ?? fallback?.rotationY ?? 0),
    pitch: finite(p.pitch ?? rot.pitch, fallback?.pitch ?? 0)
  };
};
const toScenePose = (p) => ({ x: p.x, y: p.y, z: p.z, rotationY: p.yaw });
const benchOf = (state) => (state && state.bench && typeof state.bench === 'object' ? state.bench : state);
const adopt = (target, next) => {
  if (!next || next === target) return false;
  Object.assign(target, next); // mantém a REFERÊNCIA: scene-state é puro, o host não troca de state
  return true;
};

export function createSceneStateAdapter(state, sceneState = null) {
  const source = sceneState || state?.sceneState || (typeof globalThis !== 'undefined' ? globalThis.OnAirSceneState : null);
  const fns = {
    getPose: pickFn(source, ['getPose', 'getDevicePose', 'poseOf', 'getTransform']),
    setPose: pickFn(source, ['setPose', 'setDevicePose', 'moveDevice', 'setTransform']),
    getCables: pickFn(source, ['getCables', 'listCables', 'cablesOf']),
    connect: pickFn(source, ['connect', 'connectPorts', 'connectDevices', 'linkEndpoints']),
    disconnect: pickFn(source, ['disconnect', 'disconnectCable', 'removeCable']),
    isPowered: pickFn(source, ['isPowered', 'getPower', 'poweredOf']),
    setPower: pickFn(source, ['setPower', 'setDevicePower', 'powerDevice']),
    serialize: pickFn(source, ['serialize', 'serializeScene', 'saveScene', 'toJSON']),
    hydrate: pickFn(source, ['hydrate', 'hydrateScene', 'loadScene', 'fromJSON'])
  };
  // scene-state é imutável: toda escrita devolve um novo objeto; adopt() aplica
  // esse resultado DENTRO do state recebido para não criar estado paralelo.
  const cables = () => {
    if (fns.getCables) {
      try {
        const value = fns.getCables(state);
        if (Array.isArray(value)) return value;
      } catch { /* shape legado assume */ }
    }
    if (Array.isArray(state.links) && state.links.length) return state.links;
    const b = benchOf(state);
    if (!Array.isArray(b.cables)) b.cables = [];
    return b.cables;
  };
  const saved = () => JSON.parse(JSON.stringify({
    contract: STUDIO_LAYOUT_CONTRACT, id: STUDIO_LAYOUT.id,
    poses: state.poses || {}, power: state.power || {},
    links: state.links || [], cables: benchOf(state).cables || []
  }));
  return {
    contract: 'onair.scene.state/1 (consumer)',
    available: Boolean(source),
    names: Object.fromEntries(Object.entries(fns).map(([k, v]) => [k, v ? v.name : null])),
    getPose(uid) {
      if (fns.getPose) {
        try {
          const value = fns.getPose(state, uid);
          if (value) return normalizePose(value, findEquipment(uid)?.pose);
        } catch { /* segue para o legado */ }
      }
      const e = findEquipment(uid);
      const b = benchOf(state);
      const stored = state?.poses?.[uid]
        || b?.devices?.find((d) => d?.uid === uid)?.pose
        || b?.devices?.find((d) => d?.uid === uid)?.scene
        || state?.venue?.placements?.find((p) => p?.uid === uid);
      return normalizePose(stored, e?.pose);
    },
    setPose(uid, patch) {
      const next = normalizePose(patch, this.getPose(uid));
      if (fns.setPose) {
        try { adopt(state, fns.setPose(state, uid, toScenePose(next))); return next; } catch { /* legado */ }
      }
      if (!state.poses || typeof state.poses !== 'object') state.poses = {};
      state.poses[uid] = next;
      const dev = benchOf(state).devices?.find((d) => d?.uid === uid);
      if (dev && !state.venue) {
        const p = studioTo2D(next);
        dev.x = p.x; dev.y = p.y;
      }
      return next;
    },
    getCables: cables,
    connect(from, to) {
      const b = benchOf(state);
      const check = canConnect(CATALOG, b, from, to);
      if (!check.ok) return check;
      if (!Array.isArray(b.cables)) b.cables = [];
      if (!b.cables.some((c) => c.id === check.cable.id)) b.cables.push(check.cable);
      if (fns.connect) {
        try { adopt(state, fns.connect(state, from, to)); } catch { /* o cabo já está na bancada */ }
      } else if (Array.isArray(state.links)) {
        state.links.push({ id: check.cable.id, cableId: check.cable.id, from, to, type: check.cable.type });
      } else if (!Array.isArray(state.cables)) {
        state.cables = [];
        state.cables.push(check.cable);
      }
      return { ok: true, cable: check.cable };
    },
    disconnect(cableId) {
      const before = cables().length;
      const b = benchOf(state);
      if (Array.isArray(b.cables)) b.cables = b.cables.filter((c) => c.id !== cableId);
      if (Array.isArray(state.links)) {
        state.links = state.links.filter((c) => c.id !== cableId && c.cableId !== cableId);
      } else if (Array.isArray(state.cables)) {
        state.cables = state.cables.filter((c) => c.id !== cableId);
      }
      return before > cables().length;
    },
    isPowered(uid) {
      if (fns.isPowered) {
        try {
          const value = fns.isPowered(state, uid);
          if (typeof value === 'boolean') return value;
        } catch { /* legado */ }
      }
      if (Object.prototype.hasOwnProperty.call(state.power || {}, uid)) return state.power[uid] !== false;
      const dev = benchOf(state).devices?.find((d) => d?.uid === uid);
      return dev?.power !== false;
    },
    setPower(uid, on) {
      const value = Boolean(on);
      if (fns.setPower) {
        try { adopt(state, fns.setPower(state, uid, value)); return value; } catch { /* legado */ }
      }
      if (!state.power || typeof state.power !== 'object') state.power = {};
      state.power[uid] = value;
      const dev = benchOf(state).devices?.find((d) => d?.uid === uid);
      if (dev) dev.power = value;
      return value;
    },
    serialize() {
      if (fns.serialize) {
        try {
          const value = fns.serialize(state);
          if (value && typeof value === 'object') return JSON.parse(JSON.stringify(value));
        } catch { /* legado */ }
      }
      return saved();
    },
    hydrate(data) {
      if (!data || typeof data !== 'object') return false;
      if (fns.hydrate) {
        try {
          const result = fns.hydrate(state, data);
          if (result !== false && result && typeof result === 'object') { adopt(state, result); return true; }
        } catch { /* legado */ }
      }
      const next = saved();
      if (data.poses && typeof data.poses === 'object') {
        next.poses = {};
        for (const [uid, pose] of Object.entries(data.poses)) {
          const p = normalizePose(pose, findEquipment(uid)?.pose);
          next.poses[uid] = { ...p, rotationY: p.yaw };
        }
      }
      if (Array.isArray(data.links)) next.links = JSON.parse(JSON.stringify(data.links));
      if (Array.isArray(data.cables)) next.cables = JSON.parse(JSON.stringify(data.cables));
      if (data.power && typeof data.power === 'object') next.power = { ...data.power };
      adopt(state, next);
      return true;
    }
  };
}

// ---------------------------------------------------------------------------
// Viewmodel puro — lê o motor e o estado; não escreve no DOM.
// ---------------------------------------------------------------------------
const asBench = (state) => {
  const b = state && state.bench && typeof state.bench === 'object' ? state.bench : state;
  return b && Array.isArray(b.devices) && Array.isArray(b.cables) ? b : studioBenchState(CATALOG);
};

export function deriveMonitorSource(catalog, bench, active, air, adapter, layout = STUDIO_LAYOUT) {
  const powered = adapter?.isPowered('switcher-01') ?? true;
  if (!powered || !active.get('switcher-01')) return { uid: null, name: 'SEM ENERGIA', label: 'SEM ENERGIA', live: false };
  const ref = programOutput(bench, 'switcher-01', catalog);
  const uid = ref?.uid || null;
  const e = uid && findEquipment(uid, layout);
  const name = e?.name || (uid && catalog[uid]?.name) || 'SEM SINAL';
  const live = Boolean(uid && (air.has(uid) || (ref && liveCables(bench, air).some((c) =>
    c.from.uid === uid && c.from.port === ref.port))));
  return { uid, name, label: live ? name : 'SEM SINAL', live };
}

export function buildStudioViewModel({ state, catalog = CATALOG, layout = STUDIO_LAYOUT, adapter = null,
  selected = null, pendingPort = null, inspection = null } = {}) {
  const ad = adapter || createSceneStateAdapter(state);
  const bench = asBench(state);
  const effectiveBench = {
    ...bench,
    cables: bench.cables.filter((c) => ad.isPowered(c?.from?.uid) && ad.isPowered(c?.to?.uid))
  };
  const activeEngine = safeCompute(() => computeActive(catalog, effectiveBench), new Map());
  const air = safeCompute(() => onAir(catalog, effectiveBench, activeEngine), new Set());
  const liveIds = new Set(safeCompute(() => liveCables(effectiveBench, air).map((c) => c.id), []));
  const cables = ad.getCables().map((c) => {
    const powered = ad.isPowered(c?.from?.uid) && ad.isPowered(c?.to?.uid);
    const signal = carriesSignal(c?.type);
    const live = signal && liveIds.has(c.id) && powered;
    return {
      id: c.id, type: c.type, from: { ...c.from }, to: { ...c.to },
      length: cableLength(state, c, catalog, layout),
      signal, live, powered,
      label: PORTS[c.type]?.label || c.type
    };
  });
  const byCable = new Map(cables.map((c) => [c.id, c]));
  const devices = layout.equipment.map((e) => {
    const pose = ad.getPose(e.uid);
    const powered = ad.isPowered(e.uid);
    const active = powered && Boolean(activeEngine.get(e.uid));
    const ports = portsOf(e.uid, catalog, layout).map((p) => {
      const linked = cables.filter((c) =>
        (c.from.uid === e.uid && c.from.port === p.id) || (c.to.uid === e.uid && c.to.port === p.id));
      return { ...p, key: `${e.uid}:${p.id}`, connected: linked.length > 0, cableIds: linked.map((c) => c.id) };
    });
    return {
      uid: e.uid, type: e.type || null, kind: e.kind, name: e.name, zone: e.zone,
      size: e.size, pose, powered, active, live: air.has(e.uid) && powered,
      selectable: e.selectable !== false, ports
    };
  });
  const byUid = new Map(devices.map((d) => [d.uid, d]));
  const monitorSource = deriveMonitorSource(catalog, effectiveBench, activeEngine, air, ad, layout);
  const power = {
    on: devices.filter((d) => d.powered && d.ports.some((p) => p.type === 'ac')).length,
    off: devices.filter((d) => !d.powered && d.ports.some((p) => p.type === 'ac')).length,
    totalVa: devices.reduce((sum, d) => sum + (d.powered ? Number(catalog[d.type]?.power || 0) : 0), 0)
  };
  const signals = {
    onAir: air.size > 0, sources: devices.filter((d) => d.live).map((d) => d.uid),
    liveCables: cables.filter((c) => c.live).map((c) => c.id)
  };
  return {
    contract: STUDIO3D_CONTRACT, devices, byUid, cables, byCable, power, signals, monitorSource,
    selected, pendingPort, inspection, active: activeEngine, air
  };
}
const safeCompute = (fn, fallback) => { try { return fn(); } catch { return fallback; } };

// ---------------------------------------------------------------------------
// Geometria: malhas compostas, não caixas decorativas isoladas.
// ---------------------------------------------------------------------------
const newMesh = (uid = '') => ({ uid, verts: [], faces: [], parts: [] });
const tag = (m, name) => { if (!m.parts.includes(name)) m.parts.push(name); };
const tri = (m, a, b, c, mat, part) => {
  const i = m.verts.length;
  m.verts.push(a, b, c);
  m.faces.push({ i: [i, i + 1, i + 2], mat, part });
  if (part) tag(m, part);
};
const quad = (m, a, b, c, d, mat, part) => { tri(m, a, b, c, mat, part); tri(m, a, c, d, mat, part); };
const box = (m, cx, cy, cz, w, h, d, mat, part) => {
  const x0 = cx - w / 2, x1 = cx + w / 2, y0 = cy - h / 2, y1 = cy + h / 2, z0 = cz - d / 2, z1 = cz + d / 2;
  quad(m, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], mat, part);
  quad(m, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], mat, part);
  quad(m, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], mat, part);
  quad(m, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], mat, part);
  quad(m, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], mat, part);
  quad(m, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], mat, part);
};
const cyl = (m, c, r, h, seg, mat, part, axis = 'y') => {
  const map = axis === 'x' ? (u, v, t) => [c[0] + t, c[1] + u, c[2] + v]
    : axis === 'z' ? (u, v, t) => [c[0] + u, c[1] + v, c[2] + t]
      : (u, v, t) => [c[0] + u, c[1] + t, c[2] + v];
  const low = [], high = [];
  for (let i = 0; i < seg; i++) {
    const a = (i / seg) * Math.PI * 2, u = Math.cos(a) * r, v = Math.sin(a) * r;
    low.push(map(u, v, -h / 2)); high.push(map(u, v, h / 2));
  }
  for (let i = 0; i < seg; i++) {
    const j = (i + 1) % seg;
    quad(m, low[i], low[j], high[j], high[i], mat, part);
    tri(m, map(0, 0, -h / 2), low[j], low[i], mat, part);
    tri(m, map(0, 0, h / 2), high[i], high[j], mat, part);
  }
};
const sphere = (m, c, r, seg = 10, rings = 6, mat = M.rubber, part = '') => {
  const at = (a, b) => [c[0] + r * Math.sin(b) * Math.cos(a), c[1] + r * Math.cos(b), c[2] + r * Math.sin(b) * Math.sin(a)];
  for (let j = 0; j < rings; j++) {
    const b0 = (j / rings) * Math.PI, b1 = ((j + 1) / rings) * Math.PI;
    for (let i = 0; i < seg; i++) {
      const a0 = (i / seg) * Math.PI * 2, a1 = ((i + 1) / seg) * Math.PI * 2;
      quad(m, at(a0, b0), at(a1, b0), at(a1, b1), at(a0, b1), mat, part);
    }
  }
};
const tube = (m, a, b, r, seg, mat, part) => {
  const dir = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
  const ref = Math.abs(dir[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  const u = norm(cross(ref, dir)), v = cross(dir, u);
  const ring = (p) => Array.from({ length: seg }, (_, i) => {
    const t = (i / seg) * Math.PI * 2, cu = Math.cos(t) * r, sv = Math.sin(t) * r;
    return [p[0] + u[0] * cu + v[0] * sv, p[1] + u[1] * cu + v[1] * sv, p[2] + u[2] * cu + v[2] * sv];
  });
  const ra = ring(a), rb = ring(b);
  for (let i = 0; i < seg; i++) {
    const j = (i + 1) % seg;
    quad(m, ra[i], ra[j], rb[j], rb[i], mat, part);
  }
};
const rotX = (p, deg) => {
  const a = deg * Math.PI / 180;
  return [p[0], p[1] * Math.cos(a) - p[2] * Math.sin(a), p[1] * Math.sin(a) + p[2] * Math.cos(a)];
};
const rotYLocal = (p, deg) => {
  const a = deg * Math.PI / 180;
  return [p[0] * Math.cos(a) + p[2] * Math.sin(a), p[1], -p[0] * Math.sin(a) + p[2] * Math.cos(a)];
};

function buildCameraMesh(m) {
  box(m, 0, 0, 0, 0.22, 0.13, 0.20, M.darkMetal, 'corpo');
  box(m, 0, 0.076, 0.02, 0.13, 0.05, 0.14, M.black, 'visor');
  box(m, -0.075, 0.085, -0.04, 0.035, 0.025, 0.05, M.metal, 'visor');
  cyl(m, [0, 0, -0.15], 0.062, 0.16, 18, M.black, 'lente', 'z');
  cyl(m, [0, 0, -0.20], 0.068, 0.028, 18, M.rubber, 'lente', 'z');
  cyl(m, [0, 0, -0.236], 0.048, 0.006, 18, M.glass, 'lente', 'z');
  cyl(m, [0.075, 0, -0.20], 0.012, 0.025, 10, M.metal, 'lente', 'z');
  box(m, 0.085, 0.02, 0.105, 0.035, 0.02, 0.01, M.ledRed, 'tally');
  for (let i = 0; i < 3; i++) cyl(m, [-0.07 + i * 0.025, -0.045, 0.106], 0.008, 0.012, 8, M.metal, 'botoes', 'z');
  box(m, 0, -0.076, 0, 0.12, 0.024, 0.13, M.metal, 'base');
  for (let i = 0; i < 4; i++) cyl(m, [-0.06 + i * 0.04, 0.072, 0.02], 0.006, 0.008, 8, i === 0 ? M.ledRed : M.black, 'botoes');
  return m;
}
function buildTripodMesh(m, e) {
  const h = e.size.h;
  cyl(m, [0, h - 0.12, 0], 0.045, 0.10, 12, M.darkMetal, 'cabeca');
  box(m, 0, h - 0.055, 0, 0.13, 0.016, 0.10, M.metal, 'base');
  cyl(m, [0, h / 2, 0], 0.022, h - 0.22, 10, M.metal, 'haste');
  for (let i = 0; i < 3; i++) {
    const a = (i * 120 + 20) * Math.PI / 180;
    const x = Math.cos(a) * 0.50, z = Math.sin(a) * 0.50;
    tube(m, [0, h * 0.62, 0], [x, 0.035, z], 0.016, 8, M.darkMetal, 'perna');
    tube(m, [x * 0.45, h * 0.30, z * 0.45], [x, 0.035, z], 0.006, 6, M.metal, 'perna');
    sphere(m, [x, 0.02, z], 0.028, 8, 5, M.rubber, 'pe');
  }
  cyl(m, [0, 0.42, 0], 0.12, 0.018, 12, M.darkMetal, 'espalhador');
  return m;
}
function buildMicMesh(m) {
  cyl(m, [0, 0, 0], 0.022, 0.17, 12, M.darkMetal, 'corpo');
  cyl(m, [0, 0.095, 0], 0.026, 0.035, 12, M.metal, 'corpo');
  sphere(m, [0, 0.135, 0], 0.030, 12, 7, M.black, 'grela');
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    sphere(m, [Math.cos(a) * 0.024, 0.135, Math.sin(a) * 0.024], 0.0035, 6, 4, M.metal, 'grela');
  }
  box(m, 0.022, 0.01, 0, 0.008, 0.03, 0.016, M.ledGreen, 'botoes');
  cyl(m, [0, -0.095, 0], 0.013, 0.03, 10, M.metal, 'conectores');
  return m;
}
function buildBoomMesh(m) {
  box(m, 0, 0, 0, 0.12, 0.05, 0.11, M.darkMetal, 'base');
  cyl(m, [0, 0.04, 0], 0.018, 0.09, 10, M.metal, 'haste');
  tube(m, [0, 0.08, 0], [0.38, 0.30, 0.04], 0.012, 8, M.metal, 'haste');
  cyl(m, [0.38, 0.30, 0.04], 0.024, 0.04, 10, M.black, 'articulacao');
  tube(m, [0.38, 0.30, 0.04], [0.68, 0.12, 0.10], 0.010, 8, M.metal, 'haste');
  for (let i = 0; i < 6; i++) {
    const t = i / 5;
    tube(m, [0.10 + 0.26 * t, 0.11 + 0.18 * t, 0.02 + 0.02 * t],
      [0.10 + 0.26 * (t + 0.18), 0.11 + 0.18 * (t + 0.18), 0.02 + 0.02 * (t + 0.18)], 0.0025, 5, M.black, 'cabo');
  }
  return m;
}
function buildTableMesh(m, e) {
  const w = e.size.w, d = e.size.d, h = e.size.h;
  box(m, 0, h - 0.025, 0, w, 0.05, d, M.wood, 'tampo');
  box(m, 0, h - 0.052, 0, w + 0.008, 0.008, d + 0.008, M.woodDark, 'tampo');
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    box(m, sx * (w / 2 - 0.10), (h - 0.05) / 2, sz * (d / 2 - 0.10), 0.055, h - 0.05, 0.055, M.darkMetal, 'perna');
  }
  box(m, 0, 0.34, -d / 2 + 0.08, w - 0.24, 0.42, 0.025, M.fabric, 'painel');
  for (const sx of [-1, 1]) cyl(m, [sx * 0.42, h, -0.12], 0.045, 0.006, 10, M.black, 'passa-cabo');
  box(m, 0, h - 0.06, -d / 2 + 0.02, w - 0.10, 0.025, 0.02, M.metal, 'calha');
  // Fones de monitoramento de estúdio apoiados na mesa de podcast (somente mesa principal)
  if (e.kind === 'table' && w > 1.8) {
    for (const sx of [-0.62, 0.62]) {
      cyl(m, [sx - 0.045, h + 0.026, 0.18], 0.042, 0.028, 12, M.black, 'fone', 'x');
      cyl(m, [sx + 0.045, h + 0.026, 0.18], 0.042, 0.028, 12, M.black, 'fone', 'x');
      tube(m, [sx - 0.045, h + 0.042, 0.18], [sx, h + 0.088, 0.22], 0.008, 6, M.darkMetal, 'fone');
      tube(m, [sx, h + 0.088, 0.22], [sx + 0.045, h + 0.042, 0.18], 0.008, 6, M.darkMetal, 'fone');
    }
  }
  return m;
}
function buildChairMesh(m) {
  box(m, 0, 0.47, 0, 0.48, 0.07, 0.46, M.fabric, 'assento');
  box(m, 0, 0.43, 0, 0.44, 0.02, 0.42, M.darkMetal, 'base');
  quad(m, [-0.23, 0.50, -0.20], [0.23, 0.50, -0.20], [0.23, 1.02, -0.32], [-0.23, 1.02, -0.32], M.fabricLight, 'encosto');
  quad(m, [-0.23, 0.50, -0.21], [0.23, 0.50, -0.21], [0.23, 1.02, -0.33], [-0.23, 1.02, -0.33], M.fabric, 'encosto');
  for (const sx of [-1, 1]) box(m, sx * 0.24, 0.67, -0.01, 0.035, 0.025, 0.34, M.metal, 'braco');
  cyl(m, [0, 0.22, 0], 0.035, 0.40, 10, M.metal, 'haste');
  for (let i = 0; i < 5; i++) {
    const a = (i * 72) * Math.PI / 180;
    const p = rotYLocal([0, 0, 0.26], (i * 72) + 90);
    tube(m, [0, 0.06, 0], [p[0], 0.035, p[2]], 0.018, 6, M.darkMetal, 'base');
    sphere(m, [p[0], 0.022, p[2]], 0.022, 6, 4, M.rubber, 'roda');
  }
  return m;
}
function buildSwitcherMesh(m, e) {
  const w = e.size.w, d = e.size.d, h = e.size.h;
  box(m, 0, h / 2, 0, w, h, d, M.darkMetal, 'corpo');
  box(m, 0, h + 0.004, 0.01, w - 0.02, 0.008, d - 0.03, M.black, 'painel');
  box(m, -0.09, h + 0.012, -0.02, 0.13, 0.006, 0.07, M.screenOff, 'tela');
  box(m, -0.09, h + 0.016, -0.02, 0.12, 0.002, 0.06, M.screenOn, 'tela');
  for (let row = 0; row < 2; row++) for (let col = 0; col < 4; col++) {
    const x = -0.12 + col * 0.055, z = 0.02 + row * 0.05;
    box(m, x, h + 0.012, z, 0.036, 0.012, 0.030, row === 0 ? M.ledAmber : M.ledGreen, 'botoes');
  }
  box(m, 0.125, h + 0.02, 0.0, 0.014, 0.024, 0.11, M.metal, 't-bar');
  box(m, 0.125, h + 0.038, 0.0, 0.045, 0.008, 0.07, M.black, 't-bar');
  for (let i = 0; i < 4; i++) cyl(m, [-0.13 + i * 0.035, h * 0.5, d / 2], 0.009, 0.012, 8, M.brass, 'conectores', 'z');
  cyl(m, [0.04, h * 0.5, d / 2], 0.011, 0.014, 8, M.metal, 'conectores', 'z');
  cyl(m, [0.11, h * 0.5, d / 2], 0.010, 0.014, 8, M.ledGreen, 'conectores', 'z');
  return m;
}
function buildMixerMesh(m, e) {
  const w = e.size.w, d = e.size.d, h = e.size.h;
  box(m, 0, h / 2, 0, w, h, d, M.darkMetal, 'corpo');
  box(m, 0, h + 0.003, 0, w - 0.018, 0.006, d - 0.02, M.black, 'painel');
  for (let i = 0; i < 8; i++) {
    const x = -w / 2 + 0.055 + i * 0.055;
    box(m, x, h + 0.008, 0.045, 0.010, 0.004, 0.11, M.metal, 'fader');
    box(m, x, h + 0.014, 0.045 + (i % 3 - 1) * 0.025, 0.026, 0.010, 0.022, M.fabricLight, 'fader');
    cyl(m, [x, h + 0.020, -0.07], 0.011, 0.014, 10, M.brass, 'knob');
    box(m, x, h + 0.009, -0.11, 0.026, 0.006, 0.016, i % 2 ? M.ledGreen : M.ledAmber, 'led');
    cyl(m, [x, h * 0.55, d / 2], 0.010, 0.014, 8, M.brass, 'conectores', 'z');
  }
  box(m, w / 2 - 0.052, h + 0.011, -0.02, 0.055, 0.006, 0.18, M.screenOff, 'tela');
  box(m, w / 2 - 0.052, h + 0.015, -0.02, 0.045, 0.002, 0.15, M.screenOn, 'tela');
  for (let i = 0; i < 4; i++) box(m, w / 2 - 0.07 + i * 0.012, h + 0.012, 0.09, 0.007, 0.008, 0.02, M.ledGreen, 'led');
  return m;
}
function buildMonitorMesh(m, e) {
  const w = e.size.w, h = e.size.h;
  box(m, 0, h / 2 + 0.10, 0, w, h, e.size.d, M.black, 'moldura');
  box(m, 0, h / 2 + 0.10, -e.size.d / 2 - 0.002, w - 0.028, h - 0.028, 0.004, M.screenOff, 'tela', true);
  box(m, 0, 0.05, 0, 0.07, 0.10, 0.07, M.darkMetal, 'suporte');
  box(m, 0, 0.012, 0, 0.30, 0.024, 0.20, M.darkMetal, 'base');
  for (let i = 0; i < 3; i++) cyl(m, [w / 2 - 0.04, 0.09 + i * 0.026, -e.size.d / 2], 0.008, 0.007, 8, M.metal, 'botoes', 'z');
  cyl(m, [-0.12, 0.12, e.size.d / 2], 0.011, 0.012, 8, M.metal, 'conectores', 'z');
  return m;
}
function buildPCMesh(m, e) {
  const w = e.size.w, h = e.size.h, d = e.size.d;
  box(m, 0, h / 2, 0, w, h, d, M.darkMetal, 'corpo');
  box(m, 0, h / 2, -d / 2 - 0.002, w - 0.012, h - 0.02, 0.004, M.black, 'malla');
  for (let i = 0; i < 9; i++) for (let j = 0; j < 11; j++) {
    box(m, -w / 2 + 0.025 + i * 0.02, 0.09 + j * 0.032, -d / 2 - 0.006, 0.008, 0.012, 0.003, M.acoustic, 'malla');
  }
  cyl(m, [w / 2 - 0.04, h - 0.06, -d / 2 - 0.006], 0.012, 0.008, 10, M.ledGreen, 'botoes', 'z');
  cyl(m, [w / 2 - 0.04, h - 0.13, -d / 2 - 0.006], 0.008, 0.008, 8, M.metal, 'botoes', 'z');
  box(m, 0, h * 0.55, d / 2 + 0.002, w - 0.05, h * 0.45, 0.004, M.black, 'conectores');
  for (let i = 0; i < 3; i++) cyl(m, [-0.06 + i * 0.035, 0.24, d / 2 + 0.008], 0.008, 0.012, 8, M.ledGreen, 'conectores', 'z');
  return m;
}
function buildRackMesh(m, e) {
  const w = e.size.w, h = e.size.h, d = e.size.d;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(m, sx * (w / 2 - 0.02), h / 2, sz * (d / 2 - 0.02), 0.04, h, 0.04, M.darkMetal, 'estrutura');
  for (let u = 0; u < 12; u++) {
    const y = 0.04 + u * ((h - 0.08) / 12);
    box(m, 0, y, -d / 2 + 0.015, w - 0.06, 0.028, 0.02, u % 3 === 0 ? M.black : M.darkMetal, 'rack-u');
    for (let s = 0; s < 8; s++) box(m, -w / 2 + 0.07 + s * 0.055, y, -d / 2 + 0.029, 0.025, 0.010, 0.004, M.acoustic, 'ventilacao');
  }
  for (let i = 0; i < 4; i++) cyl(m, [-0.16 + i * 0.10, 0.22, -d / 2 + 0.031], 0.006, 0.006, 8, i % 2 ? M.ledGreen : M.ledAmber, 'led', 'z');
  for (const sx of [-1, 1]) box(m, sx * (w / 2 - 0.02), h - 0.03, 0, 0.035, 0.03, d - 0.08, M.metal, 'maçaneta');
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) sphere(m, [sx * (w / 2 - 0.06), 0.022, sz * (d / 2 - 0.06)], 0.022, 6, 4, M.rubber, 'roda');
  return m;
}
function buildStripMesh(m, e) {
  const w = e.size.w, h = e.size.h, d = e.size.d;
  box(m, 0, h / 2, 0, w, h, d, M.black, 'corpo');
  box(m, 0, h + 0.002, 0, w - 0.02, 0.004, d - 0.01, M.darkMetal, 'painel');
  for (let i = 0; i < 4; i++) {
    const x = -w / 2 + 0.055 + i * 0.10;
    box(m, x, h + 0.006, 0, 0.060, 0.006, 0.042, M.fabricLight, 'tomada');
    box(m, x - 0.012, h + 0.010, 0, 0.008, 0.003, 0.014, M.black, 'tomada');
    box(m, x + 0.012, h + 0.010, 0, 0.008, 0.003, 0.014, M.black, 'tomada');
  }
  box(m, w / 2 - 0.035, h + 0.010, 0, 0.026, 0.012, 0.026, M.ledRed, 'botoes');
  tube(m, [w / 2 - 0.02, h / 2, 0], [w / 2 + 0.16, 0.02, 0.10], 0.007, 6, M.black, 'cabo');
  return m;
}
function buildLightMesh(m, e) {
  const w = e.size.w, h = e.size.h, d = e.size.d;
  box(m, 0, 0, 0, w, h, d, M.darkMetal, 'corpo');
  box(m, 0, 0, -d / 2 - 0.004, w - 0.05, h - 0.05, 0.006, M.diffuser, 'difusor');
  for (let i = 0; i < 6; i++) box(m, -w / 2 + 0.05 + i * (w - 0.10) / 5, 0, d / 2 + 0.01, 0.012, h - 0.10, 0.02, M.metal, 'ventilacao');
  cyl(m, [0, -h / 2 - 0.05, 0], 0.014, 0.10, 8, M.metal, 'suporte');
  box(m, 0, -h / 2 - 0.11, 0, 0.34, 0.02, 0.04, M.black, 'suporte');
  box(m, 0.18, -h / 2 - 0.06, 0.02, 0.05, 0.03, 0.04, M.darkMetal, 'botoes');
  cyl(m, [-0.18, 0, d / 2], 0.011, 0.014, 8, M.metal, 'conectores', 'z');
  return m;
}
function buildRouterMesh(m) {
  box(m, 0, 0.02, 0, 0.22, 0.045, 0.16, M.black, 'corpo');
  for (let i = 0; i < 4; i++) {
    const x = -0.075 + i * 0.05;
    tube(m, [x, 0.045, 0.05], [x * 1.35, 0.20, 0.08], 0.005, 6, M.darkMetal, 'antena');
    box(m, x, 0.046, -0.083, 0.022, 0.012, 0.008, i === 0 ? M.ledGreen : M.ledAmber, 'led');
  }
  cyl(m, [0.07, 0.02, -0.083], 0.010, 0.012, 8, M.brass, 'conectores', 'z');
  return m;
}
function buildOutletMesh(m, e) {
  const w = e.size.w, h = e.size.h, d = e.size.d;
  box(m, 0, 0, 0, d, h, w, M.fabricLight, 'placa');
  box(m, 0, 0, 0.006, d - 0.02, h - 0.02, 0.004, M.black, 'tomada');
  for (let i = 0; i < 3; i++) {
    const y = -h / 2 + 0.03 + i * (h - 0.06) / 2;
    box(m, 0, y, 0.010, 0.035, 0.018, 0.004, M.fabric, 'tomada');
  }
  return m;
}
function buildDeviceMesh(e, catalog) {
  const m = newMesh(e.uid);
  switch (e.kind) {
    case 'camera': return buildCameraMesh(m);
    case 'tripod': return buildTripodMesh(m, e);
    case 'mic': return buildMicMesh(m);
    case 'mic-boom': return buildBoomMesh(m);
    case 'table': return buildTableMesh(m, e);
    case 'chair': return buildChairMesh(m);
    case 'switcher': return buildSwitcherMesh(m, e);
    case 'mixer': return buildMixerMesh(m, e);
    case 'monitor': return buildMonitorMesh(m, e);
    case 'pc': return buildPCMesh(m, e);
    case 'rack': return buildRackMesh(m, e);
    case 'strip': return buildStripMesh(m, e);
    case 'light': return buildLightMesh(m, e);
    case 'router': return buildRouterMesh(m);
    case 'power-point':
    case 'internet': return buildOutletMesh(m, e);
    case 'desk': return buildTableMesh(m, { ...e, size: { w: e.size.w, d: e.size.d, h: e.size.h } });
    default: return m;
  }
}
function buildAcousticMesh(panel) {
  const m = newMesh(panel.id);
  const c = material(panel.color, { roughness: 1 });
  if (panel.kind === 'diffuser') {
    box(m, 0, 0, 0, panel.size.w, panel.size.h, panel.size.d, M.woodDark, 'difusor');
    for (let i = 0; i < 9; i++) box(m, -panel.size.w / 2 + 0.08 + i * 0.15, 0, -panel.size.d / 2 - 0.015, 0.09, panel.size.h - 0.04, 0.035, M.wood, 'difusor');
  } else if (panel.kind === 'bass-trap') {
    box(m, 0, 0, 0, panel.size.w, panel.size.h, panel.size.d, c, 'bass-trap');
    box(m, 0, 0, 0, panel.size.w * 0.72, panel.size.h * 0.94, panel.size.d * 0.72, material('#1f272d', { roughness: 1 }), 'bass-trap');
  } else {
    box(m, 0, 0, 0, panel.size.w, panel.size.h, panel.size.d, c, 'absorvedor');
    for (let i = 1; i < 4; i++) box(m, -panel.size.w / 2 + (i * panel.size.w) / 4, 0, -panel.size.d / 2 - 0.004, 0.006, panel.size.h - 0.02, 0.004, M.fabric, 'absorvedor');
  }
  return m;
}
function buildDoorMesh(door) {
  const m = newMesh(door.id);
  const w = door.width, h = door.height, t = door.leaf;
  box(m, 0, h / 2, 0, w, h, t, M.door, 'porta');
  box(m, 0, h * 0.66, -t / 2 - 0.003, w - 0.12, h * 0.42, 0.006, M.doorInset, 'porta');
  box(m, 0, h * 0.25, -t / 2 - 0.003, w - 0.12, h * 0.28, 0.006, M.doorInset, 'porta');
  cyl(m, [w / 2 - 0.09, door.handle.y, -t / 2 - 0.025], 0.017, 0.05, 10, M.brass, 'maçaneta', 'z');
  box(m, w / 2 - 0.09, door.handle.y, -t / 2 - 0.050, door.handle.length, 0.016, 0.018, M.brass, 'maçaneta');
  for (let i = 0; i < 3; i++) cyl(m, [-w / 2 + 0.03, 0.25 + i * 0.78, 0], 0.014, t + 0.01, 8, M.metal, 'dobradiça');
  return m;
}
function buildRoomMesh(layout) {
  const m = newMesh('sala');
  const { width: w, depth: d, height: h } = layout.room;
  box(m, 0, -0.045, 0, w, 0.09, d, M.floor, 'piso');
  for (let i = 0; i < 12; i++) box(m, -w / 2 + 0.26 + i * (w - 0.52) / 11, -0.001, 0, 0.012, 0.002, d - 0.2, M.floorLine, 'piso');
  box(m, 0, h / 2, -d / 2 - 0.06, w + 0.24, h, 0.12, M.wall, 'parede');
  box(m, 0, h / 2, d / 2 + 0.06, w + 0.24, h, 0.12, M.wall, 'parede');
  box(m, w / 2 + 0.06, h / 2, 0, 0.12, h, d + 0.24, M.wall, 'parede');
  // Parede esquerda com vão real da porta (vãos antes/depois + verga).
  const door = layout.doors[0];
  const z0 = -d / 2, z1 = d / 2;
  const a = door.center.z - door.width / 2, b = door.center.z + door.width / 2;
  box(m, -w / 2 - 0.06, h / 2, (z0 + a) / 2, 0.12, h, a - z0, M.wall, 'parede');
  box(m, -w / 2 - 0.06, h / 2, (b + z1) / 2, 0.12, h, z1 - b, M.wall, 'parede');
  box(m, -w / 2 - 0.06, door.height + (h - door.height) / 2, door.center.z, 0.12, h - door.height, door.width, M.wall, 'parede');
  for (const z of [a, b]) box(m, -w / 2 + 0.005, door.height / 2, z, 0.07, door.height, 0.09, M.wallTrim, 'moldura');
  box(m, -w / 2 + 0.005, door.height, door.center.z, 0.07, 0.07, door.width, M.wallTrim, 'moldura');
  for (const sz of [-1, 1]) box(m, 0, 0.08, sz * (d / 2 - 0.02), w, 0.16, 0.04, M.wallTrim, 'rodape');
  // Tapete acústico escuro sob a área da mesa de podcast (ancoragem visual no piso)
  box(m, 0, 0.004, -0.58, 3.15, 0.008, 2.05, M.acoustic, 'tapete');
  // Caixa luminosa "ON AIR" na parede de fundo à esquerda do difusor (emissão dirigida por graph.js via uOnAir)
  box(m, -1.95, 2.42, -d / 2 + 0.05, 0.72, 0.22, 0.07, M.black, 'onair-caixa');
  box(m, -1.95, 2.42, -d / 2 + 0.09, 0.64, 0.14, 0.015, M.ledRed, 'onair-placa');
  return m;
}
function buildZoneMesh(zone) {
  const m = newMesh(zone.id);
  const mat = material(zone.color, { emissive: zone.color, glow: 0.22 });
  for (let i = 1; i < zone.points.length; i++) tube(m, [zone.points[i - 1].x, zone.points[i - 1].y, zone.points[i - 1].z],
    [zone.points[i].x, zone.points[i].y, zone.points[i].z], 0.006, 6, mat, 'zona');
  return m;
}
/**
 * Curva de cabo: Bézier cúbica com catenária aproximada (flecha cresce com o
 * vão e nunca atravessa o piso). Usada pela malha e pelos pulsos de sinal.
 */
export function cableCurve(a, b, segments = 14) {
  const span = Math.hypot(a.x - b.x, a.z - b.z);
  const p0 = [a.x, a.y, a.z], p3 = [b.x, b.y, b.z];
  // Cabos longos (cruzando o estúdio) descem até o piso/canaleta em vez de atravessar no ar.
  const floorRun = span > 1.35 && Math.max(a.y, b.y) > 0.45;
  const sag = Math.min(0.55, 0.06 + span * 0.07);
  const c1 = floorRun
    ? [a.x + (b.x - a.x) * 0.14, 0.022, a.z + (b.z - a.z) * 0.14]
    : [a.x + (b.x - a.x) * 0.22, Math.max(0.012, a.y - sag * 1.6), a.z + (b.z - a.z) * 0.22];
  const c2 = floorRun
    ? [a.x + (b.x - a.x) * 0.86, 0.022, a.z + (b.z - a.z) * 0.86]
    : [a.x + (b.x - a.x) * 0.78, Math.max(0.012, b.y - sag * 1.6), a.z + (b.z - a.z) * 0.78];
  const pts = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments, u = 1 - t;
    const k0 = u * u * u, k1 = 3 * u * u * t, k2 = 3 * u * t * t, k3 = t * t * t;
    pts.push([0, 1, 2].map((j) => k0 * p0[j] + k1 * c1[j] + k2 * c2[j] + k3 * p3[j]));
  }
  for (const p of pts) p[1] = Math.max(0.008, p[1]);
  return pts;
}
function buildCableMesh(viewModel, state, layout) {
  const m = newMesh('cabos');
  for (const c of viewModel.cables) {
    const a = portWorld(state, c.from, CATALOG, layout);
    const b = portWorld(state, c.to, CATALOG, layout);
    if (!a || !b) continue;
    const color = PORTS[c.type]?.color || '#8d96a3';
    const mat = material(color, { emissive: c.live ? color : null, glow: c.live ? 0.35 : 0, roughness: 0.55 });
    const pts = cableCurve(a, b);
    for (let i = 1; i < pts.length; i++) tube(m, pts[i - 1], pts[i], 0.0075, 6, mat, `cabo:${c.id}`);
    cyl(m, pts[0], 0.013, 0.032, 8, M.metal, `plug:${c.id}`);
    cyl(m, pts[pts.length - 1], 0.013, 0.032, 8, M.metal, `plug:${c.id}`);
  }
  return m;
}

// Reutilização de geometria: objetos do mesmo tipo e tamanho compartilham UMA
// malha local (cadeiras, microfones, braços, câmeras, tripés, réguas, luzes...).
const meshKey = (e) => `${e.kind}|${e.size ? [e.size.w, e.size.h, e.size.d].join('x') : '-'}`;
export function buildStudioScene(layout = STUDIO_LAYOUT, catalog = CATALOG) {
  const devices = new Map();
  const shared = new Map();
  for (const e of layout.equipment) {
    const key = meshKey(e);
    if (!shared.has(key)) shared.set(key, buildDeviceMesh(e, catalog));
    devices.set(e.uid, shared.get(key));
  }
  const acoustic = new Map(layout.acoustic.map((p) => [p.id, buildAcousticMesh(p)]));
  const doors = new Map(layout.doors.map((d) => [d.id, buildDoorMesh(d)]));
  const zones = new Map(layout.cableZones.map((z) => [z.id, buildZoneMesh(z)]));
  const room = buildRoomMesh(layout);
  const all = [room, ...devices.values(), ...acoustic.values(), ...doors.values(), ...zones.values()];
  const triangles = all.reduce((sum, mesh) => sum + mesh.faces.length, 0);
  const uniqueDeviceTriangles = [...shared.values()].reduce((s, mesh) => s + mesh.faces.length, 0);
  return {
    devices, acoustic, doors, zones, room, triangles,
    reuse: { devices: devices.size, uniqueMeshes: shared.size, uniqueDeviceTriangles },
    parts: Object.fromEntries([...devices].map(([uid, m]) => [uid, [...m.parts]]))
  };
}

// ---------------------------------------------------------------------------
// Material efetivo de uma face — compartilhado pelos caminhos Canvas2D e WebGL2.
// Energia e sinal vêm do viewmodel (motor graph.js); nada é decidido aqui.
// ---------------------------------------------------------------------------
// Cor da tela do monitor por fonte de programa (identifica a câmera no ar).
export const MONITOR_SOURCE_TINT = Object.freeze({ 'cam-01': '#2f9be0', 'cam-02': '#e0952f' });
const tintCache = new Map();
const unlitCache = new Map();
const unlit = (mat) => {
  if (!mat.glow) return mat;
  if (!unlitCache.has(mat)) unlitCache.set(mat, Object.freeze({ ...mat, emissive: [0, 0, 0], glow: 0 }));
  return unlitCache.get(mat);
};
export function monitorScreenMaterial(vm) {
  const src = vm?.monitorSource;
  if (!src?.live) return M.screenOff;
  const hex = MONITOR_SOURCE_TINT[src.uid];
  if (!hex) return M.screenOn;
  if (!tintCache.has(hex)) {
    const c = rgb(hex);
    tintCache.set(hex, Object.freeze({ ...M.screenOn, color: c.map((v) => v * 0.35), emissive: c, glow: 0.62 }));
  }
  return tintCache.get(hex);
}
/**
 * Material de uma face do objeto `uid`. Regras:
 *  - tela do monitor: cor da fonte de programa (graph.js/programOutput);
 *  - demais telas: acesas só com fonte viva;
 *  - difusor de luz: aceso só se a luz estiver energizada;
 *  - equipamento sem energia efetiva (desligado ou sem alimentação a montante):
 *    TODA emissão (LED, tela, difusor) é apagada.
 */
export function resolveFaceMaterial(face, uid, vm, layout = STUDIO_LAYOUT) {
  let mat = face.mat;
  const dev = uid ? vm?.byUid?.get(uid) : null;
  if (face.part === 'tela' && face.mat === M.screenOff) {
    const kind = dev?.kind || findEquipment(uid, layout)?.kind;
    mat = kind === 'monitor' ? monitorScreenMaterial(vm) : (vm?.monitorSource?.live ? M.screenOn : M.screenOff);
  }
  if (face.part === 'difusor' && uid) mat = dev?.powered ? M.diffuser : M.acoustic;
  if (dev && !dev.active) mat = unlit(mat);
  return mat;
}
/** Lista os uids que emitem luz no estado atual (verificável sem DOM). */
export function emittingDevices(vm, scene) {
  const out = [];
  for (const d of vm.devices) {
    const mesh = scene.devices.get(d.uid);
    if (mesh && mesh.faces.some((f) => resolveFaceMaterial(f, d.uid, vm).glow > 0)) out.push(d.uid);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Renderizador Canvas2D com projeção perspectiva e sombreamento por face.
// ---------------------------------------------------------------------------
const cameraState = (name) => ({ name, ...(VIEWS[name] || VIEWS.iso), target: { ...(VIEWS[name] || VIEWS.iso).target } });

function makeTransform(pose, e) {
  const p = pose || e?.pose || { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 };
  const cy = Math.cos(finite(p.yaw)), sy = Math.sin(finite(p.yaw));
  const cp = Math.cos(finite(p.pitch)), sp = Math.sin(finite(p.pitch));
  return {
    t: [finite(p.x), finite(p.y), finite(p.z)],
    world(v) {
      let x = v[0], y = v[1], z = v[2];
      y = y * cp - z * sp; z = y * sp + z * cp;
      return [this.t[0] + x * cy + z * sy, this.t[1] + y, this.t[2] - x * sy + z * cy];
    }
  };
}

const IDENTITY = Object.freeze({ world: (v) => v });
function staticMeshList(scene) {
  return [
    [scene.room, IDENTITY, {}],
    ...[...scene.acoustic].map(([id, mesh]) => {
      const def = STUDIO_ACOUSTIC.find((a) => a.id === id);
      return [mesh, makeTransform(def?.pose, def), { uid: id }];
    }),
    ...[...scene.doors].map(([id, mesh]) => {
      const def = STUDIO_DOORS.find((d) => d.id === id);
      const t = {
        world: (v) => {
          const a = (def?.angleDeg || 0) * Math.PI / 180;
          const x = v[0] * Math.cos(a) + v[2] * Math.sin(a);
          const z = -v[0] * Math.sin(a) + v[2] * Math.cos(a);
          return [def.center.x + x, def.center.y + v[1], def.center.z + z];
        }
      };
      return [mesh, t, { uid: id }];
    }),
    ...[...scene.zones].map(([id, mesh]) => [mesh, IDENTITY, { uid: id }])
  ];
}
const aabbCache = new WeakMap();
function meshAabb(mesh) {
  if (aabbCache.has(mesh)) return aabbCache.get(mesh);
  const bb = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  for (const v of mesh.verts) for (let i = 0; i < 3; i++) {
    if (v[i] < bb[i]) bb[i] = v[i];
    if (v[i] > bb[i + 3]) bb[i + 3] = v[i];
  }
  aabbCache.set(mesh, bb);
  return bb;
}
const KEY_DIR = norm([-0.55, -0.78, 0.42]);
const FILL_DIR = norm([0.62, -0.42, 0.55]);

/** Lote estático GL (sala, acústica, porta, zonas). Puro: testável em Node. */
export function bakeStaticBatch(scene, vm, layout = STUDIO_LAYOUT) {
  const batch = createBatch(8192);
  for (const [mesh, t, opts] of staticMeshList(scene)) {
    batch.addMesh(mesh, (v) => t.world(v), (f) => resolveFaceMaterial(f, opts.uid, vm, layout));
  }
  return batch;
}
/**
 * Lote dinâmico GL: equipamentos (pose do estado canônico), cabos (Bézier) e
 * sombras de contato. Refeito só quando o viewmodel muda. Puro: testável.
 */
export function bakeDynamicBatch(scene, vm, state, layout = STUDIO_LAYOUT) {
  const batch = createBatch(8192);
  const shadows = createBatch(64);
  const inspectOnly = Boolean(vm.inspection);
  const highlight = new Map();
  const tint = (mat) => {
    if (!highlight.has(mat)) highlight.set(mat, { ...mat, color: mat.color.map((c) => Math.min(1, c * 1.18 + 0.05)), emissive: [1, 0.7, 0.12], glow: Math.max(mat.glow, 0.06) });
    return highlight.get(mat);
  };
  for (const d of vm.devices) {
    if (inspectOnly && d.uid !== vm.inspection.uid) continue;
    const e = findEquipment(d.uid, layout);
    const t = makeTransform(d.pose, e);
    batch.addMesh(scene.devices.get(d.uid), (v) => t.world(v),
      (f) => resolveFaceMaterial(f, d.uid, vm, layout), d.uid === vm.selected ? tint : null);
    if (e && e.shadow !== false && e.size) shadows.addShadow(d.pose.x, d.pose.z, Math.max(0.12, ((e.size.w + e.size.d) / 2) * 0.8));
  }
  let cableTriangles = 0;
  if (!inspectOnly) cableTriangles = batch.addMesh(buildCableMesh(vm, state, layout), (v) => v, null);
  return { batch, shadows, cableTriangles };
}

// `gpu` (opcional): { canvas, calls, triangles } — quando presente, a geometria
// já foi desenhada pelo WebGL2; aqui apenas compomos a imagem e o overlay 2D
// (portas, pulsos, etiquetas) e calculamos as caixas de seleção por AABB.
function drawScene(ctx, size, cam, scene, vm, state, layout, metrics, time, gpu = null) {
  const { w, h } = size;
  if (gpu) {
    ctx.drawImage(gpu.canvas, 0, 0, w, h);
  } else {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#141a21'); bg.addColorStop(1, '#0a0e12');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
  }

  const eye = [
    cam.target.x + cam.dist * Math.sin(cam.yaw) * Math.cos(cam.pitch),
    cam.target.y + cam.dist * Math.sin(cam.pitch),
    cam.target.z + cam.dist * Math.cos(cam.yaw) * Math.cos(cam.pitch)
  ];
  let forward = norm([cam.target.x - eye[0], cam.target.y - eye[1], cam.target.z - eye[2]]);
  let right = norm(cross(forward, [0, 1, 0]));
  if (!Number.isFinite(right[0])) right = [1, 0, 0];
  const up = norm(cross(right, forward));
  const focal = (h / 2) / Math.tan((cam.fov || 50) * Math.PI / 360);
  const toCam = (p) => {
    const dx = p[0] - eye[0], dy = p[1] - eye[1], dz = p[2] - eye[2];
    return [dot([dx, dy, dz], right), dot([dx, dy, dz], up), dot([dx, dy, dz], forward)];
  };
  const project = (p) => {
    const c = toCam(p);
    if (c[2] <= 0.06) return null;
    return { x: w / 2 + (c[0] * focal) / c[2], y: h / 2 - (c[1] * focal) / c[2], z: c[2] };
  };

  // Sombras de contato: elipses suaves no piso, abaixo de cada equipamento.
  for (const d of gpu ? [] : vm.devices) {
    const e = findEquipment(d.uid, layout);
    if (!e || e.shadow === false || (vm.inspection && d.uid !== vm.inspection.uid)) continue;
    const p = project([d.pose.x, 0.006, d.pose.z]);
    if (!p) continue;
    const raio = Math.max(10, ((e.size.w + e.size.d) / 2) * focal / p.z);
    const grad = ctx.createRadialGradient(p.x, p.y, raio * 0.1, p.x, p.y, raio);
    grad.addColorStop(0, 'rgba(0,0,0,0.46)'); grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save(); ctx.translate(p.x, p.y); ctx.scale(1, 0.38); ctx.translate(-p.x, -p.y);
    ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(p.x, p.y, raio, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }

  const keyDir = norm([-0.55, -0.78, 0.42]);
  const fillDir = norm([0.62, -0.42, 0.55]);
  const items = [];
  let drawCalls = 0;
  const boxes = new Map();
  const portPixels = [];

  const addMesh = (mesh, transform, options = {}) => {
    if (!mesh || !mesh.faces.length) return;
    if (gpu) {
      // Caixa de tela pelos 8 cantos do AABB local (sem rasterizar na CPU).
      const bb = meshAabb(mesh);
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      for (const x of [bb[0], bb[3]]) for (const y of [bb[1], bb[4]]) for (const z of [bb[2], bb[5]]) {
        const p = project(transform.world([x, y, z]));
        if (!p) continue;
        if (p.x < minX) minX = p.x; if (p.x > maxX) maxX = p.x;
        if (p.y < minY) minY = p.y; if (p.y > maxY) maxY = p.y;
      }
      if (Number.isFinite(minX)) boxes.set(options.uid || mesh.uid, { minX, maxX, minY, maxY });
      return;
    }
    const camVerts = new Float64Array(mesh.verts.length * 3);
    const worldVerts = new Float64Array(mesh.verts.length * 3);
    for (let i = 0; i < mesh.verts.length; i++) {
      const v = mesh.verts[i];
      const world = transform.world(v);
      worldVerts[i * 3] = world[0]; worldVerts[i * 3 + 1] = world[1]; worldVerts[i * 3 + 2] = world[2];
      const c = toCam(world);
      camVerts[i * 3] = c[0]; camVerts[i * 3 + 1] = c[1]; camVerts[i * 3 + 2] = c[2];
    }
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (let i = 0; i < mesh.verts.length; i++) {
      const z = camVerts[i * 3 + 2];
      if (z <= 0.06) continue;
      const x = w / 2 + (camVerts[i * 3] * focal) / z;
      const y = h / 2 - (camVerts[i * 3 + 1] * focal) / z;
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (y < minY) minY = y; if (y > maxY) maxY = y;
    }
    if (Number.isFinite(minX)) boxes.set(options.uid || mesh.uid, { minX, maxX, minY, maxY });
    for (const face of mesh.faces) {
      const [i0, i1, i2] = face.i;
      const z0 = camVerts[i0 * 3 + 2], z1 = camVerts[i1 * 3 + 2], z2 = camVerts[i2 * 3 + 2];
      if (Math.min(z0, z1, z2) <= 0.06) continue;
      const pts = [i0, i1, i2].map((i) => ({
        x: w / 2 + (camVerts[i * 3] * focal) / camVerts[i * 3 + 2],
        y: h / 2 - (camVerts[i * 3 + 1] * focal) / camVerts[i * 3 + 2]
      }));
      if (Math.max(pts[0].x, pts[1].x, pts[2].x) < -8 || Math.min(pts[0].x, pts[1].x, pts[2].x) > w + 8) continue;
      if (Math.max(pts[0].y, pts[1].y, pts[2].y) < -8 || Math.min(pts[0].y, pts[1].y, pts[2].y) > h + 8) continue;
      // Detalhes subpixel não contribuem para a imagem: descarta triângulos
      // minúsculos antes de ordenar/pintar (reduz draw calls sem perder forma).
      const area = Math.abs((pts[1].x - pts[0].x) * (pts[2].y - pts[0].y)
        - (pts[2].x - pts[0].x) * (pts[1].y - pts[0].y));
      if (area < 1.5) continue;
      const a = [worldVerts[i0 * 3], worldVerts[i0 * 3 + 1], worldVerts[i0 * 3 + 2]];
      const b = [worldVerts[i1 * 3], worldVerts[i1 * 3 + 1], worldVerts[i1 * 3 + 2]];
      const c = [worldVerts[i2 * 3], worldVerts[i2 * 3 + 1], worldVerts[i2 * 3 + 2]];
      const n = norm(cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]));
      const centroid = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3];
      const view = norm([eye[0] - centroid[0], eye[1] - centroid[1], eye[2] - centroid[2]]);
      const mat = resolveFaceMaterial(face, options.uid, vm, layout);
      items.push({ pts, depth: (z0 + z1 + z2) / 3, n, view, centroid, mat, uid: options.uid, part: face.part });
    }
  };

  const identity = IDENTITY;
  const staticMeshes = gpu ? [] : staticMeshList(scene);
  // Modo inspeção: isola o equipamento selecionado para reconhecimento de
  // detalhes (corpo, lente, base, conectores), sem paredes ou cabos à frente.
  const inspectOnly = Boolean(vm.inspection);
  let cableTriangles = 0;
  if (!inspectOnly) for (const [mesh, t, opts] of staticMeshes) addMesh(mesh, t, opts);
  for (const d of vm.devices) {
    if (inspectOnly && d.uid !== vm.inspection.uid) continue;
    addMesh(scene.devices.get(d.uid), makeTransform(d.pose, findEquipment(d.uid, layout)), { uid: d.uid });
  }
  if (!inspectOnly && !gpu) {
    const cableMesh = buildCableMesh(vm, state, layout);
    cableTriangles = cableMesh.faces.length;
    addMesh(cableMesh, identity, { uid: 'cabos' });
  }

  // Paredes entre a câmera e o centro são omitidas (corta-abertura): sem isto a
  // vista isométrica/perspectiva ficaria atrás da parede frontal.
  const cameraOutside = {
    z: eye[2] > layout.room.depth / 2 + 0.05,
    xp: eye[0] > layout.room.width / 2 + 0.05,
    xn: eye[0] < -layout.room.width / 2 - 0.05
  };
  const hidden = (item) => {
    const p = item.part;
    if (p !== 'parede' && p !== 'absorvedor' && p !== 'difusor' && p !== 'bass-trap' && p !== 'moldura') return false;
    const [x, y, z] = item.centroid;
    if (cameraOutside.z && z > layout.room.depth / 2 - 0.30) return true;
    if (cameraOutside.xp && x > layout.room.width / 2 - 0.30) return true;
    if (cameraOutside.xn && x < -layout.room.width / 2 + 0.30) return true;
    return false;
  };
  items.sort((a, b) => b.depth - a.depth);
  for (const item of items) {
    if (hidden(item)) continue;
    const m = item.mat;
    const nd = Math.max(0, dot(item.n, keyDir));
    const nf = Math.max(0, dot(item.n, fillDir));
    const half = norm([keyDir[0] + item.view[0], keyDir[1] + item.view[1], keyDir[2] + item.view[2]]);
    const spec = Math.pow(Math.max(0, dot(item.n, half)), 8 + (1 - m.roughness) * 72);
    const fres = Math.pow(1 - Math.max(0, dot(item.n, item.view)), 5);
    const metal = m.metalness;
    const diffuse = (inspectOnly ? 0.72 : 0.36) + nd * 0.66 + nf * 0.30;
    const color = m.color.map((base, i) => {
      const body = base * diffuse * (1 - metal * 0.45) * (inspectOnly ? 1.55 : 1);
      const refl = (base * 0.65 + 0.35) * spec * (0.10 + metal * 0.55);
      const glow = m.emissive[i] * m.glow;
      return clamp(body + refl + glow + fres * 0.05, 0, 1) * 255;
    });
    const fill = `rgb(${color[0] | 0},${color[1] | 0},${color[2] | 0})`;
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(item.pts[0].x, item.pts[0].y);
    ctx.lineTo(item.pts[1].x, item.pts[1].y);
    ctx.lineTo(item.pts[2].x, item.pts[2].y);
    ctx.closePath(); ctx.fill(); drawCalls++;
    if (item.uid === vm.selected && !item.part?.startsWith('cabo')) {
      ctx.strokeStyle = 'rgba(255,178,30,0.24)'; ctx.lineWidth = 0.6; ctx.stroke();
    }
  }

  // Portas com IDs: marcadores coloridos e etiquetas do equipamento selecionado.
  for (const d of vm.devices) {
    if (inspectOnly && d.uid !== vm.inspection.uid) continue;
    for (const p of d.ports) {
      const world = portWorld(state, { uid: d.uid, port: p.id }, CATALOG, layout);
      const sp = project([world.x, world.y, world.z]);
      if (!sp) continue;
      portPixels.push({ uid: d.uid, port: p.id, type: p.type, dir: p.dir, x: sp.x, y: sp.y, z: sp.z });
    }
  }
  for (const marker of portPixels) {
    const color = PORTS[marker.type]?.color || '#8d96a3';
    const isPending = vm.pendingPort && vm.pendingPort.uid === marker.uid && vm.pendingPort.port === marker.port;
    const r = isPending ? 7 : (vm.selected === marker.uid ? 4.5 : 3);
    ctx.beginPath(); ctx.arc(marker.x, marker.y, r + 1.5, 0, Math.PI * 2);
    ctx.strokeStyle = isPending ? '#ffffff' : '#0b0e12'; ctx.lineWidth = isPending ? 2 : 1; ctx.stroke();
    ctx.beginPath(); ctx.arc(marker.x, marker.y, r, 0, Math.PI * 2);
    ctx.fillStyle = color; ctx.fill(); drawCalls++;
    if (vm.selected === marker.uid || isPending) {
      ctx.font = '600 10px Barlow, sans-serif';
      ctx.fillStyle = '#e9ecf1';
      ctx.fillText(marker.port, marker.x + 6, marker.y - 5);
    }
  }

  // Sinais: pontos percorrendo os cabos vivos (sem movimento se reduced-motion).
  if (!metrics.reducedMotion && !inspectOnly) {
    for (const c of vm.cables.filter((x) => x.live)) {
      const a = portWorld(state, c.from, CATALOG, layout), b = portWorld(state, c.to, CATALOG, layout);
      if (!a || !b) continue;
      const t = ((time / 1400) + c.id.length * 0.11) % 1;
      const curve = cableCurve(a, b);
      const q = curve[Math.min(curve.length - 1, Math.round(t * (curve.length - 1)))];
      const sp = project(q);
      if (!sp) continue;
      ctx.beginPath(); ctx.arc(sp.x, sp.y, 2.6, 0, Math.PI * 2);
      ctx.fillStyle = PORTS[c.type]?.color || '#ffb21e'; ctx.fill(); drawCalls++;
    }
  }

  // Etiqueta do objeto selecionado e do monitor.
  if (vm.selected && boxes.has(vm.selected)) {
    const b = boxes.get(vm.selected), d = vm.byUid.get(vm.selected);
    if (d) {
      ctx.font = '700 13px Barlow, sans-serif';
      const label = `${d.name} · ${d.uid}`;
      const tw = ctx.measureText(label).width;
      ctx.fillStyle = 'rgba(8,11,15,0.86)';
      ctx.fillRect(clamp(b.minX, 2, w - tw - 12), clamp(b.minY - 24, 2, h - 22), tw + 12, 21);
      ctx.fillStyle = '#ffb21e';
      ctx.fillText(label, clamp(b.minX + 6, 8, w - tw - 6), clamp(b.minY - 9, 15, h - 7));
    }
  }
  if (vm.monitorSource) {
    // Fonte de programa escrita sobre a tela do monitor (vem de programOutput).
    const mon = vm.devices.find((d) => d.kind === 'monitor');
    const mb = mon && boxes.get(mon.uid);
    if (mb && !inspectOnly && mb.maxX - mb.minX > 24) {
      const cx = (mb.minX + mb.maxX) / 2, cy = mb.minY + (mb.maxY - mb.minY) * 0.32;
      const txt = mon.active ? (vm.monitorSource.live ? `PGM ${vm.monitorSource.uid}` : 'SEM SINAL') : 'DESLIGADO';
      ctx.font = '700 9px Barlow, sans-serif';
      const tw = ctx.measureText(txt).width;
      ctx.fillStyle = 'rgba(5,8,12,0.72)'; ctx.fillRect(cx - tw / 2 - 3, cy - 8, tw + 6, 12);
      ctx.fillStyle = vm.monitorSource.live && mon.active ? '#e9f6ff' : '#8d96a3';
      ctx.fillText(txt, cx - tw / 2, cy + 1); drawCalls++;
    }
    ctx.font = '600 11px Barlow, sans-serif';
    const monText = `MONITOR: ${vm.monitorSource.label}`;
    const mw = ctx.measureText(monText).width + 14;
    ctx.fillStyle = 'rgba(10, 14, 20, 0.78)';
    ctx.fillRect(10, 10, mw, 20);
    ctx.fillStyle = vm.monitorSource.live ? '#5fd6c0' : '#8d96a3';
    ctx.fillText(monText, 17, 24);
  }
  if (gpu) {
    metrics.drawCalls = gpu.calls;       // chamadas gl.drawArrays reais
    metrics.overlayOps = drawCalls;      // primitivas 2D do overlay (portas/pulsos)
    metrics.triangles = gpu.triangles;
  } else {
    metrics.drawCalls = drawCalls;
    metrics.overlayOps = 0;
    metrics.triangles = (inspectOnly ? (scene.devices.get(vm.inspection.uid)?.faces.length || 0) : scene.triangles + cableTriangles);
  }
  return { boxes, portPixels, projected: Object.fromEntries([...boxes].map(([uid, b]) => [uid, { x: (b.minX + b.maxX) / 2, y: (b.minY + b.maxY) / 2 }])) };
}

// ---------------------------------------------------------------------------
// Montagem da interface.
// ---------------------------------------------------------------------------
export function mountStudio3d({ doc, win, host, state, catalog = CATALOG, layout = STUDIO_LAYOUT,
  onAction = null, sceneState = null, autoload = true, renderer = 'auto' } = {}) {
  const D = doc || (typeof document !== 'undefined' ? document : null);
  const W = win || (typeof window !== 'undefined' ? window : null);
  const mountStarted = W?.performance?.now ? W.performance.now() : Date.now();
  if (!D || !W || !host) throw new Error('mountStudio3d: doc, win e host são obrigatórios.');
  const rootHost = typeof host === 'string' ? D.querySelector(host) : host;
  if (!rootHost) throw new Error('mountStudio3d: host não encontrado.');
  // Aceita tanto a bancada crua quanto o estado canônico do scene-state
  // ({ bench, poses, links, power }); nunca substitui um estado já recebido.
  const isBenchLike = (s) => Boolean(s) && (Array.isArray(s.devices)
    || Boolean(s.bench && Array.isArray(s.bench.devices)));
  const bench = isBenchLike(state) ? state : studioBenchState(catalog, layout);
  const adapter = createSceneStateAdapter(bench, sceneState);
  const reducedQuery = W.matchMedia?.('(prefers-reduced-motion: reduce)') || null;
  const metrics = {
    contract: STUDIO3D_CONTRACT, renderer: 'canvas2d-software-3d', pbr: 'metalness-roughness approximation',
    webglAvailable: Boolean(W.WebGLRenderingContext), reducedMotion: Boolean(reducedQuery?.matches),
    triangles: 0, drawCalls: 0, overlayOps: 0, fps: 0, fpsAvg: 0, frameMs: 0, loadMs: 0, frames: 0,
    reuse: null
  };
  const scene = buildStudioScene(layout, catalog);
  metrics.reuse = { ...scene.reuse };
  const actions = [];
  const cam = cameraState('iso');
  let selected = null, pendingPort = null, inspection = null, vm = buildStudioViewModel({ state: bench, catalog, layout, adapter });
  let hit = { boxes: new Map(), portPixels: [], projected: {} };
  let raf = 0, lastFrame = 0, disposed = false;
  const frameTimes = [];
  let dragging = null;

  const root = D.createElement('div');
  root.className = 's3d-root';
  root.innerHTML = `<div class="s3d-bar" role="toolbar" aria-label="Controles do estúdio 3D">
    <strong class="s3d-brand">ESTÚDIO 3D <span>podcast</span></strong>
    <div class="s3d-views" role="group" aria-label="Vistas">
      <button type="button" data-view="iso">Isométrica</button>
      <button type="button" data-view="top">Planta</button>
      <button type="button" data-view="front">Frente</button>
      <button type="button" data-view="perspective">Perspectiva</button>
    </div>
    <div class="s3d-tools" role="group" aria-label="Ações">
      <button type="button" data-action="front">Frente do objeto</button>
      <button type="button" data-action="back">Trás do objeto</button>
      <button type="button" data-action="power">Ligar/desligar</button>
      <button type="button" data-action="save">Salvar</button>
      <button type="button" data-action="load">Recuperar</button>
      <button type="button" data-action="zoom-in" aria-label="Aproximar">+</button>
      <button type="button" data-action="zoom-out" aria-label="Afastar">−</button>
    </div>
  </div>
  <div class="s3d-body"><div class="s3d-stage"><canvas class="s3d-canvas" tabindex="0" aria-label="Cena 3D do estúdio de podcast"></canvas>
    <div class="s3d-hint">Arraste para orbitar · botão direito desloca · roda aproxima · clique seleciona</div></div>
  <aside class="s3d-inspector" aria-label="Inspetor do estúdio"><div class="s3d-inspector-inner"></div></aside></div>`;
  rootHost.appendChild(root);
  const canvas = root.querySelector('canvas');
  const inspector = root.querySelector('.s3d-inspector-inner');
  const ctx = canvas.getContext('2d', { alpha: false });
  // Geometria em WebGL2 num canvas fora do DOM; o canvas visível continua 2D
  // (composição + overlay), preservando o contrato público `handle.canvas`.
  let glCanvas = null, glr = null, glBakedFor = null, glStaticUploaded = false, glStaticTriangles = 0, glDynTriangles = 0;
  if (renderer !== 'canvas2d') {
    try { glCanvas = D.createElement('canvas'); glr = createStudioGl(glCanvas); } catch { glr = null; }
  }
  if (glr) { metrics.renderer = 'webgl2'; metrics.gpu = { ...glr.info }; }
  else metrics.fallbackReason = renderer === 'canvas2d' ? 'forced' : 'webgl2-unavailable';
  root.dataset.renderer = metrics.renderer;

  function emit(type, payload = {}) {
    const action = { type, ...payload, at: Date.now() };
    actions.push(action);
    if (actions.length > 40) actions.shift();
    if (typeof onAction === 'function') {
      try { onAction(action); } catch (err) { /* a falha do host não quebra a cena */ }
    }
    root.dispatchEvent(new (W.CustomEvent || D.defaultView.CustomEvent)('onair:studio3d', { detail: action, bubbles: true }));
    return action;
  }
  function refresh(nextState) {
    if (nextState) Object.assign(bench, nextState);
    vm = buildStudioViewModel({ state: bench, catalog, layout, adapter, selected, pendingPort, inspection });
    updateInspector();
    render();
    return vm;
  }
  function render() {
    if (disposed || !ctx) return;
    const started = performanceNow();
    const w = Math.max(1, root.querySelector('.s3d-stage').clientWidth);
    const h = Math.max(1, root.querySelector('.s3d-stage').clientHeight);
    const dpr = w <= 720 ? Math.min(1.25, W.devicePixelRatio || 1) : Math.min(2, W.devicePixelRatio || 1);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    let gpu = null;
    if (glr && glr.lost) useFallback('webgl-context-lost');
    if (glr) {
      if (!glStaticUploaded) { const s = bakeStaticBatch(scene, vm, layout); glr.uploadStatic(s.data()); glStaticTriangles = s.triangles; glStaticUploaded = true; }
      if (glBakedFor !== vm) {
        const dyn = bakeDynamicBatch(scene, vm, bench, layout);
        glr.uploadDynamic(dyn.batch.data()); glr.uploadShadows(dyn.shadows.data());
        glDynTriangles = dyn.batch.triangles; glBakedFor = vm;
      }
      const { eye } = cameraBasis(cam);
      const cut = {
        z: eye[2] > layout.room.depth / 2 + 0.05,
        xp: eye[0] > layout.room.width / 2 + 0.05,
        xn: eye[0] < -layout.room.width / 2 - 0.05
      };
      const inspect = Boolean(vm.inspection);
      const kd = vm.byUid.get('light-key-01');
      const fd = vm.byUid.get('light-fill-01');
      const keyLight = kd ? { pos: [kd.pose.x, kd.pose.y + 0.45, kd.pose.z], on: kd.active } : null;
      const fillLight = fd ? { pos: [fd.pose.x, fd.pose.y + 0.45, fd.pose.z], on: fd.active } : null;
      const calls = glr.draw({
        cam, w, h, dpr, room: layout.room, inspect, cut, key: KEY_DIR, fill: FILL_DIR,
        keyLight, fillLight, onAir: Boolean(vm.signals.onAir)
      });
      gpu = { canvas: glCanvas, calls, triangles: (inspect ? 0 : glStaticTriangles) + glDynTriangles };
    }
    hit = drawScene(ctx, { w, h }, cam, scene, vm, bench, layout, metrics, performanceNow(), gpu);
    metrics.frameMs = Math.round((performanceNow() - started) * 100) / 100;
  }
  function useFallback(reason) {
    try { glr?.dispose(); } catch { /* contexto já perdido */ }
    glr = null; metrics.renderer = 'canvas2d-software-3d'; metrics.fallbackReason = reason;
    root.dataset.renderer = metrics.renderer;
  }
  const performanceNow = () => (W.performance?.now ? W.performance.now() : Date.now());
  function loop(t) {
    if (disposed) return;
    if (lastFrame) {
      const dt = Math.max(1, t - lastFrame);
      metrics.fps = Math.round(1000 / dt);
      frameTimes.push(dt); if (frameTimes.length > 120) frameTimes.shift();
      metrics.fpsAvg = Math.round(10000 * frameTimes.length / frameTimes.reduce((a, b) => a + b, 0)) / 10;
    }
    lastFrame = t; metrics.frames++;
    render();
    raf = W.requestAnimationFrame(loop);
  }

  function updateInspector() {
    if (!inspector) return;
    const frag = D.createDocumentFragment();
    const make = (tag, cls, text) => {
      const el = D.createElement(tag);
      if (cls) el.className = cls;
      if (text != null) el.textContent = text;
      return el;
    };
    const d = selected ? vm.byUid.get(selected) : null;
    frag.appendChild(make('h3', 's3d-h3', d ? d.name : 'Estúdio de podcast'));
    const sub = make('p', 's3d-sub', d ? `${d.uid} · ${d.zone} · ${d.type || 'estrutura'}` : 'Selecione um equipamento na cena ou na lista.');
    frag.appendChild(sub);
    if (d) {
      const stateRow = make('div', 's3d-state' + (d.active ? ' on' : ' off'), d.active ? `${d.powered ? 'ENERGIZADO' : 'DESLIGADO'} · ${d.live ? 'COM SINAL' : 'SEM SINAL'}` : 'SEM ENERGIA');
      stateRow.setAttribute('data-role', 'device-state');
      frag.appendChild(stateRow);
      const grid = make('div', 's3d-grid');
      for (const [axis, label] of [['x', 'X (m)'], ['z', 'Z (m)'], ['yaw', 'Yaw (°)']]) {
        const cell = make('label', 's3d-field');
        cell.appendChild(make('span', '', label));
        const input = make('input', '', '');
        input.type = 'number'; input.step = axis === 'yaw' ? '5' : '0.1';
        input.value = axis === 'yaw' ? String(Math.round(d.pose.yaw * 180 / Math.PI)) : String(Math.round(d.pose[axis] * 100) / 100);
        input.setAttribute('data-axis', axis);
        input.setAttribute('aria-label', `${label} de ${d.name}`);
        cell.appendChild(input);
        grid.appendChild(cell);
      }
      frag.appendChild(grid);
      const note = make('p', 's3d-note', 'Altere X/Z/Yaw para reposicionar. O comprimento dos cabos é recalculado na hora.');
      frag.appendChild(note);
    }
    const sections = make('div', 's3d-sections');
    const portSec = make('section', 's3d-sec');
    portSec.appendChild(make('h4', '', 'Portas com ID'));
    if (!d) portSec.appendChild(make('p', 's3d-empty', 'Selecione um equipamento para ver as portas.'));
    else for (const p of d.ports) {
      const b = make('button', 's3d-port' + (p.connected ? ' linked' : ''), '');
      b.type = 'button';
      b.setAttribute('data-uid', d.uid); b.setAttribute('data-port', p.id);
      const dot = make('i', 's3d-dot', '');
      dot.style.background = PORTS[p.type]?.color || '#8d96a3';
      b.appendChild(dot);
      b.appendChild(make('b', '', `${p.id} · ${PORTS[p.type]?.label || p.type}`));
      b.appendChild(make('span', '', `${p.dir === 'in' ? 'ENT' : 'SAÍ'} · ${p.label}`));
      portSec.appendChild(b);
    }
    sections.appendChild(portSec);
    const cableSec = make('section', 's3d-sec');
    cableSec.appendChild(make('h4', '', `Cabos (${vm.cables.length})`));
    for (const c of vm.cables) {
      const line = make('div', 's3d-cable' + (c.live ? ' live' : ''), `${c.from.uid}:${c.from.port} → ${c.to.uid}:${c.to.port}`);
      line.setAttribute('data-cable', c.id);
      const sub2 = make('small', '', `${c.label} · ${String(c.length).replace('.', ',')} m${c.live ? ' · SINAL' : ''}`);
      line.appendChild(sub2);
      cableSec.appendChild(line);
    }
    sections.appendChild(cableSec);
    const listSec = make('section', 's3d-sec');
    listSec.appendChild(make('h4', '', 'Equipamentos da sala'));
    for (const item of vm.devices) {
      if (!item.selectable) continue;
      const b = make('button', 's3d-item' + (item.uid === selected ? ' active' : ''), `${item.name} · ${item.uid}`);
      b.type = 'button'; b.setAttribute('data-select', item.uid);
      listSec.appendChild(b);
    }
    sections.appendChild(listSec);
    frag.appendChild(sections);
    const monitor = make('div', 's3d-monitor', `Monitor: ${vm.monitorSource.label}`);
    monitor.setAttribute('data-role', 'monitor-source');
    frag.appendChild(monitor);
    const foot = make('div', 's3d-metrics', `${metrics.renderer} · ${metrics.triangles} triângulos · ${metrics.drawCalls} draw calls · ${metrics.fps} fps · ${adapter.available ? 'scene-state' : 'estado local'}`);
    foot.setAttribute('data-role', 'metrics');
    frag.appendChild(foot);
    inspector.replaceChildren(frag);
  }

  function select(uid) {
    if (!vm.byUid.has(uid)) return null;
    selected = uid; pendingPort = null; inspection = null;
    emit('select', { uid });
    return refresh();
  }
  function selectPort(uid, port) {
    const d = vm.byUid.get(uid);
    if (!d || !d.ports.some((p) => p.id === port)) return { ok: false, msg: 'Porta não encontrada.' };
    if (!pendingPort) {
      pendingPort = { uid, port };
      emit('port-pending', pendingPort);
      refresh();
      return { ok: true, pending: true };
    }
    const from = pendingPort;
    pendingPort = null;
    const result = adapter.connect(from, { uid, port });
    emit(result.ok ? 'connect' : 'connect-error', { from, to: { uid, port }, msg: result.msg || '' });
    refresh();
    return result;
  }
  function setView(name) {
    if (!STUDIO_VIEWS.includes(name)) return false;
    inspection = null; // vista geral sempre mostra a sala inteira
    Object.assign(cam, cameraState(name));
    emit('view', { view: name });
    refresh(); return true;
  }
  function inspect(uid = selected, face = 'front') {
    const targetUid = uid || selected;
    const d = vm.byUid.get(targetUid);
    if (!d || !STUDIO_FACES.includes(face)) return false;
    selected = targetUid;
    inspection = { uid: targetUid, face };
    // Olhar a face frontal local (-z) exige câmera do lado oposto (+z).
    const offset = face === 'front' ? Math.PI : 0;
    const size = Math.max(0.5, d.size?.w || 0.4);
    cam.name = 'inspect';
    cam.target = { x: d.pose.x, y: d.pose.y + (d.size?.h || 0.2) / 2, z: d.pose.z };
    cam.yaw = d.pose.yaw + offset;
    cam.pitch = 0.18;
    cam.dist = clamp(size * 1.8, 0.65, 1.6);
    emit('inspect', { uid: targetUid, face });
    return refresh() && true;
  }
  function move(uid, x, z, y = null) {
    const d = vm.byUid.get(uid);
    if (!d) return false;
    const p = adapter.setPose(uid, { ...d.pose, x: finite(x, d.pose.x), z: finite(z, d.pose.z), y: y == null ? d.pose.y : finite(y, d.pose.y) });
    emit('move', { uid, pose: p });
    refresh(); return true;
  }
  function rotate(uid, yaw) {
    const d = vm.byUid.get(uid);
    if (!d) return false;
    const p = adapter.setPose(uid, { ...d.pose, yaw: finite(yaw, d.pose.yaw) });
    emit('rotate', { uid, pose: p });
    refresh(); return true;
  }
  function setPower(uid, on) {
    if (!vm.byUid.has(uid)) return false;
    const value = adapter.setPower(uid, Boolean(on));
    emit('power', { uid, on: value });
    return Boolean(refresh());
  }
  function zoom(delta) {
    cam.dist = clamp(cam.dist + finite(delta, 0), 1.0, 16);
    emit('zoom', { distance: r3(cam.dist) });
    render(); return cam.dist;
  }
  function disconnect(id) {
    const ok = adapter.disconnect(id);
    emit('disconnect', { id, ok });
    return Boolean(refresh());
  }
  function save() {
    const data = { ...adapter.serialize(), camera: { name: cam.name, yaw: cam.yaw, pitch: cam.pitch, dist: cam.dist, target: cam.target }, selected };
    const text = JSON.stringify(data);
    try { W.localStorage?.setItem(STUDIO3D_STORAGE_KEY, text); } catch { /* storage privado */ }
    emit('save', { bytes: text.length });
    return data;
  }
  function load(data = null) {
    let value = data;
    if (!value) {
      try { value = JSON.parse(W.localStorage?.getItem(STUDIO3D_STORAGE_KEY) || 'null'); } catch { value = null; }
    }
    if (!value || typeof value !== 'object') return false;
    adapter.hydrate(value);
    if (value.camera) {
      cam.name = value.camera.name || 'iso';
      cam.yaw = finite(value.camera.yaw, cam.yaw); cam.pitch = finite(value.camera.pitch, cam.pitch);
      cam.dist = finite(value.camera.dist, cam.dist);
      cam.target = { ...(value.camera.target || cam.target) };
    }
    selected = value.selected && vm.byUid.has(value.selected) ? value.selected : null;
    pendingPort = null; inspection = null;
    emit('load', { bytes: JSON.stringify(value).length });
    refresh(); return true;
  }

  function pointerPos(ev) {
    const r = canvas.getBoundingClientRect();
    return { x: ev.clientX - r.left, y: ev.clientY - r.top };
  }
  function hitTest(p) {
    let port = null;
    for (const marker of hit.portPixels) {
      const dist = Math.hypot(marker.x - p.x, marker.y - p.y);
      if (dist <= 9 && (!port || dist < port.dist)) port = { marker, dist };
    }
    if (port) return { kind: 'port', ...port.marker };
    let best = null;
    for (const d of vm.devices) {
      const b = hit.boxes.get(d.uid);
      if (!b || p.x < b.minX || p.x > b.maxX || p.y < b.minY || p.y > b.maxY) continue;
      const dist = Math.hypot(hit.projected[d.uid].x - p.x, hit.projected[d.uid].y - p.y);
      if (!best || dist < best.dist) best = { kind: 'device', uid: d.uid, dist };
    }
    return best;
  }
  const onDown = (ev) => {
    const p = pointerPos(ev);
    const found = hitTest(p);
    if (ev.button === 0 && found?.kind === 'port') { selectPort(found.uid, found.port); return; }
    if (ev.button === 0 && found?.kind === 'device') { select(found.uid); return; }
    dragging = { x: p.x, y: p.y, mode: ev.button === 2 || ev.shiftKey ? 'pan' : 'orbit', moved: false };
    canvas.setPointerCapture?.(ev.pointerId);
  };
  const onMove = (ev) => {
    if (!dragging) return;
    const p = pointerPos(ev);
    const dx = p.x - dragging.x, dy = p.y - dragging.y;
    dragging.x = p.x; dragging.y = p.y;
    if (Math.abs(dx) + Math.abs(dy) > 1) dragging.moved = true;
    if (dragging.mode === 'pan') {
      const scale = cam.dist / 520;
      cam.target.x -= dx * scale * Math.cos(cam.yaw);
      cam.target.z += dx * scale * Math.sin(cam.yaw);
      cam.target.y = clamp(cam.target.y + dy * scale, 0, 2.8);
    } else {
      cam.yaw -= dx * 0.007;
      cam.pitch = clamp(cam.pitch + dy * 0.006, -0.15, 1.55);
      cam.name = 'free';
    }
    render();
  };
  const onUp = () => { dragging = null; };
  const onWheel = (ev) => { ev.preventDefault(); zoom(Math.sign(ev.deltaY) * Math.max(0.25, cam.dist * 0.09)); };
  const onContext = (ev) => ev.preventDefault();
  const onKey = (ev) => {
    if (!selected) return;
    const step = ev.shiftKey ? 0.05 : 0.1;
    const moves = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    if (moves[ev.key]) {
      ev.preventDefault();
      const d = vm.byUid.get(selected);
      move(selected, d.pose.x + moves[ev.key][0], d.pose.z + moves[ev.key][1]);
    } else if (ev.key === '+' || ev.key === '=') zoom(-0.4);
    else if (ev.key === '-') zoom(0.4);
    else if (ev.key >= '1' && ev.key <= '4') setView(STUDIO_VIEWS[Number(ev.key) - 1]);
    else if (ev.key.toLowerCase() === 'f') inspect(selected, 'front');
    else if (ev.key.toLowerCase() === 'b') inspect(selected, 'back');
  };
  const onBarClick = (ev) => {
    const btn = ev.target.closest('button');
    if (!btn) return;
    if (btn.dataset.view) setView(btn.dataset.view);
    const action = btn.dataset.action;
    if (action === 'front' || action === 'back') inspect(selected, action);
    if (action === 'power' && selected) setPower(selected, !adapter.isPowered(selected));
    if (action === 'save') save();
    if (action === 'load') load();
    if (action === 'zoom-in') zoom(-0.5);
    if (action === 'zoom-out') zoom(0.5);
  };
  const onInspectorClick = (ev) => {
    const portBtn = ev.target.closest('.s3d-port');
    if (portBtn) { selectPort(portBtn.dataset.uid, portBtn.dataset.port); return; }
    const item = ev.target.closest('[data-select]');
    if (item) select(item.dataset.select);
  };
  const onInspectorChange = (ev) => {
    const input = ev.target.closest('input[data-axis]');
    if (!input || !selected) return;
    const d = vm.byUid.get(selected);
    const value = Number(input.value);
    if (!Number.isFinite(value)) return;
    if (input.dataset.axis === 'yaw') rotate(selected, value * Math.PI / 180);
    else if (input.dataset.axis === 'x') move(selected, value, d.pose.z);
    else if (input.dataset.axis === 'z') move(selected, d.pose.x, value);
  };
  const onResize = () => render();
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onUp);
  canvas.addEventListener('wheel', onWheel, { passive: false });
  canvas.addEventListener('contextmenu', onContext);
  canvas.addEventListener('keydown', onKey);
  root.querySelector('.s3d-bar').addEventListener('click', onBarClick);
  inspector.addEventListener('click', onInspectorClick);
  inspector.addEventListener('change', onInspectorChange);
  W.addEventListener?.('resize', onResize);
  const onMotionChange = () => {
    metrics.reducedMotion = Boolean(reducedQuery?.matches);
    if (metrics.reducedMotion) { W.cancelAnimationFrame?.(raf); raf = 0; render(); }
    else if (!raf) raf = W.requestAnimationFrame(loop);
  };
  try { reducedQuery?.addEventListener?.('change', onMotionChange); } catch { /* Safari antigo */ }

  if (autoload) load(null);
  updateInspector();
  render();
  metrics.loadMs = Math.round((performanceNow() - mountStarted) * 10) / 10;
  if (!metrics.reducedMotion) raf = W.requestAnimationFrame(loop);

  const handle = {
    contract: STUDIO3D_CONTRACT, root, canvas, host: rootHost,
    ready: Promise.resolve(adapter),
    getState: () => bench,
    getViewModel: () => vm,
    update: (next) => refresh(next),
    render,
    select,
    selectPort,
    connect: (from, to) => {
      const result = adapter.connect(from, to);
      emit(result.ok ? 'connect' : 'connect-error', { from, to, msg: result.msg || '' });
      refresh();
      return result;
    },
    disconnect,
    move,
    rotate,
    setPose: (uid, pose) => {
      const p = adapter.setPose(uid, pose);
      emit('move', { uid, pose: p }); refresh(); return p;
    },
    setPower,
    togglePower: (uid) => setPower(uid, !adapter.isPowered(uid)),
    setView,
    inspect,
    zoom,
    save,
    load,
    project: (uid) => hit.projected[uid] || null,
    ports: () => hit.portPixels.map(({ uid, port, type, dir, x, y }) => ({ uid, port, type, dir, x, y })),
    sync2D: () => ({
      devices: vm.devices.filter((d) => d.type).map((d) => ({ uid: d.uid, type: d.type, ...studioTo2D(d.pose) })),
      cables: vm.cables.map((c) => ({ id: c.id, type: c.type, from: c.from, to: c.to }))
    }),
    getMetrics: () => ({ ...metrics }),
    getActions: () => actions.slice(),
    getSnapshot: () => ({
      contract: STUDIO3D_CONTRACT,
      camera: { name: cam.name, view: cam.name, yaw: r3(cam.yaw), pitch: r3(cam.pitch), distance: r3(cam.dist), target: { ...cam.target } },
      selected, pendingPort: pendingPort ? { ...pendingPort } : null,
      inspection: inspection ? { ...inspection, parts: [...(scene.parts[inspection.uid] || [])] } : null,
      devices: vm.devices.map((d) => ({
        uid: d.uid, type: d.type, name: d.name, kind: d.kind, zone: d.zone,
        pose: { ...d.pose }, powered: d.powered, active: d.active, live: d.live,
        ports: d.ports.map((p) => ({ id: p.id, dir: p.dir, type: p.type, connected: p.connected }))
      })),
      cables: vm.cables.map((c) => ({ ...c, from: { ...c.from }, to: { ...c.to } })),
      parts: { ...scene.parts },
      power: { ...vm.power }, signals: { ...vm.signals },
      monitorSource: { ...vm.monitorSource },
      metrics: { ...metrics }, actions: actions.slice(-12),
      sceneState: { available: adapter.available, names: { ...adapter.names } }
    }),
    destroy: () => {
      disposed = true;
      W.cancelAnimationFrame?.(raf);
      try { glr?.dispose(); } catch { /* contexto perdido */ }
      glr = null;
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
      canvas.removeEventListener('wheel', onWheel);
      canvas.removeEventListener('contextmenu', onContext);
      canvas.removeEventListener('keydown', onKey);
      root.querySelector('.s3d-bar').removeEventListener('click', onBarClick);
      inspector.removeEventListener('click', onInspectorClick);
      inspector.removeEventListener('change', onInspectorChange);
      W.removeEventListener?.('resize', onResize);
      try { reducedQuery?.removeEventListener?.('change', onMotionChange); } catch { /* ignorado */ }
      root.remove();
    }
  };
  if (W.OnAirStudio3D === undefined) W.OnAirStudio3D = handle;
  emit('mount', { contract: STUDIO3D_CONTRACT, sceneState: adapter.available });
  return handle;
}

export default mountStudio3d;
