// Wrapper de renderização 3D — SEM dependência de app.js, sem CDN, sem build.
// Renderer principal: WebGL2 puro (ver docs/auditoria/avaliacao-3d.md).
// Se WebGL2 não existir (ou `forceFallback`), desenha a mesma planta em canvas 2D.
import { VIEWS, PROFILES, sceneSummary, portWorldPosition } from '../data/scene-state.js';
import { PORTS } from '../data/ports.js';

const PALETTE = {
  camera: '#39c5ff', mixer: '#ff9e3d', internet: '#3ddc84', mic: '#b98cff',
  monitor: '#7fd1ff', screen: '#7fd1ff', encoder: '#ff6f91', converter: '#9aa7b8',
  capture: '#9aa7b8', distributor: '#9aa7b8', fixed: '#65748a', default: '#8ea2bd',
};
const PROFILE_CFG = Object.freeze({
  economico: { dpr: 1, label: 'Econômico', glow: false },
  equilibrado: { dpr: 1.5, label: 'Equilibrado', glow: true },
  alto: { dpr: 2, label: 'Alto', glow: true },
});
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const finite = (v, d) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const rgb = (hex, fallback = '#8ea2bd') => {
  const h = String(hex || fallback).replace('#', '');
  const n = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const v = parseInt(n.slice(0, 6), 16);
  if (!Number.isFinite(v)) return [0.55, 0.64, 0.74];
  return [((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255];
};
const colorOf = (d) => {
  if (d.fixed) return PALETTE.fixed;
  for (const r of d.roles || []) if (PALETTE[r]) return PALETTE[r];
  return PALETTE.default;
};
const withAlpha = (c, a) => [c[0], c[1], c[2], a];

// ---- mat4 minimalista (column-major, compatível com WebGL) ------------------
const matMul = (a, b) => {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
    o[r + c * 4] = a[r] * b[c * 4] + a[r + 4] * b[c * 4 + 1] + a[r + 8] * b[c * 4 + 2] + a[r + 12] * b[c * 4 + 3];
  }
  return o;
};
const matPerspective = (fovy, aspect, near, far) => {
  const f = 1 / Math.tan(fovy / 2), nf = 1 / (near - far);
  return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0]);
};
const matOrtho = (l, r, b, t, n, f) => new Float32Array([
  2 / (r - l), 0, 0, 0, 0, 2 / (t - b), 0, 0, 0, 0, -2 / (f - n), 0,
  -(r + l) / (r - l), -(t + b) / (t - b), -(f + n) / (f - n), 1,
]);
const matLookAt = (eye, center, up) => {
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const norm = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const z = norm(sub(eye, center)), x = norm(cross(up, z)), y = cross(z, x);
  return new Float32Array([
    x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0,
    -dot(x, eye), -dot(y, eye), -dot(z, eye), 1,
  ]);
};
const project = (m, p, w, h) => {
  const x = p.x, y = p.y, z = p.z;
  const cx = m[0] * x + m[4] * y + m[8] * z + m[12];
  const cy = m[1] * x + m[5] * y + m[9] * z + m[13];
  const cw = m[3] * x + m[7] * y + m[11] * z + m[15];
  if (!cw) return null;
  return { x: (cx / cw * 0.5 + 0.5) * w, y: (1 - (cy / cw * 0.5 + 0.5)) * h };
};

function createGl(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, depth: true, powerPreference: 'low-power' });
  if (!gl) return null;
  const compile = (type, source) => {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, source); gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) { gl.deleteShader(sh); return null; }
    return sh;
  };
  const vs = compile(gl.VERTEX_SHADER, '#version 300 es\nin vec3 aPos;uniform mat4 uMVP;void main(){gl_Position=uMVP*vec4(aPos,1.0);}');
  const fs = compile(gl.FRAGMENT_SHADER, '#version 300 es\nprecision mediump float;uniform vec4 uColor;out vec4 outColor;void main(){outColor=uColor;}');
  if (!vs || !fs) return null;
  const program = gl.createProgram();
  gl.attachShader(program, vs); gl.attachShader(program, fs); gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  const vao = gl.createVertexArray(), buffer = gl.createBuffer();
  gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  const loc = gl.getAttribLocation(program, 'aPos');
  gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 3, gl.FLOAT, false, 0, 0);
  gl.useProgram(program);
  return {
    gl, program, vao, buffer,
    mvp: gl.getUniformLocation(program, 'uMVP'),
    color: gl.getUniformLocation(program, 'uColor'),
  };
}

