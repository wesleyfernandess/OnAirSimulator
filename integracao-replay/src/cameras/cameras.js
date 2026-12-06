// [composição local reversível] origem: PR #33 / eddy/simulacao-replay @ debdcff
// arquivo de origem: simulador-replay/src/cameras/cameras.js
// Autoria: Wesley Fernandes e colaboradores do OnAirSimulator.
// Licença: todos os direitos reservados (LICENSE do repositório). Uso restrito a homologação local.
// Árvore relativa preservada: imports relativos inalterados; lógica inalterada.
// Quatro câmeras virtuais sobre UMA partida. Cada uma possui posição, alvo,
// campo de visão e transformação própria — não são recortes de uma imagem única.

import { FIELD } from '../core/constants.js';
import { BALL_OFFSET, readBall } from '../world/match.js';

export const CAMERAS = Object.freeze([
  {
    id: 'cam-1', label: 'CAM 1', name: 'Principal', kind: 'ISO',
    description: 'Plano geral elevado, acompanha a jogada',
    fov: 34, zoom: 1, pos: { x: 0, y: -80, z: 48 }, target: { x: 0, y: 0, z: 0 }, follow: false,
    rightAxis: { x: 1, y: 0, z: 0 }
  },
  {
    id: 'cam-2', label: 'CAM 2', name: 'Gol direito', kind: 'ISO',
    description: 'Atrás do gol direito, enquadra finalizações',
    fov: 54, zoom: 1, pos: { x: 80, y: 2, z: 9.5 }, target: { x: 28, y: 0, z: 1 }, follow: false,
    rightAxis: { x: 0, y: 1, z: 0 }
  },
  {
    id: 'cam-3', label: 'CAM 3', name: 'Gol esquerdo', kind: 'ISO',
    description: 'Atrás do gol esquerdo, enquadra defesas',
    fov: 54, zoom: 1, pos: { x: -80, y: -2, z: 9.5 }, target: { x: -28, y: 0, z: 1 }, follow: false,
    rightAxis: { x: 0, y: 1, z: 0 }
  },
  {
    id: 'cam-4', label: 'CAM 4', name: 'Lateral móvel', kind: 'ISO',
    description: 'Beira do campo, acompanha a bola',
    fov: 54, zoom: 1, pos: { x: 0, y: -52, z: 17 }, target: { x: 0, y: 0, z: 1 }, follow: true,
    rightAxis: { x: 1, y: 0, z: 0 }
  },
  {
    id: 'cam-5', label: 'CAM 5', name: 'Tática', kind: 'ISO',
    description: 'Plano tático elevado, leitura da formação',
    fov: 30, zoom: 1, pos: { x: 0, y: -22, z: 72 }, target: { x: 0, y: 0, z: 0 }, follow: false,
    rightAxis: { x: 1, y: 0, z: 0 }
  },
  {
    id: 'cam-6', label: 'CAM 6', name: 'Corner direito', kind: 'ISO',
    description: 'Cantoniera direita, diagonal sobre a área',
    fov: 48, zoom: 1, pos: { x: 56, y: -38, z: 9 }, target: { x: 42, y: -8, z: 1 }, follow: false,
    rightAxis: { x: 1, y: 0, z: 0 }
  },
  {
    id: 'cam-7', label: 'CAM 7', name: 'Corner esquerdo', kind: 'ISO',
    description: 'Cantoniera esquerda, diagonal sobre a área',
    fov: 48, zoom: 1, pos: { x: -56, y: 38, z: 9 }, target: { x: -42, y: 8, z: 1 }, follow: false,
    rightAxis: { x: 1, y: 0, z: 0 }
  },
  {
    id: 'cam-8', label: 'CAM 8', name: 'Aérea', kind: 'ISO',
    description: 'Vista aérea central para análise de posicionamento',
    fov: 42, zoom: 1, pos: { x: 0, y: 0.1, z: 96 }, target: { x: 0, y: 0, z: 0 }, follow: false,
    rightAxis: { x: 1, y: 0, z: 0 }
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
    // Plano geral de broadcast: campo simétrico, acompanhamento mínimo para
    // não inclinar a perspectiva nem perder as duas áreas.
    target.x = Math.max(-4, Math.min(4, ball.x * 0.06));
    target.y = 0;
  }
  const forward = normalize(sub(target, pos));
  // Eixo de referência por câmera evita "roll": o horizonte fica nivelado
  // mesmo quando a câmera acompanha a bola lateralmente.
  const axis = camera.rightAxis || { x: 1, y: 0, z: 0 };
  const projection = dot(axis, forward);
  const right = normalize({
    x: axis.x - forward.x * projection,
    y: axis.y - forward.y * projection,
    z: axis.z - forward.z * projection
  });
  const up = normalize(cross(right, forward));
  // Telecâmera: açusta o enquadramento quando a bola entra na zona de finalização.
  let fovDeg = camera.fov;
  if (camera.id === 'cam-2' && ball.x > 22) fovDeg = Math.max(38, camera.fov - (ball.x - 22) * 0.55);
  if (camera.id === 'cam-3' && ball.x < -22) fovDeg = Math.max(38, camera.fov - (-ball.x - 22) * 0.55);
  const fov = (fovDeg * Math.PI) / 180 / (camera.zoom || 1);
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
