// Renderizador 2.5D: projeta o estado 3D do mundo em cada câmera virtual.
// As quatro imagens vêm do MESMO snapshot, mas de posições/alvos diferentes.

import { FIELD, PLAYER_STRIDE } from '../core/constants.js';
import { cameraState, project, projectedSize } from './cameras.js';
import { PLAYER_OFFSET, readBall, readMeta } from '../world/match.js';

const HALF_L = FIELD.length / 2;
const HALF_W = FIELD.width / 2;
const TEAM_COLORS = { blue: '#3aa9ff', orange: '#ff8b3d' };

function lineSegments() {
  const segs = [];
  const push = (a, b) => segs.push([a, b]);
  const rect = (x1, y1, x2, y2) => {
    push([x1, y1, 0], [x2, y1, 0]);
    push([x2, y1, 0], [x2, y2, 0]);
    push([x2, y2, 0], [x1, y2, 0]);
    push([x1, y2, 0], [x1, y1, 0]);
  };
  rect(-HALF_L, -HALF_W, HALF_L, HALF_W);
  push([0, -HALF_W, 0], [0, HALF_W, 0]);
  for (let i = 0; i < 48; i += 1) {
    const a = (i / 48) * Math.PI * 2;
    const b = ((i + 1) / 48) * Math.PI * 2;
    push([Math.cos(a) * FIELD.centerRadius, Math.sin(a) * FIELD.centerRadius, 0],
      [Math.cos(b) * FIELD.centerRadius, Math.sin(b) * FIELD.centerRadius, 0]);
  }
  for (const dir of [1, -1]) {
    const outer = HALF_L;
    const inner = HALF_L - FIELD.penaltyDepth;
    rect(dir > 0 ? inner : -outer, -FIELD.penaltyWidth / 2,
      dir > 0 ? outer : -inner, FIELD.penaltyWidth / 2);
    const goalInner = HALF_L - FIELD.goalAreaDepth;
    rect(dir > 0 ? goalInner : -outer, -FIELD.goalAreaWidth / 2,
      dir > 0 ? outer : -goalInner, FIELD.goalAreaWidth / 2);
    const spot = dir * (HALF_L - 11);
    push([spot - 0.25, 0, 0], [spot + 0.25, 0, 0]);
    const gx = dir * HALF_L;
    for (const side of [-1, 1]) {
      push([gx, side * FIELD.goalWidth / 2, 0], [gx, side * FIELD.goalWidth / 2, FIELD.goalHeight]);
    }
    push([gx, -FIELD.goalWidth / 2, FIELD.goalHeight], [gx, FIELD.goalWidth / 2, FIELD.goalHeight]);
  }
  return segs;
}

const LINES = lineSegments();