/** Monta a cena dentro de `host`. Nunca toca em app.js, index.html ou CSP. */
export function mountScene3d({ doc = document, win = window, host, state, profile = 'equilibrado', forceFallback = false } = {}) {
  if (!host) throw new Error('mountScene3d: host obrigatório');
  let current = state || null;
  let activeProfile = PROFILES.includes(profile) ? profile : 'equilibrado';
  let view = current?.view || 'iso';
  let selected = current?.selected || null;
  let yaw = 0.7, pitch = 0.85, distance = 18;
  let reducedMotion = Boolean(current?.reducedMotion);
  let lastFrameMs = 0, raf = null, time = 0, lastMVP = null;

  const root = doc.createElement('div');
  root.id = 'onair-scene3d';
  root.className = 'onair-scene3d';
  Object.assign(root.style, { position: 'relative', width: '100%', minHeight: '360px', background: '#080d18', color: '#dce6f2', fontFamily: 'system-ui, sans-serif' });

  const toolbar = doc.createElement('div');
  toolbar.setAttribute('data-scene-toolbar', '');
  Object.assign(toolbar.style, { display: 'flex', gap: '6px', padding: '8px', flexWrap: 'wrap', alignItems: 'center' });
  root.appendChild(toolbar);

  const viewButtons = new Map();
  for (const mode of VIEWS) {
    const btn = doc.createElement('button');
    btn.type = 'button';
    btn.setAttribute('data-scene-view', mode);
    btn.textContent = mode === 'iso' ? 'Isométrica' : mode === 'top' ? 'Superior'
      : mode === 'perspective' ? 'Perspectiva' : 'Inspeção';
    btn.style.cssText = 'background:#16233a;color:#dce6f2;border:1px solid #2b3c58;border-radius:6px;padding:4px 10px;cursor:pointer';
    btn.addEventListener('click', () => setView(mode));
    toolbar.appendChild(btn);
    viewButtons.set(mode, btn);
  }
  const list = doc.createElement('div');
  list.setAttribute('data-scene-list', '');
  Object.assign(list.style, { display: 'flex', gap: '4px', flexWrap: 'wrap', maxHeight: '84px', overflowY: 'auto', padding: '4px 8px' });
  root.appendChild(list);

  const canvas = doc.createElement('canvas');
  canvas.setAttribute('data-scene-canvas', '');
  canvas.tabIndex = 0;
  canvas.setAttribute('role', 'img');
  Object.assign(canvas.style, { display: 'block', width: '100%', height: '320px', touchAction: 'none' });
  root.appendChild(canvas);

  const status = doc.createElement('div');
  status.setAttribute('data-scene-status', '');
  status.style.cssText = 'padding:6px 8px;font-size:12px;min-height:24px';
  root.appendChild(status);
  host.appendChild(root);

  const glCore = forceFallback ? null : (() => { try { return win.WebGL2RenderingContext ? createGl(canvas) : null; } catch { return null; } })();
  let ctx2d = null;
  if (glCore) root.dataset.renderer = 'webgl2';
  else {
    try { ctx2d = canvas.getContext('2d'); } catch { ctx2d = null; }
    root.dataset.renderer = ctx2d ? '2d-fallback' : 'indisponível';
  }

  let width = 600, height = 320, dpr = 1;
  const summary = () => sceneSummary({ ...(current || {}), view, selected });
  const devices = () => summary().devices;
  const bounds = () => summary().metrics.bounds || { width: 20, depth: 12 };

  function resize() {
    const rect = host.getBoundingClientRect ? host.getBoundingClientRect() : null;
    width = Math.max(280, Math.round(finite(rect?.width, 600)));
    height = Math.max(200, Math.round(finite(rect?.height - 120, 320)));
    dpr = clamp(finite(win.devicePixelRatio, 1), 1, PROFILE_CFG[activeProfile].dpr);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    if (ctx2d) ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (glCore) glCore.gl.viewport(0, 0, canvas.width, canvas.height);
    render();
  }

  function cameraMatrices() {
    const b = bounds();
    const cx = b.width / 2, cz = b.depth / 2;
    const target = selected ? devices().find((d) => d.uid === selected) : null;
    const focus = [target ? target.x : cx, target ? target.y : 0.5, target ? target.z : cz];
    let projection, eye;
    if (view === 'top') {
      projection = matOrtho(-b.width * 0.55, b.width * 0.55, -b.depth * 0.55, b.depth * 0.55, 0.1, 120);
      eye = [focus[0], 40, focus[2] + 0.001];
    } else if (view === 'iso') {
      projection = matOrtho(-b.width * 0.6, b.width * 0.6, -b.depth * 0.6, b.depth * 0.6, 0.1, 120);
      eye = [focus[0] + 16, focus[1] + 18, focus[2] + 16];
    } else {
      const r = view === 'inspect' ? Math.min(distance, 9) : distance;
      projection = matPerspective(Math.PI / 3, width / Math.max(1, height), 0.1, 200);
      eye = [focus[0] + Math.sin(yaw) * Math.cos(pitch) * r,
        focus[1] + Math.sin(pitch) * r,
        focus[2] + Math.cos(yaw) * Math.cos(pitch) * r];
    }
    const look = matLookAt(eye, focus, [0, 1, 0]);
    return { mvp: matMul(projection, look), eye, focus };
  }

  function boxVertices(d) {
    const s = d.fixed ? 0.34 : 0.42, h = 0.18;
    const x = d.x, y = d.y, z = d.z;
    const v = [];
    const quad = (a, b, c, e) => v.push(...a, ...b, ...c, ...a, ...c, ...e);
    const p = (dx, dy, dz) => [x + dx * s, y + dy * h, z + dz * s];
    quad(p(-1, -1, -1), p(1, -1, -1), p(1, 1, -1), p(-1, 1, -1));
    quad(p(1, -1, 1), p(-1, -1, 1), p(-1, 1, 1), p(1, 1, 1));
    quad(p(-1, -1, 1), p(-1, -1, -1), p(-1, 1, -1), p(-1, 1, 1));
    quad(p(1, -1, -1), p(1, -1, 1), p(1, 1, 1), p(1, 1, -1));
    quad(p(-1, 1, -1), p(1, 1, -1), p(1, 1, 1), p(-1, 1, 1));
    quad(p(-1, -1, 1), p(1, -1, 1), p(1, -1, -1), p(-1, -1, -1));
    return new Float32Array(v);
  }

  function doGl(mvp) {
    const { gl } = glCore;
    const b = bounds();
    gl.clearColor(0.031, 0.051, 0.094, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.useProgram(glCore.program);
    gl.bindVertexArray(glCore.vao);
    gl.uniformMatrix4fv(glCore.mvp, false, mvp);
    const draw = (vertices, color, mode = gl.TRIANGLES) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, glCore.buffer);
      gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.DYNAMIC_DRAW);
      gl.uniform4fv(glCore.color, color);
      gl.drawArrays(mode, 0, vertices.length / 3);
    };
    const grid = [];
    const steps = 10;
    for (let i = 0; i <= steps; i++) {
      const x = b.width * i / steps, z = b.depth * i / steps;
      grid.push(x, 0, 0, x, 0, b.depth, 0, 0, z, b.width, 0, z);
    }
    draw(new Float32Array(grid), [0.14, 0.2, 0.3, 1], gl.LINES);
    const pulse = reducedMotion ? 1 : 0.75 + 0.25 * Math.sin(time / 420);
    const list = devices();
    for (const d of list) {
      const base = rgb(colorOf(d));
      const alpha = d.powered ? (d.inAir ? pulse : d.active ? 0.9 : 0.65) : 0.28;
      draw(boxVertices(d), withAlpha(base, alpha));
      if (d.uid === selected) {
        const edges = [];
        const e = 0.55, h = 0.24;
        const c = [[-e, -h, -e], [e, -h, -e], [e, -h, e], [-e, -h, e], [-e, h, -e], [e, h, -e], [e, h, e], [-e, h, e]];
        for (const [i, j] of [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]]) {
          edges.push(d.x + c[i][0], d.y + c[i][1], d.z + c[i][2], d.x + c[j][0], d.y + c[j][1], d.z + c[j][2]);
        }
        draw(new Float32Array(edges), [1, 1, 1, 1], gl.LINES);
      }
    }
    for (const c of summary().cables) {
      const a = portWorldPosition(current || {}, c.from?.uid, c.from?.port);
      const b2 = portWorldPosition(current || {}, c.to?.uid, c.to?.port);
      if (!a || !b2) continue;
      const col = rgb(PORTS[c.type]?.color);
      draw(new Float32Array([a.x, a.y, a.z, b2.x, b2.y, b2.z]),
        withAlpha(col, c.live ? pulse : 0.35), gl.LINES);
    }
  }

  function doFallback(mvp) {
    if (!ctx2d) return;
    const b = bounds();
    const scale = Math.min(width / (b.width || 1), height / (b.depth || 1)) * 0.78;
    const px = (x) => width / 2 + (x - b.width / 2) * scale;
    const py = (z) => height / 2 + (z - b.depth / 2) * scale;
    ctx2d.clearRect(0, 0, width, height);
    ctx2d.fillStyle = '#080d18';
    ctx2d.fillRect(0, 0, width, height);
    ctx2d.strokeStyle = 'rgba(90,120,160,.25)';
    ctx2d.lineWidth = 1;
    for (let i = 0; i <= 10; i++) {
      ctx2d.beginPath(); ctx2d.moveTo(px(b.width * i / 10), 0); ctx2d.lineTo(px(b.width * i / 10), height); ctx2d.stroke();
      ctx2d.beginPath(); ctx2d.moveTo(0, py(b.depth * i / 10)); ctx2d.lineTo(width, py(b.depth * i / 10)); ctx2d.stroke();
    }
    for (const c of summary().cables) {
      const d1 = devices().find((d) => d.uid === c.from?.uid), d2 = devices().find((d) => d.uid === c.to?.uid);
      if (!d1 || !d2) continue;
      ctx2d.strokeStyle = PORTS[c.type]?.color || '#8899aa';
      ctx2d.globalAlpha = c.live ? 1 : 0.4;
      ctx2d.lineWidth = 2;
      ctx2d.beginPath(); ctx2d.moveTo(px(d1.x), py(d1.z)); ctx2d.lineTo(px(d2.x), py(d2.z)); ctx2d.stroke();
    }
    ctx2d.globalAlpha = 1;
    for (const d of devices()) {
      const x = px(d.x), y = py(d.z);
      ctx2d.fillStyle = colorOf(d);
      ctx2d.globalAlpha = d.powered ? 1 : 0.3;
      ctx2d.fillRect(x - 9, y - 6, 18, 12);
      ctx2d.globalAlpha = 1;
      if (d.uid === selected) { ctx2d.strokeStyle = '#ffffff'; ctx2d.lineWidth = 2; ctx2d.strokeRect(x - 12, y - 9, 24, 18); }
      ctx2d.fillStyle = '#dce6f2';
      ctx2d.font = '10px system-ui, sans-serif';
      ctx2d.fillText(String(d.uid).slice(0, 10), x - 9, y - 10);
    }
  }

  function render() {
    const started = win.performance?.now?.() ?? Date.now();
    const matrices = cameraMatrices();
    lastMVP = matrices.mvp;
    if (glCore) doGl(matrices.mvp); else doFallback(matrices.mvp);
    lastFrameMs = Math.round(((win.performance?.now?.() ?? Date.now()) - started) * 100) / 100;
    updateStatus();
  }
  function updateStatus() {
    const s = summary();
    const label = root.dataset.renderer === 'webgl2' ? 'WebGL2' : 'fallback 2D';
    status.textContent = `Vista: ${view} · Renderer: ${label} · ${s.metrics.deviceCount} equipamentos · ${s.metrics.cableCount} cabos · selecionado: ${selected || 'nenhum'}`;
  }
  function schedule() {
    if (reducedMotion || !win.requestAnimationFrame || raf) { if (reducedMotion) render(); return; }
    const frame = (t) => {
      time = t;
      render();
      raf = reducedMotion ? null : win.requestAnimationFrame(frame);
    };
    raf = win.requestAnimationFrame(frame);
  }
  function rebuildList() {
    while (list.firstChild) list.removeChild(list.firstChild);
    for (const d of devices()) {
      const btn = doc.createElement('button');
      btn.type = 'button';
      btn.setAttribute('data-scene-select', d.uid);
      btn.textContent = d.uid;
      btn.style.cssText = `background:${d.uid === selected ? '#2d5b8a' : '#16233a'};color:#dce6f2;border:1px solid #2b3c58;border-radius:5px;padding:3px 7px;cursor:pointer;font-size:11px`;
      btn.addEventListener('click', () => select(d.uid));
      list.appendChild(btn);
    }
  }

  function setView(mode) {
    if (!VIEWS.includes(mode)) return false;
    view = mode;
    root.dataset.view = mode;
    for (const [key, btn] of viewButtons) btn.setAttribute('aria-pressed', String(key === mode));
    render();
    return true;
  }
  function select(uid) {
    if (uid !== null && !devices().some((d) => d.uid === uid)) return false;
    selected = uid;
    root.dataset.selected = uid || '';
    rebuildList();
    render();
    return true;
  }
  function setProfile(name) {
    if (!PROFILES.includes(name)) return false;
    activeProfile = name;
    root.dataset.profile = name;
    resize();
    return true;
  }
  function setState(next) {
    current = next || null;
    if (selected && !devices().some((d) => d.uid === selected)) selected = null;
    root.dataset.selected = selected || '';
    rebuildList();
    resize();
  }
  function setReducedMotion(on) {
    reducedMotion = Boolean(on);
    root.dataset.reducedMotion = String(reducedMotion);
    if (raf && win.cancelAnimationFrame) { win.cancelAnimationFrame(raf); raf = null; }
    schedule();
  }
  function orbit(dx, dy) {
    yaw += finite(dx, 0) * 0.01;
    pitch = clamp(pitch + finite(dy, 0) * 0.01, 0.08, 1.48);
    render();
  }
  function zoom(delta) {
    distance = clamp(distance * (finite(delta, 0) > 0 ? 1.1 : 0.9), 4, 60);
    render();
  }
  function screenPosition(uid) {
    const d = devices().find((x) => x.uid === uid);
    if (!d) return null;
    if (glCore && lastMVP) return project(lastMVP, { x: d.x, y: d.y, z: d.z }, width, height);
    const b = bounds();
    const scale = Math.min(width / (b.width || 1), height / (b.depth || 1)) * 0.78;
    return { x: width / 2 + (d.x - b.width / 2) * scale, y: height / 2 + (d.z - b.depth / 2) * scale };
  }
  function pickAt(x, y) {
    let best = null, bestDist = 30;
    for (const d of devices()) {
      const p = screenPosition(d.uid);
      if (!p) continue;
      const dist = Math.hypot(p.x - x, p.y - y);
      if (dist < bestDist) { bestDist = dist; best = d.uid; }
    }
    return best ? select(best) : false;
  }

  let dragging = false, moved = 0;
  canvas.addEventListener('pointerdown', (e) => { dragging = true; moved = 0; canvas.setPointerCapture?.(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    moved += Math.abs(finite(e.movementX, 0)) + Math.abs(finite(e.movementY, 0));
    orbit(e.movementX || 0, e.movementY || 0);
  });
  canvas.addEventListener('pointerup', (e) => {
    if (dragging && moved < 6) {
      const rect = canvas.getBoundingClientRect();
      pickAt(e.clientX - rect.left, e.clientY - rect.top);
    }
    dragging = false;
  });
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); zoom(e.deltaY); }, { passive: false });
  canvas.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') orbit(-12, 0);
    if (e.key === 'ArrowRight') orbit(12, 0);
    if (e.key === 'ArrowUp') zoom(-1);
    if (e.key === 'ArrowDown') zoom(1);
  });

  root.dataset.view = view;
  root.dataset.profile = activeProfile;
  root.dataset.selected = selected || '';
  root.dataset.reducedMotion = String(reducedMotion);
  rebuildList();
  resize();
  schedule();

  const diagnostic = () => ({
    renderer: root.dataset.renderer,
    view, profile: activeProfile, selected, reducedMotion,
    deviceCount: devices().length, cableCount: summary().cables.length,
    pixelRatio: dpr, lastFrameMs,
    canvas: { cssWidth: width, cssHeight: height, pixelWidth: canvas.width, pixelHeight: canvas.height },
    camera: { yaw: Math.round(yaw * 1000) / 1000, pitch: Math.round(pitch * 1000) / 1000, distance },
    revision: current?.revision ?? 0,
    forceFallback,
  });
  return {
    root, canvas, status,
    summary, getState: () => current,
    setView, select, setProfile, setState, setReducedMotion, orbit, zoom, resize, render,
    screenPosition, pickAt, diagnostic,
    dispose: () => {
      if (raf && win.cancelAnimationFrame) win.cancelAnimationFrame(raf);
      raf = null;
      if (root.parentNode) root.parentNode.removeChild(root);
    },
  };
}

export default mountScene3d;
