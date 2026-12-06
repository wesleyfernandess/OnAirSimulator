// [composição local reversível] origem: PR #33 / eddy/simulacao-replay @ debdcff
// arquivo de origem: simulador-replay/src/cameras/renderer.js
// Autoria: Wesley Fernandes e colaboradores do OnAirSimulator.
// Licença: todos os direitos reservados (LICENSE do repositório). Uso restrito a homologação local.
// Árvore relativa preservada: imports relativos inalterados; lógica inalterada.
// Renderizador 2.5D de broadcast: o mesmo estado do mundo projetado por
// quatro câmeras reais, com estádio, gramado iluminado, sombras, volume e
// acabamento de monitor de produção. Sem bibliotecas externas e sem assets.

import { FIELD, PLAYER_STRIDE } from '../core/constants.js';
import { createRng } from '../core/rng.js';
import { cameraState, project, projectedSize } from './cameras.js';
import { PLAYER_OFFSET, readBall, readMeta } from '../world/match.js';

const HALF_L = FIELD.length / 2;
const HALF_W = FIELD.width / 2;
const TEAM_COLORS = { blue: '#3aa9ff', orange: '#ff8b3d' };
const GK_COLORS = { blue: '#d8e34a', orange: '#7ce3c3' };

// Multidão determinística (gerada uma vez, nunca com Math.random em execução).
const CROWD = (() => {
  const rng = createRng('onair-stadium-crowd-v1');
  const points = [];
  for (let tier = 0; tier < 2; tier += 1) {
    for (let i = 0; i < 110; i += 1) {
      const along = (i / 110) * (FIELD.length + 26) - (HALF_L + 13) + (rng() - 0.5) * 1.5;
      points.push({
        x: along,
        y: tier % 2 === 0 ? HALF_W + 7 + tier * 3.2 : -HALF_W - 7 - tier * 3.2,
        z: 1.4 + tier * 2.4 + rng() * 1.2,
        c: rng() > 0.72 ? '#ffb21e' : rng() > 0.5 ? '#9fb3b8' : '#e9ecf1'
      });
    }
  }
  return points;
})();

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
  for (let i = 0; i < 64; i += 1) {
    const a = (i / 64) * Math.PI * 2;
    const b = ((i + 1) / 64) * Math.PI * 2;
    push([Math.cos(a) * FIELD.centerRadius, Math.sin(a) * FIELD.centerRadius, 0],
      [Math.cos(b) * FIELD.centerRadius, Math.sin(b) * FIELD.centerRadius, 0]);
  }
  for (const dir of [1, -1]) {
    const inner = HALF_L - FIELD.penaltyDepth;
    const goalInner = HALF_L - FIELD.goalAreaDepth;
    rect(dir > 0 ? inner : -HALF_L, -FIELD.penaltyWidth / 2, dir > 0 ? HALF_L : -inner, FIELD.penaltyWidth / 2);
    rect(dir > 0 ? goalInner : -HALF_L, -FIELD.goalAreaWidth / 2, dir > 0 ? HALF_L : -goalInner, FIELD.goalAreaWidth / 2);
    push([dir * (HALF_L - 11) - 0.25, 0, 0], [dir * (HALF_L - 11) + 0.25, 0, 0]);
    const gx = dir * HALF_L;
    for (const side of [-1, 1]) push([gx, side * FIELD.goalWidth / 2, 0], [gx, side * FIELD.goalWidth / 2, FIELD.goalHeight]);
    push([gx, -FIELD.goalWidth / 2, FIELD.goalHeight], [gx, FIELD.goalWidth / 2, FIELD.goalHeight]);
  }
  return segs;
}

const LINES = lineSegments();

