// Estádio de futebol em WebGL sobre a ponte determinística do Sports Engine.
//
// Um único mundo 3D (mesmo snapshot) alimenta 8 câmeras independentes, o
// programa/preview, o replay e o renderizador 2D de fallback. Nenhuma regra de
// partida é reimplementada aqui: placar, relógio, gols e quadros vêm do bridge.
//
// Contrato: onair.stadium3d/1

import {
  SPORTS_ENGINE_CONTRACT,
  CAMERA_IDS,
  TICK_MS,
  createMatchBridge,
  tickBridge,
  bridgeStatus,
  cameraFrame,
  markIn,
  markOut,
  prepareReplay,
  playReplay,
  putReplayOnAir,
  returnLive,
  listCameras
} from '../data/sports-engine-bridge.js';
import {
  SPORTS_3D_ADAPTER_CONTRACT,
  snapshotToScene,
  cameraPose,
  replayPose,
  applyVisualState,
  cameraSelection,
  sceneSignature
} from '../data/sports-3d-adapter.js';
import { FIELD } from '../../integracao-replay/src/core/constants.js';

export const STADIUM3D_CONTRACT = 'onair.stadium3d/1';
export const SCENE3D_CONTRACT = 'onair.scene3d/1'; // contrato opcional do módulo externo
export const STADIUM3D_CSS_URL = new URL('./stadium3d.css', import.meta.url).href;
export const SPEEDS = Object.freeze([0.1, 0.25, 0.5, 0.75, 1, 1.5, 2]);
const CAMERA_LIST = listCameras();
const cameraLabel = (id) => CAMERA_LIST.find((camera) => camera.id === id)?.label || String(id).toUpperCase();

const PROFILES = Object.freeze({
  desktop: Object.freeze({ program: [960, 540], preview: [480, 270], tile: [320, 180] }),
  mobile: Object.freeze({ program: [480, 270], preview: [320, 180], tile: [160, 90] })
});

const COLOR = Object.freeze({
  grassA: [0.13, 0.42, 0.20, 1],
  grassB: [0.11, 0.37, 0.17, 1],
  apron: [0.08, 0.24, 0.13, 1],
  line: [0.93, 0.96, 0.97, 1],
  post: [0.96, 0.97, 0.99, 1],
  net: [0.72, 0.78, 0.82, 1],
  stand: [0.13, 0.17, 0.22, 1],
  standEdge: [0.20, 0.27, 0.33, 1],
  seat: [0.20, 0.32, 0.44, 1],
  bench: [0.26, 0.34, 0.39, 1],
  pole: [0.45, 0.50, 0.54, 1],
  lamp: [1.00, 0.94, 0.72, 1],
  tunnel: [0.04, 0.06, 0.08, 1],
  skin: [0.84, 0.64, 0.49, 1],
  blue: [0.22, 0.66, 1.00, 1],
  blueDark: [0.10, 0.31, 0.55, 1],
  gkBlue: [0.18, 0.86, 0.56, 1],
  orange: [1.00, 0.55, 0.24, 1],
  orangeDark: [0.55, 0.25, 0.09, 1],
  gkOrange: [0.94, 0.86, 0.22, 1],
  referee: [1.00, 0.82, 0.25, 1],
  refereeDark: [0.10, 0.11, 0.13, 1],
  boot: [0.07, 0.08, 0.09, 1],
  sock: [0.92, 0.94, 0.96, 1],
  ball: [0.98, 0.98, 0.96, 1],
  ballPatch: [0.14, 0.16, 0.18, 1],
  shadow: [0.02, 0.05, 0.02, 0.38],
  roof: [0.16, 0.22, 0.28, 1],
  flag: [0.98, 0.36, 0.18, 1],
  adA: [0.18, 0.36, 0.58, 1],
  adB: [0.58, 0.24, 0.22, 1]
});

// ---------------------------------------------------------------- DOM helpers

function el(doc, tag, attrs = {}, text = '') {
  const node = doc.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === undefined || value === null) continue;
    node.setAttribute(key, String(value));
  }
  if (text) node.textContent = String(text);
  return node;
}

function button(doc, id, label, onClick) {
  const node = el(doc, 'button', { 'data-st3d': id, type: 'button' }, label);
  node.addEventListener('click', onClick);
  return node;
}

function select(doc, id, options, value) {
  const node = el(doc, 'select', { 'data-st3d': id });
  for (const option of options) {
    const item = el(doc, 'option', { value: option.value }, option.label);
    if (option.value === value) item.selected = true;
    node.appendChild(item);
  }
  return node;
}

function canvas(doc, id, width, height, extra = {}) {
  return el(doc, 'canvas', { 'data-st3d': id, width, height, ...extra });
}

function context2d(node) {
  return node && typeof node.getContext === 'function' ? node.getContext('2d') : null;
}

function resolveProfile(win, override) {
  const mode = (win?.innerWidth ?? 1280) <= 720 ? 'mobile' : 'desktop';
  const base = PROFILES[mode];
  const merged = { mode, ...base, ...(override || {}) };
  return merged;
}

function sizeOf(value) {
  return Array.isArray(value) ? { width: value[0], height: value[1] } : { ...value };
}

function multiplyMat4(a, b) {
  const out = new Float32Array(16);
  for (let col = 0; col < 4; col += 1) {
    for (let row = 0; row < 4; row += 1) {
      let sum = 0;
      for (let k = 0; k < 4; k += 1) sum += a[row + k * 4] * b[k + col * 4];
      out[row + col * 4] = sum;
    }
  }
  return out;
}

// ------------------------------------------------------------ geometria (11 floats/vertex)

const VERTEX_FLOATS = 11;

