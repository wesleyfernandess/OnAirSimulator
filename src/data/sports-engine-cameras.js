// Virtual cameras over ONE canonical match state (pure 2D affine views).
// No 3D scene, no WebGL, no renderer dependency: each camera is a viewport transform.

import { FIELD, BALL_OFFSET } from './sports-engine-constants.js';

const HALF_L = FIELD.length / 2;
const HALF_W = FIELD.width / 2;

function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }

// frameWidth = metres visible across the canvas width at zoom 1.
// Text labels/descriptions live in sports-engine-texts.js via nameKey/descKey.
export const CAMERAS = Object.freeze([
  { id: 'cam-1', label: 'CAM 1', nameKey: 'camera.1.name', descKey: 'camera.1.desc', frameWidth: 118, zoom: 1, pos: { x: 0, y: 0 }, follow: false, trackX: 0.06 },
  { id: 'cam-2', label: 'CAM 2', nameKey: 'camera.2.name', descKey: 'camera.2.desc', frameWidth: 46, zoom: 1, pos: { x: 34, y: 0 }, follow: false, trackX: 0 },
  { id: 'cam-3', label: 'CAM 3', nameKey: 'camera.3.name', descKey: 'camera.3.desc', frameWidth: 46, zoom: 1, pos: { x: -34, y: 0 }, follow: false, trackX: 0 },
  { id: 'cam-4', label: 'CAM 4', nameKey: 'camera.4.name', descKey: 'camera.4.desc', frameWidth: 70, zoom: 1, pos: { x: 0, y: 0 }, follow: true, trackX: 0 },
  { id: 'cam-5', label: 'CAM 5', nameKey: 'camera.5.name', descKey: 'camera.5.desc', frameWidth: 132, zoom: 1, pos: { x: 0, y: 0 }, follow: false, trackX: 0 },
  { id: 'cam-6', label: 'CAM 6', nameKey: 'camera.6.name', descKey: 'camera.6.desc', frameWidth: 44, zoom: 1, pos: { x: 40, y: -12 }, follow: false, trackX: 0 },
  { id: 'cam-7', label: 'CAM 7', nameKey: 'camera.7.name', descKey: 'camera.7.desc', frameWidth: 44, zoom: 1, pos: { x: -40, y: 12 }, follow: false, trackX: 0 },
  { id: 'cam-8', label: 'CAM 8', nameKey: 'camera.8.name', descKey: 'camera.8.desc', frameWidth: 136, zoom: 1, pos: { x: 0, y: 0 }, follow: false, trackX: 0 }
]);

export const CAMERA_IDS = Object.freeze(CAMERAS.map((camera) => camera.id));

export function getCamera(id) {
  return CAMERAS.find((camera) => camera.id === id) || CAMERAS[0];
}

// Derived viewport for one tick. Deterministic: same camera + same snapshot + same size.
export function cameraState(camera, snapshot, width, height) {
  const ballX = snapshot ? snapshot[BALL_OFFSET] : 0;
  const ballY = snapshot ? snapshot[BALL_OFFSET + 1] : 0;
  let centerX = camera.pos.x;
  let centerY = camera.pos.y;
  if (camera.follow) {
    centerX = clamp(ballX, -HALF_L, HALF_L);
    centerY = clamp(ballY * 0.35, -HALF_W, HALF_W);
  } else if (camera.trackX) {
    centerX = clamp(ballX * camera.trackX, -4, 4);
  }
  const halfW = camera.frameWidth / (2 * (camera.zoom || 1));
  const halfH = halfW * (height / Math.max(1, width));
  return {
    id: camera.id, label: camera.label, nameKey: camera.nameKey, descKey: camera.descKey,
    pos: { x: centerX, y: centerY }, halfW, halfH,
    width, height, cx: width / 2, cy: height / 2
  };
}

// World point (x,y) to canvas pixels. Y grows downwards on the canvas.
export function project2D(state, point) {
  const x = state.cx + ((point.x - state.pos.x) / state.halfW) * (state.width / 2);
  const y = state.cy - ((point.y - state.pos.y) / state.halfH) * (state.height / 2);
  return {
    x, y,
    visible: x >= -40 && x <= state.width + 40 && y >= -40 && y <= state.height + 40
  };
}

export function scale2D(state, metres) {
  return Math.max(1, (metres / state.halfW) * (state.width / 2));
}

export function ballOffset() { return BALL_OFFSET; }