function fillQuad(ctx, state, points, fill) {
  const projected = points.map((p) => project(state, { x: p[0], y: p[1], z: p[2] || 0 }));
  if (projected.some((p) => p.depth <= 0.25)) return;
  ctx.beginPath();
  ctx.moveTo(projected[0].x, projected[0].y);
  for (let i = 1; i < projected.length; i += 1) ctx.lineTo(projected[i].x, projected[i].y);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function drawStadium(ctx, state) {
  const sky = ctx.createLinearGradient(0, 0, 0, state.height);
  sky.addColorStop(0, '#0a1116');
  sky.addColorStop(0.55, '#101d22');
  sky.addColorStop(1, '#0b1316');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, state.width, state.height);

  // Arquibancadas: faixas escalonadas nos quatro lados do campo.
  for (const side of [-1, 1]) {
    for (let tier = 0; tier < 2; tier += 1) {
      const y0 = side * (HALF_W + 4 + tier * 2.8);
      const y1 = side * (HALF_W + 6.6 + tier * 2.8);
      fillQuad(ctx, state, [
        [-HALF_L - 14, y0, 1 + tier * 2.4], [HALF_L + 14, y0, 1 + tier * 2.4],
        [HALF_L + 14, y1, 0.4 + tier * 2.4], [-HALF_L - 14, y1, 0.4 + tier * 2.4]
      ], tier % 2 ? '#131b20' : '#182228');
    }
  }
  for (const point of CROWD) {
    const p = project(state, point);
    if (!p.visible) continue;
    const size = Math.max(1, Math.min(3, projectedSize(state, point, 0.32)));
    ctx.fillStyle = point.c;
    ctx.globalAlpha = 0.7;
    ctx.fillRect(p.x - size / 2, p.y - size / 2, size, size);
  }
  ctx.globalAlpha = 1;

  // Mural publicitário com a identidade do jogo.
  for (const side of [-1, 1]) {
    const y = side * (HALF_W + 1.6);
    for (let i = 0; i < 10; i += 1) {
      const x0 = -HALF_L + (i * FIELD.length) / 10;
      const x1 = -HALF_L + ((i + 1) * FIELD.length) / 10;
      const amber = i % 3 === 0;
      fillQuad(ctx, state, [
        [x0, y, 0.3], [x1, y, 0.3], [x1, y, 1.35], [x0, y, 1.35]
      ], amber ? '#2a2213' : '#151b20');
      const center = project(state, { x: (x0 + x1) / 2, y, z: 0.85 });
      if (center.visible && center.scale > 1.2) {
        ctx.fillStyle = amber ? '#ffb21e' : '#8d96a3';
        ctx.font = `700 ${Math.max(5, Math.min(14, 0.55 * center.scale))}px "Barlow Condensed", Barlow, sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText(amber ? 'ONAIR' : 'SPORTS', center.x, center.y + 3);
        ctx.textAlign = 'left';
      }
    }
  }

  // Torres de iluminação com brilho suave.
  for (const x of [-HALF_L - 16, HALF_L + 16]) {
    for (const y of [-HALF_W - 14, HALF_W + 14]) {
      const base = project(state, { x, y, z: 0 });
      const top = project(state, { x, y, z: 19 });
      if (!base.visible || !top.visible) continue;
      ctx.strokeStyle = '#3b464e';
      ctx.lineWidth = Math.max(1, top.scale * 0.12);
      ctx.beginPath(); ctx.moveTo(base.x, base.y); ctx.lineTo(top.x, top.y); ctx.stroke();
      const glow = ctx.createRadialGradient(top.x, top.y, 0, top.x, top.y, Math.max(8, top.scale * 3));
      glow.addColorStop(0, 'rgba(255,236,190,0.55)');
      glow.addColorStop(1, 'rgba(255,236,190,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(top.x, top.y, Math.max(8, top.scale * 3), 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff4d6';
      ctx.fillRect(top.x - 4, top.y - 2, 8, 4);
    }
  }
}

function drawPitch(ctx, state) {
  const corners = [
    [-HALF_L, -HALF_W, 0], [HALF_L, -HALF_W, 0], [HALF_L, HALF_W, 0], [-HALF_L, HALF_W, 0]
  ].map((c) => project(state, { x: c[0], y: c[1], z: c[2] }));
  if (!corners.every((p) => p.depth > 0.25)) return;

  ctx.beginPath();
  ctx.moveTo(corners[0].x, corners[0].y);
  for (let i = 1; i < corners.length; i += 1) ctx.lineTo(corners[i].x, corners[i].y);
  ctx.closePath();
  const grass = ctx.createLinearGradient(0, corners[0].y, 0, corners[2].y);
  grass.addColorStop(0, '#1b4e37');
  grass.addColorStop(0.5, '#17422f');
  grass.addColorStop(1, '#123626');
  ctx.fillStyle = grass;
  ctx.fill();

  for (let i = 0; i < 12; i += 1) {
    if (i % 2) continue;
    const x0 = -HALF_L + (i * FIELD.length) / 12;
    const x1 = -HALF_L + ((i + 1) * FIELD.length) / 12;
    fillQuad(ctx, state, [[x0, -HALF_W, 0], [x1, -HALF_W, 0], [x1, HALF_W, 0], [x0, HALF_W, 0]], 'rgba(255,255,255,0.028)');
  }
  const centre = project(state, { x: 0, y: 0, z: 0 });
  if (centre.visible) {
    const light = ctx.createRadialGradient(centre.x, centre.y, 0, centre.x, centre.y, Math.max(80, state.width * 0.6));
    light.addColorStop(0, 'rgba(255,255,255,0.06)');
    light.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, state.width, state.height);
  }

  ctx.lineJoin = 'round';
  for (const width of [2.2, 1]) {
    ctx.lineWidth = width;
    ctx.strokeStyle = width > 1.5 ? 'rgba(0,0,0,0.45)' : 'rgba(233,236,241,0.82)';
    let drawing = false;
    ctx.beginPath();
    for (const seg of LINES) {
      let drawn = false;
      for (const point of seg) {
        const p = project(state, { x: point[0], y: point[1], z: point[2] || 0 });
        if (p.depth <= 0.25) { drawing = false; break; }
        if (!drawing) { ctx.moveTo(p.x, p.y); drawing = true; }
        else ctx.lineTo(p.x, p.y);
        drawn = true;
      }
      if (!drawn) drawing = false;
    }
    ctx.stroke();
    drawing = false;
  }
}

function drawGoalNets(ctx, state) {
  for (const dir of [1, -1]) {
    const gx = dir * HALF_L;
    const back = gx + dir * 2.2;
    for (let i = 0; i <= 8; i += 1) {
      const y = -FIELD.goalWidth / 2 + (i * FIELD.goalWidth) / 8;
      const a = project(state, { x: gx, y, z: 0 });
      const b = project(state, { x: back, y, z: 0 });
      const c = project(state, { x: back, y, z: FIELD.goalHeight });
      if (a.depth <= 0.25 || b.depth <= 0.25 || c.depth <= 0.25) continue;
      ctx.strokeStyle = 'rgba(230,238,234,0.28)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.stroke();
    }
    for (let i = 0; i <= 4; i += 1) {
      const z = (i * FIELD.goalHeight) / 4;
      const a = project(state, { x: back, y: -FIELD.goalWidth / 2, z });
      const b = project(state, { x: back, y: FIELD.goalWidth / 2, z });
      if (a.depth <= 0.25 || b.depth <= 0.25) continue;
      ctx.strokeStyle = 'rgba(230,238,234,0.24)';
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
  }
}

function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, ((n >> 16) & 255) + amount));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amount));
  const b = Math.max(0, Math.min(255, (n & 255) + amount));
  return `rgb(${r},${g},${b})`;
}

function drawPlayers(ctx, state, snapshot) {
  const order = [];
  for (let i = 0; i < 22; i += 1) {
    const o = PLAYER_OFFSET + i * PLAYER_STRIDE;
    const foot = project(state, { x: snapshot[o], y: snapshot[o + 1], z: 0.04 });
    if (foot.visible) order.push({ i, depth: foot.depth });
  }
  order.sort((a, b) => b.depth - a.depth);

  for (const entry of order) {
    const i = entry.i;
    const o = PLAYER_OFFSET + i * PLAYER_STRIDE;
    const x = snapshot[o];
    const y = snapshot[o + 1];
    const vx = snapshot[o + 3];
    const vy = snapshot[o + 4];
    const feet = project(state, { x, y, z: 0.04 });
    const head = project(state, { x, y, z: 1.8 });
    const torso = project(state, { x, y, z: 1.1 });
    if (!feet.visible || !head.visible) continue;
    const team = i < 11 ? 'blue' : 'orange';
    const keeper = i === 0 || i === 11;
    const colour = keeper ? GK_COLORS[team] : TEAM_COLORS[team];
    const h = Math.max(4, Math.abs(feet.y - head.y));
    const w = Math.max(3, h * 0.44);

    // Sombra projetada no gramado.
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.beginPath();
    ctx.ellipse(feet.x, feet.y, w * 0.72, Math.max(1.5, w * 0.2), 0, 0, Math.PI * 2);
    ctx.fill();

    // Rastro de movimento sutil.
    if (Math.hypot(vx, vy) > 1.5) {
      const trail = project(state, { x: x - vx * 0.22, y: y - vy * 0.22, z: 0.9 });
      if (trail.visible) {
        ctx.strokeStyle = `${colour}55`;
        ctx.lineWidth = Math.max(1, w * 0.45);
        ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(trail.x, trail.y); ctx.lineTo(torso.x, torso.y); ctx.stroke();
        ctx.lineCap = 'butt';
      }
    }

    // Pernas animadas: alternância determinística pelo tick do mundo.
    const tick = readMeta(snapshot).tick;
    const phase = (Math.floor(tick / 3) + i) % 2 === 0 ? 1 : -1;
    ctx.strokeStyle = '#101215';
    ctx.lineWidth = Math.max(1, w * 0.14);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(torso.x - w * 0.16, torso.y + h * 0.28);
    ctx.lineTo(torso.x - w * 0.2 + phase * w * 0.16, feet.y);
    ctx.moveTo(torso.x + w * 0.16, torso.y + h * 0.28);
    ctx.lineTo(torso.x + w * 0.2 - phase * w * 0.16, feet.y);
    ctx.stroke();
    ctx.lineCap = 'butt';

    // Short e braços.
    ctx.fillStyle = shade(colour, -70);
    ctx.beginPath();
    ctx.ellipse(torso.x, torso.y + h * 0.2, w * 0.42, h * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = shade(colour, -34);
    ctx.lineWidth = Math.max(1, w * 0.12);
    ctx.beginPath();
    ctx.moveTo(torso.x - w * 0.4, torso.y);
    ctx.lineTo(torso.x - w * 0.54 - phase * w * 0.1, torso.y + h * 0.12);
    ctx.moveTo(torso.x + w * 0.4, torso.y);
    ctx.lineTo(torso.x + w * 0.54 + phase * w * 0.1, torso.y + h * 0.12);
    ctx.stroke();

    // Camisa com volume e contorno.
    ctx.fillStyle = shade(colour, -8);
    ctx.beginPath();
    ctx.ellipse(torso.x, torso.y, w / 2, h / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    if (w > 6) {
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.beginPath();
      ctx.ellipse(torso.x - w * 0.16, torso.y - h * 0.18, w * 0.22, h * 0.24, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(5,10,8,0.6)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Cabeça com cabelo e número na camisa.
    const headR = Math.max(1.5, w * 0.24);
    ctx.fillStyle = '#d9b08c';
    ctx.beginPath(); ctx.arc(head.x, head.y, headR, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = keeper ? '#3a2a1b' : '#1d1a17';
    ctx.beginPath();
    ctx.arc(head.x, head.y - headR * 0.18, headR * 0.94, Math.PI, Math.PI * 2);
    ctx.fill();
    if (h > 16) {
      ctx.fillStyle = '#0c1210';
      ctx.font = `700 ${Math.max(7, Math.min(13, h * 0.34))}px "Barlow Condensed", Barlow, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String((i % 11) + 1), torso.x, torso.y);
      ctx.textAlign = 'left';
    }
  }
}