function createBuilder() {
  const data = [];
  const vertex = (p, color, normal = [0, 1, 0], size = 1) => {
    data.push(p[0], p[1], p[2], color[0], color[1], color[2], color[3],
      normal[0], normal[1], normal[2], size);
  };
  const faceNormal = (a, b, c) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    const len = Math.hypot(n[0], n[1], n[2]) || 1;
    return [n[0] / len, n[1] / len, n[2] / len];
  };
  const face = (points, color, normal = null) => {
    const n = normal || faceNormal(points[0], points[1], points[2]);
    vertex(points[0], color, n); vertex(points[1], color, n); vertex(points[2], color, n);
    vertex(points[0], color, n); vertex(points[2], color, n); vertex(points[3], color, n);
  };
  const box = (cx, cy, cz, sx, sy, sz, color) => {
    const x0 = cx - sx / 2, x1 = cx + sx / 2;
    const y0 = cy - sy / 2, y1 = cy + sy / 2;
    const z0 = cz - sz / 2, z1 = cz + sz / 2;
    face([[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], color, [1, 0, 0]);
    face([[x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [x0, y0, z0]], color, [-1, 0, 0]);
    face([[x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0]], color, [0, 1, 0]);
    face([[x0, y0, z1], [x0, y0, z0], [x1, y0, z0], [x1, y0, z1]], color, [0, -1, 0]);
    face([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], color, [0, 0, 1]);
    face([[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], color, [0, 0, -1]);
  };
  const sphere = (cx, cy, cz, radius, color, alt = null, segments = 10, rings = 6) => {
    const point = (theta, phi) => [
      cx + radius * Math.sin(theta) * Math.cos(phi),
      cy + radius * Math.cos(theta),
      cz + radius * Math.sin(theta) * Math.sin(phi)
    ];
    for (let ring = 0; ring < rings; ring += 1) {
      const t0 = (Math.PI * ring) / rings;
      const t1 = (Math.PI * (ring + 1)) / rings;
      for (let s = 0; s < segments; s += 1) {
        const p0 = (Math.PI * 2 * s) / segments;
        const p1 = (Math.PI * 2 * (s + 1)) / segments;
        face([point(t0, p0), point(t1, p0), point(t1, p1), point(t0, p1)],
          alt && (ring + s) % 5 === 0 ? alt : color);
      }
    }
  };
  const groundLine = (x1, z1, x2, z2, width, color, y = 0.025) => {
    const dx = x2 - x1, dz = z2 - z1;
    const len = Math.hypot(dx, dz) || 1;
    const px = (-dz / len) * width / 2, pz = (dx / len) * width / 2;
    face([[x1 + px, y, z1 + pz], [x2 + px, y, z2 + pz],
      [x2 - px, y, z2 - pz], [x1 - px, y, z1 - pz]], color, [0, 1, 0]);
  };
  const groundCircle = (cx, cz, radius, width, color, y = 0.025, segments = 64) => {
    for (let s = 0; s < segments; s += 1) {
      const a0 = (Math.PI * 2 * s) / segments;
      const a1 = (Math.PI * 2 * (s + 1)) / segments;
      groundLine(cx + Math.cos(a0) * radius, cz + Math.sin(a0) * radius,
        cx + Math.cos(a1) * radius, cz + Math.sin(a1) * radius, width, color, y);
    }
  };
  const point = (x, y, z, color, size = 4) => vertex([x, y, z], color, [0, 1, 0], size);
  return { data, vertex, face, box, sphere, groundLine, groundCircle, point };
}

function buildStadium(b) {
  const halfL = FIELD.length / 2;
  const halfW = FIELD.width / 2;
  b.box(0, -0.16, 0, 136, 0.2, 96, COLOR.apron);
  const stripes = 14;
  for (let i = 0; i < stripes; i += 1) {
    const x0 = -halfL + (FIELD.length * i) / stripes;
    const x1 = -halfL + (FIELD.length * (i + 1)) / stripes;
    b.box((x0 + x1) / 2, -0.05, 0, x1 - x0, 0.1, FIELD.width, i % 2 ? COLOR.grassA : COLOR.grassB);
  }

  // Linhas: retângulo, meio-campo, círculo central, áreas e marcas de pênalti.
  const w = 0.16;
  b.groundLine(-halfL, -halfW, halfL, -halfW, w, COLOR.line);
  b.groundLine(-halfL, halfW, halfL, halfW, w, COLOR.line);
  b.groundLine(-halfL, -halfW, -halfL, halfW, w, COLOR.line);
  b.groundLine(halfL, -halfW, halfL, halfW, w, COLOR.line);
  b.groundLine(0, -halfW, 0, halfW, w, COLOR.line);
  b.groundCircle(0, 0, FIELD.centerRadius, w, COLOR.line);
  b.groundCircle(0, 0, 0.3, 0.3, COLOR.line);
  for (const sign of [-1, 1]) {
    const boxX = sign * (halfL - FIELD.penaltyDepth);
    const areaX = sign * (halfL - FIELD.goalAreaDepth);
    const outerX = sign * halfL;
    b.groundLine(boxX, -FIELD.penaltyWidth / 2, boxX, FIELD.penaltyWidth / 2, w, COLOR.line);
    b.groundLine(boxX, -FIELD.penaltyWidth / 2, outerX, -FIELD.penaltyWidth / 2, w, COLOR.line);
    b.groundLine(boxX, FIELD.penaltyWidth / 2, outerX, FIELD.penaltyWidth / 2, w, COLOR.line);
    b.groundLine(areaX, -FIELD.goalAreaWidth / 2, areaX, FIELD.goalAreaWidth / 2, w, COLOR.line);
    b.groundLine(areaX, -FIELD.goalAreaWidth / 2, outerX, -FIELD.goalAreaWidth / 2, w, COLOR.line);
    b.groundLine(areaX, FIELD.goalAreaWidth / 2, outerX, FIELD.goalAreaWidth / 2, w, COLOR.line);
    b.groundCircle(sign * (halfL - 11), 0, 0.35, 0.35, COLOR.line, 0.026, 16);
    // Meia-lua da área de pênalti (arco voltado ao centro)
    const arcCx = sign * (halfL - 11);
    const arcR = FIELD.centerRadius;
    const arcSegs = 20;
    for (let s = 0; s < arcSegs; s += 1) {
      const t0 = -0.92 + (1.84 * s) / arcSegs;
      const t1 = -0.92 + (1.84 * (s + 1)) / arcSegs;
      const ax0 = arcCx - sign * Math.cos(t0) * arcR;
      const az0 = Math.sin(t0) * arcR;
      const ax1 = arcCx - sign * Math.cos(t1) * arcR;
      const az1 = Math.sin(t1) * arcR;
      if (Math.abs(ax0) <= Math.abs(boxX) && Math.abs(ax1) <= Math.abs(boxX)) {
        b.groundLine(ax0, az0, ax1, az1, w, COLOR.line);
      }
    }
  }
  // Bandeirinhas de escanteio nos 4 cantos do gramado.
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const cx = sx * halfL, cz = sz * halfW;
      b.box(cx, 0.78, cz, 0.06, 1.56, 0.06, COLOR.post);
      b.box(cx - sx * 0.24, 1.40, cz, 0.44, 0.28, 0.04, COLOR.flag);
    }
  }

  // Gols e redes (malha de linhas finas, sem textura).
  for (const sign of [-1, 1]) {
    const x = sign * halfL;
    const back = sign * (halfL + 2.6);
    const halfGoal = FIELD.goalWidth / 2;
    for (const z of [-halfGoal, halfGoal]) {
      b.box(x, FIELD.goalHeight / 2, z, 0.16, FIELD.goalHeight, 0.16, COLOR.post);
      for (let i = 1; i < 5; i += 1) {
        const zz = -halfGoal + (FIELD.goalWidth * i) / 5;
        b.box(back, 0.02, zz, 0.05, FIELD.goalHeight, 0.05, COLOR.net);
      }
    }
    b.box(x, FIELD.goalHeight, 0, 0.16, 0.16, FIELD.goalWidth, COLOR.post);
    for (let i = 1; i < 5; i += 1) {
      const yy = (FIELD.goalHeight * i) / 5;
      b.box(back, yy, 0, 0.05, 0.05, FIELD.goalWidth, COLOR.net);
    }
    for (let i = 0; i <= 8; i += 1) {
      const yy = (FIELD.goalHeight * i) / 8;
      b.box((x + back) / 2, yy, -halfGoal, Math.abs(back - x), 0.04, 0.04, COLOR.net);
      b.box((x + back) / 2, yy, halfGoal, Math.abs(back - x), 0.04, 0.04, COLOR.net);
    }
    b.box(back, FIELD.goalHeight, 0, Math.abs(back - x), 0.04, FIELD.goalWidth, COLOR.net);
  }

  // Arquibancadas em quatro lados, com degraus ascendentes.
  for (let tier = 0; tier < 5; tier += 1) {
    const y = 1.1 + tier * 1.5;
    const north = 38 + tier * 3.2;
    const east = 59 + tier * 3.2;
    b.box(0, y / 2, north, 132, y, 3.2, tier % 2 ? COLOR.stand : COLOR.seat);
    b.box(0, y / 2, -north, 132, y, 3.2, tier % 2 ? COLOR.seat : COLOR.stand);
    b.box(east, y / 2, 0, 3.2, y, 94, tier % 2 ? COLOR.stand : COLOR.seat);
    b.box(-east, y / 2, 0, 3.2, y, 94, tier % 2 ? COLOR.seat : COLOR.stand);
    b.box(0, y, north - 1.6, 132, 0.12, 0.2, COLOR.standEdge);
    b.box(0, y, -north + 1.6, 132, 0.12, 0.2, COLOR.standEdge);
    b.box(east - 1.6, y, 0, 0.2, 0.12, 94, COLOR.standEdge);
    b.box(-east + 1.6, y, 0, 0.2, 0.12, 94, COLOR.standEdge);
  }

  // Bancos, túnel, refletores e placas publicitárias.
  for (const bx of [-13, 13]) {
    b.box(bx, 0.55, -35.5, 6.2, 0.22, 2.1, COLOR.bench);
    b.box(bx, 1.3, -36.4, 6.2, 1.3, 0.16, COLOR.bench);
    b.box(bx, 2.25, -35.5, 6.6, 0.12, 2.6, COLOR.standEdge);
    for (const dx of [-2.9, 2.9]) b.box(bx + dx, 1.3, -35.5, 0.12, 2, 0.12, COLOR.pole);
  }
  b.box(-halfL - 4.5, 1.8, 0, 5, 3.6, 9, COLOR.standEdge);
  b.box(-halfL - 1.95, 1.5, 0, 0.2, 3, 6.5, COLOR.tunnel);
  for (const lx of [-66, 66]) {
    for (const lz of [-46, 46]) {
      b.box(lx, 12, lz, 0.55, 24, 0.55, COLOR.pole);
      b.box(lx, 24.4, lz, 3.8, 1.5, 5.6, COLOR.lamp);
    }
  }
  // Marquise/cobertura das arquibancadas laterais (silhueta de estádio real)
  for (const sz of [-1, 1]) {
    b.box(0, 12.6, sz * 50, 134, 0.45, 9.5, COLOR.roof);
    b.box(0, 12.2, sz * 45.2, 134, 0.32, 0.35, COLOR.standEdge);
  }
  for (let i = -8; i <= 8; i += 1) {
    const color = i % 2 === 0 ? COLOR.adA : COLOR.adB;
    b.box(i * 7.6, 0.65, 36.1, 7.4, 1.1, 0.18, color);
    b.box(i * 7.6, 0.65, -36.1, 7.4, 1.1, 0.18, color);
  }
}

