// Qualidade/desempenho (escopo P8): agendamento ocioso, limites adaptativos e
// monitor leve para módulos pesados (replay, estações, planta). Sem DOM no topo.
export const DEFAULT_PERF = Object.freeze({
  fpsTarget: 60,
  lowFps: 45,
  criticalFps: 30,
  maxCanvasWidth: 1600,
  maxCanvasHeight: 900,
  sampleSize: 60,
  maxFrameMs: 1000,
});

export function createPerfMonitor({ now = () => performance.now(), config = DEFAULT_PERF } = {}) {
  const cfg = { ...DEFAULT_PERF, ...(config || {}) };
  let samples = [];
  let last = null;
  let paused = false;

  const frame = (timestamp = now()) => {
    if (paused || last == null) { last = timestamp; return null; }
    const ms = Math.max(0, Math.min(cfg.maxFrameMs, timestamp - last));
    last = timestamp;
    samples.push(ms);
    if (samples.length > cfg.sampleSize) samples.shift();
    return ms;
  };

  const stats = () => {
    if (!samples.length) return { fps: null, avgMs: null, p95Ms: null, samples: 0, quality: 'unknown' };
    const sorted = [...samples].sort((a, b) => a - b);
    const avgMs = samples.reduce((s, x) => s + x, 0) / samples.length;
    const p95Ms = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))];
    const fps = avgMs > 0 ? Math.round(1000 / avgMs) : null;
    let quality = 'good';
    if (fps != null && fps < cfg.criticalFps) quality = 'critical';
    else if (fps != null && fps < cfg.lowFps) quality = 'low';
    return { fps, avgMs: Math.round(avgMs * 100) / 100, p95Ms: Math.round(p95Ms * 100) / 100, samples: samples.length, quality };
  };

  const adaptiveScale = (canvas = {}) => {
    const s = stats();
    const factor = s.quality === 'critical' ? 0.6 : s.quality === 'low' ? 0.8 : 1;
    const w = Math.min(Number(canvas.width) || cfg.maxCanvasWidth, cfg.maxCanvasWidth);
    const h = Math.min(Number(canvas.height) || cfg.maxCanvasHeight, cfg.maxCanvasHeight);
    return { width: Math.max(320, Math.round(w * factor)), height: Math.max(180, Math.round(h * factor)), factor };
  };

  return {
    frame,
    stats,
    adaptiveScale,
    reset() { samples = []; last = null; },
    pause() { paused = true; },
    resume() { paused = false; last = null; },
    get config() { return { ...cfg }; },
  };
}

export function scheduleIdle(fn, win = globalThis) {
  if (typeof win.requestIdleCallback === 'function') return win.requestIdleCallback(() => fn());
  if (typeof win.setTimeout === 'function') return win.setTimeout(() => fn(), 1);
  fn();
  return null;
}

export function cancelIdle(id, win = globalThis) {
  if (id == null) return;
  if (typeof win.cancelIdleCallback === 'function') win.cancelIdleCallback(id);
  else if (typeof win.clearTimeout === 'function') win.clearTimeout(id);
}

export function lazyImage(src, { rootMargin = '300px', doc = globalThis.document } = {}) {
  if (!doc) return null;
  const img = doc.createElement('img');
  img.dataset.src = src;
  img.loading = 'lazy';
  img.decoding = 'async';
  if (typeof doc.createElement === 'function' && !('IntersectionObserver' in globalThis)) img.src = src;
  return img;
}

export function ringBuffer(capacity = 120) {
  const max = Math.max(1, Math.floor(capacity));
  let items = [];
  return {
    push(value) { items.push(value); if (items.length > max) items.shift(); return value; },
    all() { return [...items]; },
    last() { return items[items.length - 1] ?? null; },
    size() { return items.length; },
    clear() { items = []; },
    capacity: max,
  };
}
