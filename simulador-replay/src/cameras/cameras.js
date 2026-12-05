// Quatro câmeras virtuais sobre UMA partida. Cada uma possui posição, alvo,
// campo de visão e transformação própria — não são recortes de uma imagem única.

import { FIELD } from '../core/constants.js';
import { BALL_OFFSET, readBall } from '../world/match.js';

export const CAMERAS = Object.freeze([
  {
    id: 'cam-1', label: 'CAM 1', name: 'Principal', kind: 'ISO',
    description: 'Plano geral elevado, acompanha a jogada',
    fov: 34, zoom: 1, pos: { x: 0, y: -80, z: 48 }, target: { x: 0, y: 0, z: 0 }, follow: false
  },
  {
    id: 'cam-2', label: 'CAM 2', name: 'Gol direito', kind: 'ISO',
    description: 'Atrás do gol direito, enquadra finalizações',
    fov: 54, zoom: 1, pos: { x: 80, y: 2, z: 9.5 }, target: { x: 28, y: 0, z: 1 }, follow: false
  },
  {
    id: 'cam-3', label: 'CAM 3', name: 'Gol esquerdo', kind: 'ISO',
    description: 'Atrás do gol esquerdo, enquadra defesas',
    fov: 54, zoom: 1, pos: { x: -80, y: -2, z: 9.5 }, target: { x: -28, y: 0, z: 1 }, follow: false
  },
  {
    id: 'cam-4', label: 'CAM 4', name: 'Lateral móvel', kind: 'ISO',
    description: 'Beira do campo, acompanha a bola',
    fov: 58, zoom: 1, pos: { x: 0, y: -42, z: 14 }, target: { x: 0, y: 0, z: 1 }, follow: true
  }
]);

function sub(a, b) { return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z }; }
function dot(a, b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
function cross(a, b) {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x
  };
}
function normalize(v) {
  const len = Math.hypot(v.x, v.y, v.z) || 1;
  return { x: v.x / len, y: v.y / len, z: v.z / len };
}

export function getCamera(id) {
  return CAMERAS.find((camera) => camera.id === id) || CAMERAS[0];
}

// Estado derivado da câmera para um tick específico da partida.
export function cameraState(camera, snapshot, width, height) {
  const ball = snapshot ? readBall(snapshot) : { x: 0, y: 0, z: 0 };
  const pos = { ...camera.pos };
  const target = { ...camera.target };
  if (camera.follow) {
    pos.x = Math.max(-FIELD.length / 2, Math.min(FIELD.length / 2, ball.x));
    target.x = ball.x;
    target.y = ball.y;
    target.z = 0.8;
  } else if (camera.id === 'cam-1') {
    // Plano geral com leve acompanhamento da bola, sem perder o campo todo.
    target.x = Math.max(-18, Math.min(18, ball.x * 0.3));
    target.y = Math.max(-12, Math.min(12, ball.y * 0.25));
  }
  const forward = normalize(sub(target, pos));
  const right = normalize(cross(forward, { x: 0, y: 0, z: 1 }));
  const up = normalize(cross(right, forward));
  const fov = (camera.fov * Math.PI) / 180 / (camera.zoom || 1);
  const focal = (height / 2) / Math.tan(fov / 2);
  return {
    id: camera.id, label: camera.label, pos, target, forward, right, up,
    focal, width, height, cx: width / 2, cy: height / 2
  };
}

// Projeção pinhole de um ponto do mundo (x,y,z em metros) para pixels.
export function project(state, point) {
  const rel = sub(point, state.pos);
  const depth = dot(rel, state.forward);
  if (depth <= 0.25) return { x: 0, y: 0, depth, visible: false };
  const sx = state.cx + (dot(rel, state.right) / depth) * state.focal;
  const sy = state.cy - (dot(rel, state.up) / depth) * state.focal;
  return {
    x: sx, y: sy, depth,
    visible: sx >= -80 && sx <= state.width + 80 && sy >= -80 && sy <= state.height + 80,
    scale: state.focal / depth
  };
}

// Fator de escala para objetos de tamanho conhecido (ex.: jogador de 1.8 m).
export function projectedSize(state, point, metres) {
  return Math.max(1, metres * state.focal / Math.max(0.25, dot(sub(point, state.pos), state.forward)));
}

export function ballOffset() { return BALL_OFFSET; }