function buildCrowd() {
  const b = createBuilder();
  let state = 0x2f6e2b1;
  const rnd = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  const palette = [COLOR.blue, COLOR.orange, COLOR.referee, COLOR.line, COLOR.seat, COLOR.standEdge];
  for (let tier = 0; tier < 5; tier += 1) {
    const y = 1.1 + tier * 1.5 + 0.85;
    const north = 38 + tier * 3.2;
    const east = 59 + tier * 3.2;
    for (let i = 0; i < 150; i += 1) {
      const color = palette[Math.floor(rnd() * palette.length)];
      const size = 3 + rnd() * 3;
      b.point(-64 + rnd() * 128, y, north - 1 + rnd() * 1.8, color, size);
      b.point(-64 + rnd() * 128, y, -north + 1 - rnd() * 1.8, color, size);
      b.point(east - 1 + rnd() * 1.8, y, -45 + rnd() * 90, color, size);
      b.point(-east + 1 - rnd() * 1.8, y, -45 + rnd() * 90, color, size);
    }
  }
  return b.data;
}

function transformPoint(local, cfg) {
  const x = local[0] - cfg.pivot[0];
  const y = local[1] - cfg.pivot[1];
  const z = local[2] - cfg.pivot[2];
  const cp = Math.cos(cfg.pitch), sp = Math.sin(cfg.pitch);
  const xp = x * cp - y * sp, yp = x * sp + y * cp;
  const cy = Math.cos(cfg.yaw), sy = Math.sin(cfg.yaw);
  return [
    cfg.base[0] + xp * cy + z * sy,
    cfg.base[1] + yp,
    cfg.base[2] - xp * sy + z * cy
  ];
}

function addTransformedBox(b, center, size, color, cfg) {
  const x0 = center[0] - size[0] / 2, x1 = center[0] + size[0] / 2;
  const y0 = center[1] - size[1] / 2, y1 = center[1] + size[1] / 2;
  const z0 = center[2] - size[2] / 2, z1 = center[2] + size[2] / 2;
  const p = (x, y, z) => transformPoint([x, y, z], cfg);
  b.face([p(x0, y0, z0), p(x0, y1, z0), p(x0, y1, z1), p(x0, y0, z1)], color);
  b.face([p(x1, y0, z1), p(x1, y1, z1), p(x1, y1, z0), p(x1, y0, z0)], color);
  b.face([p(x0, y1, z0), p(x1, y1, z0), p(x1, y1, z1), p(x0, y1, z1)], color);
  b.face([p(x0, y0, z1), p(x1, y0, z1), p(x1, y0, z0), p(x0, y0, z0)], color);
  b.face([p(x0, y0, z1), p(x0, y1, z1), p(x1, y1, z1), p(x1, y0, z1)], color);
  b.face([p(x1, y0, z0), p(x1, y1, z0), p(x0, y1, z0), p(x0, y0, z0)], color);
}