function drawBall(ctx, state, snapshot) {
  const ball = readBall(snapshot);
  const point = project(state, { x: ball.x, y: ball.y, z: ball.z + 0.11 });
  if (!point.visible) return;
  const ground = project(state, { x: ball.x, y: ball.y, z: 0.02 });
  const radius = Math.max(2, projectedSize(state, { x: ball.x, y: ball.y, z: ball.z }, 0.22) / 2);

  for (let step = 3; step >= 1; step -= 1) {
    const ghost = project(state, {
      x: ball.x - ball.vx * 0.035 * step,
      y: ball.y - ball.vy * 0.035 * step,
      z: ball.z + 0.11
    });
    if (!ghost.visible) continue;
    ctx.fillStyle = `rgba(255,255,255,${0.05 * (4 - step)})`;
    ctx.beginPath(); ctx.arc(ghost.x, ghost.y, radius * (1 - step * 0.12), 0, Math.PI * 2); ctx.fill();
  }
  if (ground.visible) {
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath();
    ctx.ellipse(ground.x, ground.y, radius * 0.95, Math.max(1, radius * 0.3), 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const sphere = ctx.createRadialGradient(point.x - radius * 0.35, point.y - radius * 0.4, radius * 0.1, point.x, point.y, radius);
  sphere.addColorStop(0, '#ffffff');
  sphere.addColorStop(1, '#c3cad4');
  ctx.fillStyle = sphere;
  ctx.beginPath(); ctx.arc(point.x, point.y, radius, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#101215';
  ctx.lineWidth = 1;
  ctx.stroke();
  if (radius > 5) {
    ctx.strokeStyle = 'rgba(16,18,21,0.5)';
    ctx.beginPath();
    ctx.moveTo(point.x - radius * 0.55, point.y);
    ctx.lineTo(point.x + radius * 0.3, point.y - radius * 0.5);
    ctx.lineTo(point.x + radius * 0.5, point.y + radius * 0.35);
    ctx.stroke();
  }
}

function drawViewfinder(ctx, state) {
  const m = 8;
  const len = 14;
  ctx.strokeStyle = 'rgba(233,236,241,0.35)';
  ctx.lineWidth = 1;
  for (const [x, sx] of [[m, 1], [state.width - m, -1]]) {
    for (const [y, sy] of [[m, 1], [state.height - m, -1]]) {
      ctx.beginPath();
      ctx.moveTo(x + sx * len, y); ctx.lineTo(x, y); ctx.lineTo(x, y + sy * len);
      ctx.stroke();
    }
  }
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
  drawStadium(ctx, state);
  drawPitch(ctx, state);
  drawGoalNets(ctx, state);
  drawPlayers(ctx, state, snapshot);
  drawBall(ctx, state, snapshot);
  drawViewfinder(ctx, state);

  const vignette = ctx.createRadialGradient(width / 2, height / 2, height * 0.2, width / 2, height / 2, height * 0.85);
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, 'rgba(0,0,0,0.38)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, width, height);

  const meta = snapshot ? readMeta(snapshot) : null;
  const barHeight = Math.max(20, Math.round(height * 0.12));
  ctx.fillStyle = '#171a1ff0';
  ctx.fillRect(0, 0, width, barHeight);
  ctx.fillStyle = '#ffb21e';
  ctx.fillRect(0, barHeight - 2, width, 2);
  ctx.font = `700 ${Math.max(10, Math.round(height * 0.058))}px "Barlow Condensed", Barlow, sans-serif`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = options.selected ? '#ffb21e' : '#e9ecf1';
  ctx.fillText(`${camera.label} · ${camera.name}`, 8, barHeight / 2);
  ctx.textAlign = 'right';
  const tc = formatTimecode(meta?.clockMs || 0);
  ctx.fillStyle = '#8d96a3';
  ctx.fillText(tc, width - 8, barHeight / 2);
  if (options.recording) {
    ctx.fillStyle = '#ec3b32';
    ctx.beginPath();
    ctx.arc(width - 8 - ctx.measureText(tc).width - 10, barHeight / 2, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  if (options.score) {
    const bugW = Math.min(170, width * 0.42);
    const bugH = 24;
    const bx = width - bugW - 8;
    const by = barHeight + 6;
    ctx.fillStyle = '#171a1ff0';
    ctx.fillRect(bx, by, bugW, bugH);
    ctx.fillStyle = '#3aa9ff';
    ctx.fillRect(bx, by, 3, bugH);
    ctx.font = '700 11px "Barlow Condensed", Barlow, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#e9ecf1';
    ctx.fillText('AZUL', bx + 8, by + bugH / 2);
    ctx.fillStyle = '#ffb21e';
    ctx.fillText(String(options.score.blue), bx + 46, by + bugH / 2);
    ctx.fillStyle = '#e9ecf1';
    ctx.fillText('LARANJA', bx + bugW - 60, by + bugH / 2);
    ctx.fillStyle = '#ffb21e';
    ctx.fillText(String(options.score.orange), bx + bugW - 12, by + bugH / 2);
  }
  if (options.mode && options.mode !== 'LIVE') {
    ctx.fillStyle = '#ffb21e';
    ctx.font = `700 ${Math.max(9, Math.round(height * 0.05))}px "Barlow Condensed", Barlow, sans-serif`;
    ctx.textAlign = 'left';
    ctx.fillText(options.mode, 8, height - 12);
    const pulse = 0.55 + 0.45 * Math.sin((meta?.clockMs || 0) / 260);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#ffb21e';
    ctx.fillRect(width - 10, height - 24, 4, 16);
    ctx.globalAlpha = 1;
  }
}