function strokePolyline(ctx, state, points, color, width) {
  let drawing = false;
  ctx.beginPath();
  for (const point of points) {
    const p = project(state, { x: point[0], y: point[1], z: point[2] || 0 });
    if (!p.visible || p.depth <= 0.25) { drawing = false; continue; }
    if (!drawing) { ctx.moveTo(p.x, p.y); drawing = true; }
    else ctx.lineTo(p.x, p.y);
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

function drawField(ctx, state) {
  const corners = [
    [-HALF_L, -HALF_W, 0], [HALF_L, -HALF_W, 0],
    [HALF_L, HALF_W, 0], [-HALF_L, HALF_W, 0]
  ].map((c) => project(state, { x: c[0], y: c[1], z: c[2] }));
  if (corners.every((p) => p.visible)) {
    ctx.beginPath();
    ctx.moveTo(corners[0].x, corners[0].y);
    for (let i = 1; i < corners.length; i += 1) ctx.lineTo(corners[i].x, corners[i].y);
    ctx.closePath();
    const gradient = ctx.createLinearGradient(0, 0, 0, state.height);
    gradient.addColorStop(0, '#16432f');
    gradient.addColorStop(1, '#0d2b1f');
    ctx.fillStyle = gradient;
    ctx.fill();
  }
  ctx.save();
  ctx.lineWidth = 1;
  for (let i = 0; i < LINES.length; i += 1) {
    strokePolyline(ctx, state, LINES[i], 'rgba(226,255,236,0.55)', 1);
  }
  ctx.restore();
}

function drawPlayers(ctx, state, snapshot, teamFilter) {
  for (let i = 0; i < 22; i += 1) {
    const o = PLAYER_OFFSET + i * PLAYER_STRIDE;
    const x = snapshot[o];
    const y = snapshot[o + 1];
    const feet = project(state, { x, y, z: 0.04 });
    const head = project(state, { x, y, z: 1.8 });
    if (!feet.visible || !head.visible) continue;
    const team = i < 11 ? 'blue' : 'orange';
    const keeper = i === 0 || i === 11;
    const colour = keeper ? (team === 'blue' ? '#d8e34a' : '#7ce3c3') : TEAM_COLORS[team];
    const height = Math.max(3, Math.abs(feet.y - head.y));
    const width = Math.max(2, height * 0.52);
    ctx.globalAlpha = 0.32;
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.ellipse(feet.x, feet.y, width * 0.7, Math.max(1.5, width * 0.24), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = teamFilter && teamFilter !== team ? '#68716f' : colour;
    ctx.beginPath();
    ctx.ellipse(feet.x, (feet.y + head.y) / 2, width / 2, height / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.55)';
    ctx.lineWidth = 1;
    ctx.stroke();
    if (height > 16) {
      ctx.fillStyle = '#08110e';
      ctx.font = `700 ${Math.max(7, Math.min(13, height * 0.36))}px "Barlow Condensed", Barlow, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String((i % 11) + 1), feet.x, (feet.y + head.y) / 2);
    }
  }
}

function drawBall(ctx, state, snapshot) {
  const ball = readBall(snapshot);
  const point = project(state, { x: ball.x, y: ball.y, z: ball.z + 0.11 });
  const ground = project(state, { x: ball.x, y: ball.y, z: 0.02 });
  if (!point.visible) return;
  const radius = Math.max(2, projectedSize(state, { x: ball.x, y: ball.y, z: ball.z }, 0.22) / 2);
  if (ground.visible) {
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(ground.x, ground.y, radius * 0.9, Math.max(1, radius * 0.35), 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#101715';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(point.x, point.y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

export function formatTimecode(clockMs) {
  const totalFrames = Math.floor(clockMs / (1000 / 30));
  const frames = totalFrames % 30;
  const totalSeconds = Math.floor(totalFrames / 30);
  const seconds = totalSeconds % 60;
  const minutes = Math.floor(totalSeconds / 60) % 60;
  const hours = Math.floor(totalSeconds / 3600);
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}:${pad(frames)}`;
}

export function renderCamera(ctx, camera, snapshot, options = {}) {
  const { width, height } = ctx.canvas;
  const state = cameraState(camera, snapshot, width, height);
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = '#0a1712';
  ctx.fillRect(0, 0, width, height);
  drawField(ctx, state);
  drawPlayers(ctx, state, snapshot, options.teamFilter);
  drawBall(ctx, state, snapshot);

  const meta = snapshot ? readMeta(snapshot) : null;
  const barHeight = Math.max(20, Math.round(height * 0.11));
  ctx.fillStyle = '#171a1fe6';
  ctx.fillRect(0, 0, width, barHeight);
  ctx.font = `700 ${Math.max(10, Math.round(height * 0.055))}px "Barlow Condensed", Barlow, sans-serif`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = options.selected ? '#ffb21e' : '#e9ecf1';
  ctx.fillText(`${camera.label} · ${camera.name}`, 8, barHeight / 2);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#8d96a3';
  ctx.fillText(formatTimecode(meta?.clockMs || 0), width - 8, barHeight / 2);
  if (options.recording) {
    ctx.fillStyle = '#ec3b32';
    ctx.beginPath();
    ctx.arc(width - 8 - ctx.measureText(formatTimecode(meta?.clockMs || 0)).width - 10, barHeight / 2, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  if (options.mode && options.mode !== 'LIVE') {
    ctx.fillStyle = '#ffb21e';
    ctx.font = `700 ${Math.max(9, Math.round(height * 0.05))}px "Barlow Condensed", Barlow, sans-serif`;
    ctx.textAlign = 'left';
    ctx.fillText(options.mode, 8, height - 12);
  }
}