function addHuman(b, entity, kit, kitDark) {
  const base = [entity.x, entity.z, -entity.y];
  const yaw = entity.heading || 0;
  const phase = entity.stridePhase || 0;
  const pose = entity.pose || 'idle';
  const cfg = (pivot, pitch) => ({ base, yaw, pitch, pivot });
  const idle = cfg([0, 0, 0], 0);
  const celebrate = pose === 'celebrate';
  const bob = celebrate ? 0.05 + Math.sin(phase * 0.4) * 0.03 : 0;
  idle.base = [base[0], base[1] + bob, base[2]];

  // Sombra de contato no gramado sob cada jogador/árbitro
  b.box(base[0], 0.022, base[2], 0.72, 0.015, 0.72, COLOR.shadow);

  // Tronco, faixa dorsal e calção com proporção humana (1,80 m)
  addTransformedBox(b, [0, 1.24, 0], [0.34, 0.58, 0.46], kit, idle);
  addTransformedBox(b, [-0.175, 1.26, 0], [0.02, 0.20, 0.16], COLOR.sock, idle);
  addTransformedBox(b, [0, 0.88, 0], [0.37, 0.26, 0.48], kitDark, idle);
  const headCfg = { ...idle };
  // Cabeça/esfera é gerada em torno da origem do corpo e transformada vértice a vértice.
  const head = createBuilder();
  head.sphere(0, 1.71, 0, 0.13, COLOR.skin, null, 8, 5);
  for (let i = 0; i < head.data.length; i += VERTEX_FLOATS) {
    const p = transformPoint([head.data[i], head.data[i + 1], head.data[i + 2]], headCfg);
    head.data[i] = p[0]; head.data[i + 1] = p[1]; head.data[i + 2] = p[2];
  }
  b.data.push(...head.data);

  const swing = pose === 'run' ? Math.sin(phase) * 0.52 : 0;
  const kick = pose === 'kick' ? 1.05 : 0;
  for (const sign of [-1, 1]) {
    const legPitch = sign * swing + (sign > 0 ? kick : 0);
    const leg = cfg([0, 0.88, sign * 0.13], legPitch);
    addTransformedBox(b, [0, 0.62, 0], [0.16, 0.42, 0.16], COLOR.skin, leg);
    addTransformedBox(b, [0, 0.25, 0], [0.15, 0.36, 0.15], COLOR.sock, leg);
    addTransformedBox(b, [0.08, 0.04, 0], [0.27, 0.11, 0.17], COLOR.boot, leg);
  }
  for (const sign of [-1, 1]) {
    const armPitch = celebrate
      ? -2.3
      : (pose === 'run' ? -sign * swing * 0.78 : (pose === 'kick' ? -0.7 : 0.06));
    const arm = cfg([0, 1.46, sign * 0.27], armPitch);
    addTransformedBox(b, [0, -0.22, 0], [0.13, 0.34, 0.13], kit, arm);
    addTransformedBox(b, [0, -0.52, 0], [0.11, 0.32, 0.11], COLOR.skin, arm);
  }
}

function buildDynamic(scene, engine) {
  const b = createBuilder();
  if (engine && typeof engine.buildDynamic === 'function') {
    engine.buildDynamic({ b, FIELD, COLOR, transformPoint, addTransformedBox }, scene);
    return b.data;
  }
  const ball = scene.ball;
  b.box(ball.x, 0.02, -ball.y, 0.6, 0.02, 0.6, COLOR.shadow);
  b.sphere(ball.x, ball.z + 0.11, -ball.y, 0.11, COLOR.ball, COLOR.ballPatch, 10, 6);
  for (const player of scene.players) {
    const blue = player.team === 'blue';
    const isGk = player.role === 'GK';
    const kit = isGk ? (blue ? COLOR.gkBlue : COLOR.gkOrange) : (blue ? COLOR.blue : COLOR.orange);
    addHuman(b, player, kit, blue ? COLOR.blueDark : COLOR.orangeDark);
  }
  addHuman(b, scene.referee, COLOR.referee, COLOR.refereeDark);
  return b.data;
}

// ------------------------------------------------------------------- WebGL

const VERTEX_SHADER = `
attribute vec3 aPos;
attribute vec4 aColor;
attribute vec3 aNormal;
attribute float aSize;
uniform mat4 uVP;
uniform vec3 uLight;
uniform float uIsCrowd;
uniform float uTick;
varying vec4 vColor;
varying float vFog;
void main() {
  vec3 p = aPos;
  float wave = uIsCrowd * sin(uTick * 0.11 + p.x * 0.13 + p.z * 0.07) * 0.24;
  p.y += wave;
  vec3 n = normalize(aNormal);
  float key = max(dot(n, uLight), 0.0);
  float fill = max(dot(n, normalize(vec3(-0.45, 0.55, -0.65))), 0.0);
  vec3 shade = vec3(0.46, 0.49, 0.54) + key * vec3(0.56, 0.54, 0.50) + fill * vec3(0.18, 0.22, 0.28);
  vColor = vec4(clamp(aColor.rgb * shade, 0.0, 1.0), aColor.a);
  gl_Position = uVP * vec4(p, 1.0);
  gl_PointSize = uIsCrowd > 0.5 ? clamp(aSize * 46.0 / max(gl_Position.w, 12.0), 1.4, 3.8) : aSize;
  vFog = clamp((gl_Position.w - 95.0) / 180.0, 0.0, 0.42);
}`;

const FRAGMENT_SHADER = `
precision mediump float;
varying vec4 vColor;
varying float vFog;
void main() {
  vec3 sky = vec3(0.04, 0.07, 0.11);
  gl_FragColor = vec4(mix(vColor.rgb, sky, vFog), vColor.a);
}`;

function compile(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    throw new Error(`shader falhou: ${log}`);
  }
  return shader;
}

