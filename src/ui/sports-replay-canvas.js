// Optional Canvas 2D renderer: flat pitch, players and ball from one snapshot.
// No 3D scene, no WebGL, no external assets. All visible text is passed in options.

import { FIELD, PLAYER_STRIDE, TEAMS } from '../data/sports-engine-constants.js';
import { readBall, readMeta } from '../data/sports-engine-match.js';
import { PLAYER_OFFSET, PLAYER_STRIDE } from '../data/sports-engine-constants.js';
import { cameraState, project2D, scale2D } from '../data/sports-engine-cameras.js';

const HALF_L = FIELD.length / 2;
const HALF_W = FIELD.width / 2;
const COLORS = {
  bg: '#0d1412', pitch: '#18432f', stripe: 'rgba(255,255,255,0.03)',
  line: 'rgba(233,236,241,0.72)', shadow: 'rgba(0,0,0,0.45)',
  bar: '#171a1ff0', accent: '#ffb21e', ink: '#e9ecf1', mute: '#8d96a3',
  ball: '#ffffff', in: '#2fcf63', out: '#ec3b32'
};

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

function line(ctx, state, ax, ay, bx, by, color = COLORS.line, width = 1) {
  const a = project2D(state, { x: ax, y: ay });
  const b = project2D(state, { x: bx, y: by });
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
}

function box(ctx, state, x1, y1, x2, y2) {
  line(ctx, state, x1, y1, x2, y1);
  line(ctx, state, x2, y1, x2, y2);
  line(ctx, state, x2, y2, x1, y2);
  line(ctx, state, x1, y2, x1, y1);
}

function drawPitch(ctx, state) {
  const a = project2D(state, { x: -HALF_L, y: -HALF_W });
  const b = project2D(state, { x: HALF_L, y: HALF_W });
  ctx.fillStyle = COLORS.pitch;
  ctx.fillRect(a.x, a.y, b.x - a.x, b.y - a.y);
  for (let i = 0; i < 12; i += 2) {
    const x0 = -HALF_L + (i * FIELD.length) / 12;
    const x1 = -HALF_L + ((i + 1) * FIELD.length) / 12;
    const p0 = project2D(state, { x: x0, y: -HALF_W });
    const p1 = project2D(state, { x: x1, y: HALF_W });
    ctx.fillStyle = COLORS.stripe;
    ctx.fillRect(p0.x, p0.y, p1.x - p0.x, p1.y - p0.y);
  }
  box(ctx, state, -HALF_L, -HALF_W, HALF_L, HALF_W);
  line(ctx, state, 0, -HALF_W, 0, HALF_W);
  const c = project2D(state, { x: 0, y: 0 });
  const r = (FIELD.centerRadius / state.halfW) * (state.width / 2);
  ctx.strokeStyle = COLORS.line;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
  ctx.stroke();
  for (const dir of [1, -1]) {
    const inner = HALF_L - FIELD.penaltyDepth;
    const goalInner = HALF_L - FIELD.goalAreaDepth;
    box(ctx, state, dir > 0 ? inner : -HALF_L, -FIELD.penaltyWidth / 2, dir > 0 ? HALF_L : -inner, FIELD.penaltyWidth / 2);
    box(ctx, state, dir > 0 ? goalInner : -HALF_L, -FIELD.goalAreaWidth / 2, dir > 0 ? HALF_L : -goalInner, FIELD.goalAreaWidth / 2);
  }
  for (const dir of [1, -1]) {
    const gx = dir * HALF_L;
    line(ctx, state, gx, -FIELD.goalWidth / 2, gx + dir * 2.2, -FIELD.goalWidth / 2, COLORS.line, 2);
    line(ctx, state, gx, FIELD.goalWidth / 2, gx + dir * 2.2, FIELD.goalWidth / 2, COLORS.line, 2);
    line(ctx, state, gx + dir * 2.2, -FIELD.goalWidth / 2, gx + dir * 2.2, FIELD.goalWidth / 2, COLORS.line, 2);
  }
}

function drawActors(ctx, state, snapshot) {
  const radius = Math.max(2, scale2D(state, FIELD.playerRadius));
  for (let i = 0; i < 22; i += 1) {
    const o = PLAYER_OFFSET + i * PLAYER_STRIDE;
    const p = project2D(state, { x: snapshot[o], y: snapshot[o + 1] });
    if (!p.visible) continue;
    const team = i < 11 ? TEAMS[0] : TEAMS[1];
    const keeper = i === 0 || i === 11;
    ctx.fillStyle = COLORS.shadow;
    ctx.beginPath();
    ctx.arc(p.x + 1, p.y + 1, radius + 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = keeper ? (i === 0 ? '#d8e34a' : '#7ce3c3') : team.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0c1210';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  const ball = readBall(snapshot);
  const b = project2D(state, { x: ball.x, y: ball.y });
  if (b.visible) {
    const r = Math.max(2, scale2D(state, 0.22));
    ctx.fillStyle = COLORS.ball;
    ctx.beginPath();
    ctx.arc(b.x, b.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#101215';
    ctx.stroke();
  }
}

function drawOverlay(ctx, state, options) {
  const { width, height } = state;
  const barHeight = Math.max(20, Math.round(height * 0.13));
  ctx.fillStyle = COLORS.bar;
  ctx.fillRect(0, 0, width, barHeight);
  ctx.fillStyle = COLORS.accent;
  ctx.fillRect(0, barHeight - 2, width, 2);
  ctx.font = `700 ${Math.max(10, Math.round(height * 0.06))}px "Barlow Condensed", Barlow, sans-serif`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = options.selected ? COLORS.accent : COLORS.ink;
  ctx.fillText(options.label || '', 8, barHeight / 2);
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.mute;
  ctx.fillText(options.timecode || '', width - 8, barHeight / 2);

  if (options.score) {
    const w = Math.min(170, width * 0.42);
    const x = width - w - 8;
    const y = barHeight + 6;
    ctx.fillStyle = COLORS.bar;
    ctx.fillRect(x, y, w, 24);
    ctx.fillStyle = TEAMS[0].color;
    ctx.fillRect(x, y, 3, 24);
    ctx.font = '700 11px "Barlow Condensed", Barlow, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = COLORS.ink;
    ctx.fillText(options.names?.blue || '', x + 8, y + 12);
    ctx.fillStyle = COLORS.accent;
    ctx.fillText(String(options.score.scoreBlue ?? 0), x + 46, y + 12);
    ctx.fillStyle = COLORS.ink;
    ctx.fillText(options.names?.orange || '', x + w - 60, y + 12);
    ctx.fillStyle = COLORS.accent;
    ctx.fillText(String(options.score.scoreOrange ?? 0), x + w - 12, y + 12);
  }

  if (options.mode) {
    ctx.fillStyle = COLORS.accent;
    ctx.font = `700 ${Math.max(9, Math.round(height * 0.05))}px "Barlow Condensed", Barlow, sans-serif`;
    ctx.textAlign = 'left';
    ctx.fillText(options.mode, 8, height - 12);
  }
  if (options.recording) {
    ctx.fillStyle = COLORS.out;
    ctx.beginPath();
    ctx.arc(width - 14, height - 16, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawReplayView(ctx, camera, snapshot, options = {}) {
  if (!ctx || !snapshot) return null;
  const state = cameraState(camera, snapshot, ctx.canvas.width, ctx.canvas.height);
  ctx.clearRect(0, 0, state.width, state.height);
  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, state.width, state.height);
  drawPitch(ctx, state);
  drawActors(ctx, state, snapshot);
  drawOverlay(ctx, state, options);
  return state;
}