function createRenderer(doc, engine = null) {
  const surface = canvas(doc, 'gl-surface', 16, 16);
  let gl = null;
  try {
    const options = { preserveDrawingBuffer: true, antialias: false, alpha: false, depth: true };
    gl = surface.getContext('webgl', options) || surface.getContext('experimental-webgl', options);
  } catch (error) {
    gl = null;
  }
  if (!gl) return null;
  const program = gl.createProgram();
  gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERTEX_SHADER));
  gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(`programa WebGL falhou: ${gl.getProgramInfoLog(program)}`);
  }
  gl.useProgram(program);
  const loc = {
    pos: gl.getAttribLocation(program, 'aPos'),
    color: gl.getAttribLocation(program, 'aColor'),
    normal: gl.getAttribLocation(program, 'aNormal'),
    size: gl.getAttribLocation(program, 'aSize'),
    vp: gl.getUniformLocation(program, 'uVP'),
    light: gl.getUniformLocation(program, 'uLight'),
    crowd: gl.getUniformLocation(program, 'uIsCrowd'),
    tick: gl.getUniformLocation(program, 'uTick')
  };
  gl.uniform3f(loc.light, 0.4, 0.86, 0.3);
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  gl.disable(gl.CULL_FACE);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

  const buffers = {
    static: gl.createBuffer(),
    crowd: gl.createBuffer(),
    dynamic: gl.createBuffer()
  };
  let dynamicScratch = new Float32Array(2048);
  const upload = (buffer, data, usage, reuseScratch = false) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    let typed;
    if (reuseScratch) {
      if (dynamicScratch.length < data.length) {
        let next = dynamicScratch.length * 2;
        while (next < data.length) next *= 2;
        dynamicScratch = new Float32Array(next);
      }
      dynamicScratch.set(data);
      typed = dynamicScratch.subarray(0, data.length);
    } else {
      typed = new Float32Array(data);
    }
    gl.bufferData(gl.ARRAY_BUFFER, typed, usage);
    return Math.floor(data.length / VERTEX_FLOATS);
  };
  const staticB = createBuilder();
  const buildStatic = (target) => {
    if (engine && typeof engine.buildStatic === 'function') {
      engine.buildStatic({ b: target, FIELD, COLOR, transformPoint, addTransformedBox });
    } else {
      buildStadium(target);
    }
  };
  buildStatic(staticB);
  const counts = {
    static: upload(buffers.static, staticB.data, gl.STATIC_DRAW),
    crowd: upload(buffers.crowd, buildCrowd(), gl.STATIC_DRAW),
    dynamic: 0
  };
  const bindAttributes = () => {
    const stride = VERTEX_FLOATS * 4;
    gl.vertexAttribPointer(loc.pos, 3, gl.FLOAT, false, stride, 0);
    gl.vertexAttribPointer(loc.color, 4, gl.FLOAT, false, stride, 12);
    gl.vertexAttribPointer(loc.normal, 3, gl.FLOAT, false, stride, 28);
    gl.vertexAttribPointer(loc.size, 1, gl.FLOAT, false, stride, 40);
    gl.enableVertexAttribArray(loc.pos);
    gl.enableVertexAttribArray(loc.color);
    gl.enableVertexAttribArray(loc.normal);
    gl.enableVertexAttribArray(loc.size);
  };
  return {
    surface,
    gl,
    counts,
    uploadDynamic(data) {
      counts.dynamic = upload(buffers.dynamic, data, gl.DYNAMIC_DRAW, true);
    },
    rebuildStatic(nextEngine) {
      const rebuilt = createBuilder();
      if (nextEngine && typeof nextEngine.buildStatic === 'function') {
        nextEngine.buildStatic({ b: rebuilt, FIELD, COLOR, transformPoint, addTransformedBox });
      } else {
        buildStadium(rebuilt);
      }
      counts.static = upload(buffers.static, rebuilt.data, gl.STATIC_DRAW);
      return counts.static;
    },
    draw(pose, scene, width, height) {
      if (surface.width !== width || surface.height !== height) {
        surface.width = width;
        surface.height = height;
      }
      gl.viewport(0, 0, width, height);
      gl.clearColor(0.03, 0.06, 0.08, 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const vp = multiplyMat4(pose.projectionMatrix, pose.viewMatrix);
      gl.uniformMatrix4fv(loc.vp, false, vp);
      gl.uniform1f(loc.tick, scene.tick);
      bindAttributes();

      gl.uniform1f(loc.crowd, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffers.static);
      bindAttributes();
      gl.drawArrays(gl.TRIANGLES, 0, counts.static);
      gl.uniform1f(loc.crowd, 1);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffers.crowd);
      bindAttributes();
      gl.drawArrays(gl.POINTS, 0, counts.crowd);
      gl.uniform1f(loc.crowd, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffers.dynamic);
      bindAttributes();
      gl.drawArrays(gl.TRIANGLES, 0, counts.dynamic);
    },
    dispose() {
      for (const buffer of Object.values(buffers)) gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    }
  };
}

// ------------------------------------------------------------------- mount

export function mountStadium3d({
  doc = globalThis.document,
  win = globalThis.window,
  host = null,
  bridge = null,
  state = null,
  profile = null,
  seed = 'estadio-local',
  autoStart = true,
  engine = null
} = {}) {
  if (!doc || typeof doc.createElement !== 'function') throw new TypeError('document injetado inválido');
  if (!host || typeof host.appendChild !== 'function') throw new TypeError('host inválido');
  const matchBridge = bridge || createMatchBridge({ seed });
  if (matchBridge.contract !== SPORTS_ENGINE_CONTRACT) {
    throw new RangeError('montagem exige a ponte onair.replay.integration/2');
  }

  let settings = resolveProfile(win, profile);
  let renderer = null;
  let externalEngine = null;
  if (engine) {
    if (typeof engine.buildStatic !== 'function' || typeof engine.buildDynamic !== 'function') {
      throw new TypeError('engine deve implementar buildStatic e buildDynamic');
    }
    externalEngine = engine;
  }

  if (typeof host.replaceChildren === 'function') host.replaceChildren();
  else host.textContent = '';
  if (doc.head && !doc.querySelector('link[href="' + STADIUM3D_CSS_URL + '"]')) {
    const link = el(doc, 'link', { rel: 'stylesheet', href: STADIUM3D_CSS_URL });
    doc.head.appendChild(link);
  }

  const root = el(doc, 'section', {
    class: 'st3d',
    'data-st3d': 'root',
    'data-contract': STADIUM3D_CONTRACT,
    'data-bridge': SPORTS_ENGINE_CONTRACT,
    'data-adapter': SPORTS_3D_ADAPTER_CONTRACT,
    'data-seed': matchBridge.seed
  });
  host.appendChild(root);

  const head = el(doc, 'header', { class: 'st3d-head' });
  const label = el(doc, 'span', { 'data-st3d': 'label' }, 'Estádio 3D · demonstração local do Sports Engine');
  const score = el(doc, 'span', { class: 'st3d-chip', 'data-st3d': 'score' }, 'AZUL 0 × 0 LARANJA');
  const clock = el(doc, 'span', { class: 'st3d-chip', 'data-st3d': 'clock' }, '00:00:00:00');
  const mode = el(doc, 'span', { class: 'st3d-chip', 'data-st3d': 'mode' }, 'LIVE');
  const fpsChip = el(doc, 'span', { class: 'st3d-chip', 'data-st3d': 'fps' }, '0 FPS');
  const rendererChip = el(doc, 'span', { class: 'st3d-chip', 'data-st3d': 'renderer-chip' }, 'WEBGL');
  head.append(label, score, clock, mode, fpsChip, rendererChip);
  root.appendChild(head);

  const main = el(doc, 'div', { class: 'st3d-main' });
  const screens = el(doc, 'div', { class: 'st3d-screens' });
  const targets = [];

  function makeScreen(kind, canvasId, nameId) {
    const wrap = el(doc, 'div', { class: `st3d-screen st3d-screen--${kind}`, 'data-st3d': `${kind}-wrap` });
    const size = sizeOf(settings[kind]);
    const screenCanvas = canvas(doc, canvasId, size.width, size.height);
    const tally = el(doc, 'div', { class: 'st3d-tally' });
    const name = el(doc, 'span', { 'data-st3d': nameId }, 'CAM 1');
    tally.append(doc.createTextNode(kind === 'program' ? 'PROGRAM · ' : 'PREVIEW · '), name);
    wrap.append(screenCanvas, tally);
    let gc = null;
    let scorebug = null;
    if (kind === 'program') {
      scorebug = el(doc, 'div', { class: 'st3d-scorebug', 'data-st3d': 'scorebug' }, 'AZUL 0 × 0 LARANJA · 00:00 · LIVE');
      wrap.appendChild(scorebug);
      gc = el(doc, 'div', { class: 'st3d-gc', 'data-st3d': 'gc-text' });
      gc.hidden = true;
      wrap.appendChild(gc);
    }
    screens.appendChild(wrap);
    const target = {
      id: kind,
      canvas: screenCanvas,
      ctx: context2d(screenCanvas),
      name,
      gc,
      scorebug,
      cameraId: kind === 'program' ? 'cam-1' : matchBridge.switcher.preview,
      size: settings[kind]
    };
    targets.push(target);
    return target;
  }

  const programTarget = makeScreen('program', 'program', 'program-name');
  const previewTarget = makeScreen('preview', 'preview', 'preview-name');
  main.appendChild(screens);

  const controls = el(doc, 'div', { class: 'st3d-controls' });
  const switchGroup = el(doc, 'div', { class: 'st3d-group' });
  switchGroup.append(
    button(doc, 'cut', 'CORTAR', () => cut()),
    button(doc, 'gc', 'GC', () => toggleGc()),
    button(doc, 'pause', 'PAUSAR', () => pause())
  );
  controls.appendChild(switchGroup);

  const markGroup = el(doc, 'fieldset', { class: 'st3d-fieldset' });
  markGroup.appendChild(el(doc, 'legend', {}, 'REPLAY · IN/OUT'));
  const markButtons = el(doc, 'div', { class: 'st3d-group' });
  markButtons.append(
    button(doc, 'mark-in', 'IN', () => { markIn(matchBridge); render(); }),
    button(doc, 'mark-out', 'OUT', () => { markOut(matchBridge); render(); }),
    button(doc, 'prepare', 'PREPARAR', () => prepareReplayScene()),
    button(doc, 'play', 'RODAR', () => {
      const speed = Number(speedSelect.value);
      playReplay(matchBridge, { speed, cameraId: replayCameraSelect.value });
      render();
    })
  );
  markGroup.appendChild(markButtons);
  controls.appendChild(markGroup);

  const replayGroup = el(doc, 'fieldset', { class: 'st3d-fieldset' });
  replayGroup.appendChild(el(doc, 'legend', {}, 'REPLAY · ÂNGULO/VELOCIDADE'));
  const replayRow = el(doc, 'div', { class: 'st3d-group' });
  const replayCameraSelect = select(doc, 'replay-camera',
    CAMERA_LIST.map((camera) => ({ value: camera.id, label: camera.label })), 'cam-3');
  const speedSelect = select(doc, 'speed',
    SPEEDS.map((speed) => ({ value: String(speed), label: `${speed}x` })), '1');
  replayRow.append(replayCameraSelect, speedSelect);
  replayGroup.appendChild(replayRow);
  const airGroup = el(doc, 'div', { class: 'st3d-group' });
  airGroup.append(
    button(doc, 'put-air', 'REPLAY NO AR', () => { putReplayOnAir(matchBridge); render(); }),
    button(doc, 'return-live', 'VOLTAR AO VIVO', () => { returnLive(matchBridge); render(); })
  );
  replayGroup.appendChild(airGroup);
  controls.appendChild(replayGroup);

  const telemetryGroup = el(doc, 'fieldset', { class: 'st3d-fieldset', 'data-st3d': 'telemetry' });
  telemetryGroup.appendChild(el(doc, 'legend', {}, 'ÁUDIO PGM & STREAMING'));
  const vuRow = el(doc, 'div', { class: 'st3d-vu-row' });
  const vuLFill = el(doc, 'span', { class: 'st3d-vu-fill', 'data-st3d': 'vu-l' });
  const vuRFill = el(doc, 'span', { class: 'st3d-vu-fill', 'data-st3d': 'vu-r' });
  const vuLBar = el(doc, 'div', { class: 'st3d-vu-bar', 'aria-label': 'Áudio canal esquerdo' });
  const vuRBar = el(doc, 'div', { class: 'st3d-vu-bar', 'aria-label': 'Áudio canal direito' });
  vuLBar.appendChild(vuLFill);
  vuRBar.appendChild(vuRFill);
  const vuDb = el(doc, 'span', { class: 'st3d-vu-db', 'data-st3d': 'audio-db' }, '-18 dBFS');
  vuRow.append(el(doc, 'span', { class: 'st3d-vu-lbl' }, 'L/R'), vuLBar, vuRBar, vuDb);
  const streamLine = el(doc, 'div', { class: 'st3d-stream', 'data-st3d': 'stream-status' }, 'STREAM · NO AR · 1080p60 · 6,2 Mbps');
  telemetryGroup.append(vuRow, streamLine);
  controls.appendChild(telemetryGroup);

  const status = el(doc, 'div', { class: 'st3d-status', 'data-st3d': 'status' });
  controls.appendChild(status);
  main.appendChild(controls);
  root.appendChild(main);

  const grid = el(doc, 'div', { class: 'st3d-grid', 'data-st3d': 'multiview-grid' });
  grid.appendChild(el(doc, 'h3', {}, 'MULTIVIEW · 8 CÂMERAS INDEPENDENTES'));
  const tiles = el(doc, 'div', { class: 'st3d-tiles' });
  for (const camera of CAMERA_LIST) {
    const info = camera;
    const size = sizeOf(settings.tile);
    const tile = el(doc, 'button', {
      class: 'st3d-tile', 'data-st3d': 'cam-select', 'data-cam': info.id,
      'data-tally': 'off', type: 'button', title: info.description
    });
    tile.appendChild(canvas(doc, 'cam-canvas', size.width, size.height));
    tile.appendChild(el(doc, 'span', {}, `${info.label} · ${info.name}`));
    tile.addEventListener('click', () => {
      matchBridge.switcher.preview = info.id;
      render();
    });
    tiles.appendChild(tile);
    targets.push({
      id: info.id,
      canvas: tile.querySelector('canvas'),
      ctx: context2d(tile.querySelector('canvas')),
      tile,
      cameraId: info.id,
      size: settings.tile
    });
  }
  grid.appendChild(tiles);
  root.appendChild(grid);

  const notice = el(doc, 'div', { class: 'st3d-notice', 'data-st3d': 'notice' });
  notice.hidden = true;
  root.appendChild(notice);

  try {
    renderer = createRenderer(doc, externalEngine);
  } catch (error) {
    renderer = null;
  }
  const rendererName = renderer ? 'webgl' : '2d';
  root.setAttribute('data-renderer', rendererName);
  rendererChip.textContent = rendererName.toUpperCase();
  if (!renderer) {
    notice.hidden = false;
    notice.textContent = 'WebGL indisponível: usando o renderizador 2D existente (cameraFrame).';
  }

  let lastScene = null;
  let activeCameraId = 'cam-1';
  let replayView = null;
  let frameCount = 0;
  let fps = 0;
  let fpsWindowStart = 0;
  let running = false;
  let raf = 0;
  let lastFrameTime = null;

  function activeScene() {
    const selection = cameraSelection(matchBridge);
    if (!selection.live) {
      const player = matchBridge.replay.get(selection.outputSource);
      const view = replayPose(matchBridge, player.playhead, selection.onAirCamera, {
        playerId: selection.outputSource,
        width: sizeOf(settings.program).width,
        height: sizeOf(settings.program).height
      });
      replayView = view;
      if (state) applyVisualState(state, view);
      lastScene = view;
      activeCameraId = view.camera.cameraId;
      return { scene: view, view };
    }
    replayView = null;
    const live = snapshotToScene(matchBridge);
    if (state) applyVisualState(state, live);
    lastScene = live;
    activeCameraId = selection.onAirCamera;
    return { scene: live, view: null };
  }

  function drawTarget(target, pose, scene, data, sceneTick) {
    const width = Array.isArray(target.size) ? target.size[0] : target.size.width;
    const height = Array.isArray(target.size) ? target.size[1] : target.size.height;
    if (target.canvas.width !== width || target.canvas.height !== height) {
      target.canvas.width = width;
      target.canvas.height = height;
      target.ctx = context2d(target.canvas);
    }
    if (renderer) {
      renderer.draw(pose, scene, width, height);
      target.ctx.drawImage(renderer.surface, 0, 0, width, height);
    } else {
      const frame = cameraFrame(matchBridge, target.cameraId, { width, height });
      frame.render(target.ctx);
    }
    if (sceneTick != null) target.canvas.setAttribute('data-tick', String(sceneTick));
  }

  let tileHalf = 0;
  function render({ staggerTiles = false } = {}) {
    const selection = cameraSelection(matchBridge);
    const current = activeScene();
    const scene = current.scene;
    const isReplay = !selection.live;

    if (renderer) {
      const dynamic = buildDynamic(scene, externalEngine);
      renderer.uploadDynamic(dynamic);
      const programPose = isReplay
        ? replayPose(matchBridge, matchBridge.replay.get(selection.outputSource).playhead,
          selection.onAirCamera, {
            playerId: selection.outputSource,
            width: sizeOf(settings.program).width,
            height: sizeOf(settings.program).height
          }).camera
        : cameraPose(matchBridge, selection.onAirCamera, {
          tick: scene.tick,
          width: sizeOf(settings.program).width,
          height: sizeOf(settings.program).height
        });
      drawTarget(programTarget, programPose, scene, dynamic, scene.tick);
      const previewPose = isReplay ? programPose : cameraPose(matchBridge, selection.preview, {
        tick: scene.tick,
        width: sizeOf(settings.preview).width,
        height: sizeOf(settings.preview).height
      });
      drawTarget(previewTarget, previewPose, scene, dynamic, scene.tick);

      const liveScene = isReplay ? snapshotToScene(matchBridge) : scene;
      if (isReplay) renderer.uploadDynamic(buildDynamic(liveScene, externalEngine));
      const half = tileHalf;
      tileHalf = (tileHalf + 1) & 1;
      let tileIdx = 0;
      for (const target of targets) {
        if (target.id === 'program' || target.id === 'preview') continue;
        const idx = tileIdx++;
        if (staggerTiles && (idx & 1) !== half) continue;
        const pose = cameraPose(matchBridge, target.cameraId, {
          width: target.canvas.width,
          height: target.canvas.height
        });
        drawTarget(target, pose, liveScene, null, liveScene.tick);
      }
    } else {
      for (const target of targets) drawTarget(target, null, scene, null, scene.tick);
    }

    for (const target of targets) {
      if (target.id === 'program') {
        target.cameraId = isReplay ? selection.onAirCamera : selection.onAirCamera;
        target.name.textContent = isReplay
          ? `REPLAY ${selection.outputSource} · ${cameraLabel(selection.onAirCamera)}`
          : cameraLabel(matchBridge.switcher.program);
      } else if (target.id === 'preview') {
        target.cameraId = isReplay ? selection.onAirCamera : selection.preview;
        target.name.textContent = cameraLabel(target.cameraId);
      } else {
        target.tile.setAttribute('data-tally',
          target.cameraId === selection.onAirCamera ? 'program'
            : (target.cameraId === selection.preview ? 'preview' : 'off'));
        target.tile.setAttribute('data-selected', String(target.cameraId === selection.preview));
      }
    }

    score.textContent = scene.scoreboard.label;
    clock.textContent = scene.timecode;
    const player = isReplay ? matchBridge.replay.get(selection.outputSource) : null;
    mode.textContent = isReplay
      ? `REPLAY ${selection.outputSource} · ${Math.round(player.speed * 100)}% · ${selection.onAirCamera}`
      : `LIVE · ${selection.onAirCamera}`;
    const lowerThird = matchBridge.graphics.lowerThird;
    const gcVisible = Boolean(lowerThird?.visible);
    if (programTarget.scorebug) {
      programTarget.scorebug.textContent = `${scene.scoreboard.label} · ${scene.timecode.slice(0, 8)} · ${isReplay ? 'REPLAY' : 'LIVE'}`;
      programTarget.scorebug.setAttribute('data-replay', String(isReplay));
    }
    if (programTarget.gc) {
      programTarget.gc.hidden = !gcVisible;
      if (gcVisible) programTarget.gc.textContent = `${lowerThird.title} · ${lowerThird.subtitle || ''}`.trim();
    }
    const statusSelection = cameraSelection(matchBridge);
    // Telemetria determinística de áudio e streaming derivada da sessão real.
    const ballSpeed = Math.hypot(scene.ball.vx || 0, scene.ball.vy || 0, scene.ball.vz || 0);
    const goalBoost = scene.state === 'goal' ? 14 : (scene.events.length ? 6 : 0);
    const baseDb = -22 + Math.min(10, ballSpeed * 0.55) + goalBoost;
    const waveL = Math.sin(scene.tick * 0.37) * 2.5;
    const waveR = Math.cos(scene.tick * 0.41) * 2.5;
    const dbL = Math.max(-42, Math.min(-1, Math.round(baseDb + waveL)));
    const dbR = Math.max(-42, Math.min(-1, Math.round(baseDb + waveR)));
    const pct = (db) => Math.max(8, Math.min(100, Math.round(((db + 42) / 41) * 100)));
    vuLFill.style.width = `${pct(dbL)}%`;
    vuRFill.style.width = `${pct(dbR)}%`;
    vuLFill.setAttribute('data-peak', String(dbL >= -6));
    vuRFill.setAttribute('data-peak', String(dbR >= -6));
    vuDb.textContent = `${Math.max(dbL, dbR)} dBFS`;
    const streamBitrate = isReplay ? '5,4 Mbps' : (scene.state === 'goal' ? '6,8 Mbps' : '6,2 Mbps');
    const streamState = running ? (isReplay ? 'REPLAY NO AR' : 'NO AR') : 'PAUSADO';
    streamLine.textContent = `STREAM · ${streamState} · ${sizeOf(settings.program).width}x${sizeOf(settings.program).height} · ${streamBitrate}`;
    status.innerHTML = '';
    status.append(doc.createTextNode(
      `TICK ${scene.tick} · ${scene.source} · ${sceneSignature(scene)} · PREVIEW ${statusSelection.preview} · ` +
      `PROGRAM ${statusSelection.program} · FPS ${fps} · ${rendererName}`
    ));
    return scene;
  }

  function tick(dt = TICK_MS) {
    tickBridge(matchBridge, dt);
    return render();
  }

  function loop(now) {
    if (!running) return;
    const dt = lastFrameTime == null ? TICK_MS : Math.max(0, Math.min(100, now - lastFrameTime));
    lastFrameTime = now;
    tickBridge(matchBridge, dt);
    render({ staggerTiles: true });
    frameCount += 1;
    if (!fpsWindowStart) fpsWindowStart = now;
    if (now - fpsWindowStart >= 1000) {
      fps = Math.round((frameCount * 1000) / (now - fpsWindowStart));
      frameCount = 0;
      fpsWindowStart = now;
      fpsChip.textContent = `${fps} FPS`;
    }
    raf = win.requestAnimationFrame(loop);
  }

  function pause() {
    running = false;
    if (raf && win.cancelAnimationFrame) win.cancelAnimationFrame(raf);
    raf = 0;
    lastFrameTime = null;
  }

  function resume() {
    if (running || !win.requestAnimationFrame) return;
    running = true;
    fpsWindowStart = 0;
    frameCount = 0;
    raf = win.requestAnimationFrame(loop);
  }

  function cut() {
    matchBridge.switcher.select(matchBridge.switcher.preview);
    matchBridge.switcher.cut();
    render();
  }

  function toggleGc() {
    if (matchBridge.graphics.lowerThird.visible) matchBridge.graphics.hideLowerThird();
    else matchBridge.graphics.setLowerThird('Estádio 3D', 'Demonstração local · Sports Engine');
    render();
  }

  function prepareReplayScene() {
    const speed = Number(speedSelect.value);
    const result = prepareReplay(matchBridge, {
      goal: true,
      cameraId: replayCameraSelect.value,
      speed
    });
    render();
    return result;
  }

  function setProfile(patch) {
    settings = resolveProfile(win, { ...settings, ...(patch || {}) });
    for (const target of targets) {
      const next = settings[target.id === 'program' ? 'program' : target.id === 'preview' ? 'preview' : 'tile'];
      target.size = next;
      const size = sizeOf(next);
      target.canvas.width = size.width;
      target.canvas.height = size.height;
      target.ctx = context2d(target.canvas);
    }
    render();
    return profileInfo();
  }

  function profileInfo() {
    return {
      mode: settings.mode,
      program: sizeOf(settings.program),
      preview: sizeOf(settings.preview),
      tile: sizeOf(settings.tile)
    };
  }

  function attachEngine(next) {
    if (!next || typeof next.buildStatic !== 'function' || typeof next.buildDynamic !== 'function') {
      throw new TypeError('engine deve implementar buildStatic e buildDynamic');
    }
    externalEngine = next;
    if (renderer) renderer.rebuildStatic(next);
    render();
    return SCENE3D_CONTRACT;
  }

  function statusInfo() {
    return {
      contract: STADIUM3D_CONTRACT,
      bridgeContract: matchBridge.contract,
      adapterContract: SPORTS_3D_ADAPTER_CONTRACT,
      renderer: rendererName,
      engines: externalEngine ? 'external' : 'builtin',
      cameras: CAMERA_IDS.slice(),
      profile: profileInfo(),
      fps,
      tick: matchBridge.match.tick,
      score: { ...matchBridge.match.score },
      selection: cameraSelection(matchBridge),
      scene: lastScene ? sceneSignature(lastScene) : null,
      drawCalls: renderer ? renderer.counts : null,
      webgl: Boolean(renderer),
      bridge: bridgeStatus(matchBridge)
    };
  }

  function onKeyDown(ev) {
    if (!root.contains(doc.activeElement) && doc.activeElement !== doc.body) return;
    if (ev.target && /^(INPUT|SELECT|TEXTAREA)$/.test(ev.target.tagName)) return;
    if (ev.key >= '1' && ev.key <= '8') {
      matchBridge.switcher.preview = `cam-${ev.key}`;
      render();
    } else if (ev.code === 'Space') {
      ev.preventDefault?.();
      cut();
    } else if (ev.key === 'g' || ev.key === 'G') {
      toggleGc();
    } else if (ev.key === 'r' || ev.key === 'R') {
      putReplayOnAir(matchBridge);
      render();
    } else if (ev.key === 'l' || ev.key === 'L') {
      returnLive(matchBridge);
      render();
    }
  }
  win?.addEventListener?.('keydown', onKeyDown);

  function destroy() {
    pause();
    win?.removeEventListener?.('keydown', onKeyDown);
    if (renderer) renderer.dispose();
    if (root.parentNode) root.parentNode.removeChild(root);
  }

  const handle = {
    contract: STADIUM3D_CONTRACT,
    adapterContract: SPORTS_3D_ADAPTER_CONTRACT,
    bridgeContract: matchBridge.contract,
    renderer: rendererName,
    bridge: matchBridge,
    state,
    doc,
    win,
    host,
    root,
    targets,
    render,
    tick,
    pause,
    resume,
    destroy,
    cut,
    toggleGc,
    prepareReplayScene,
    setProfile,
    profileInfo,
    status: statusInfo,
    attachEngine,
    getScene: () => lastScene,
    getReplayView: () => replayView,
    getActiveCamera: () => activeCameraId,
    selectCamera(cameraId) {
      if (!CAMERA_IDS.includes(cameraId)) throw new RangeError(`câmera desconhecida: ${cameraId}`);
      matchBridge.switcher.preview = cameraId;
      render();
      return cameraId;
    },
    setSpeed(speed) {
      if (!SPEEDS.includes(Number(speed))) throw new RangeError('velocidade inválida');
      speedSelect.value = String(Number(speed));
      matchBridge.replay.setSpeed('A', Number(speed));
      render();
      return Number(speed);
    },
    setReplayCamera(cameraId) {
      if (!CAMERA_IDS.includes(cameraId)) throw new RangeError(`câmera desconhecida: ${cameraId}`);
      replayCameraSelect.value = cameraId;
      matchBridge.replay.setCamera('A', cameraId);
      render();
      return cameraId;
    }
  };

  render();
  if (autoStart) resume();
  return handle;
}
