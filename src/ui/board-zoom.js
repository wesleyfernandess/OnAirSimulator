// Zoom e pan da bancada 2D, independentes do zoom do navegador.
// O estado canônico da bancada continua em pixels do tabuleiro (2200×1500);
// aqui apenas mudamos a apresentação e convertemos coordenadas de ponteiro.
const KEY = (phaseId) => `onair-bancada-zoom-${phaseId || 'global'}`;
const MIN = 0.5;
const MAX = 2;
const BASE_W = 2200;
const BASE_H = 1500;

export const BOARD_ZOOM_CONTRACT = 'onair.board.zoom/1';
export const ZOOM_LIMITS = Object.freeze({ min: MIN, max: MAX, step: 0.2, baseWidth: BASE_W, baseHeight: BASE_H });

let api = null;

export function initBoardZoom({ doc = globalThis.document, win = globalThis.window,
  stage = null, board = null, wrap = null, phaseId = 'global', onChange = null } = {}) {
  if (!doc || !stage || !board) return { zoom: () => 1, destroy: () => {} };
  const spacer = wrap || board.parentElement || board;
  if (api) api.destroy();
  let zoom = 1;

  const saved = (() => {
    try { return JSON.parse(win.localStorage?.getItem(KEY(phaseId)) || 'null'); } catch { return null; }
  })();
  if (saved && Number.isFinite(Number(saved.zoom))) zoom = clamp(Number(saved.zoom));

  function clamp(value) { return Math.min(MAX, Math.max(MIN, Math.round(value * 100) / 100)); }

  function persist() {
    try {
      win.localStorage?.setItem(KEY(phaseId), JSON.stringify({
        zoom, scrollLeft: Math.round(stage.scrollLeft), scrollTop: Math.round(stage.scrollTop),
      }));
    } catch {}
  }

  function apply({ keepCenter = true } = {}) {
    const cx = stage.clientWidth / 2 + stage.scrollLeft;
    const cy = stage.clientHeight / 2 + stage.scrollTop;
    board.style.transform = `scale(${zoom})`;
    board.style.transformOrigin = '0 0';
    // O wrapper reserva a área rolável; o tabuleiro mantém 2200×1500 lógicos.
    spacer.style.width = `${BASE_W * zoom}px`;
    spacer.style.height = `${BASE_H * zoom}px`;
    if (keepCenter && zoom !== 1) {
      stage.scrollLeft = cx - stage.clientWidth / 2;
      stage.scrollTop = cy - stage.clientHeight / 2;
    }
    doc.dispatchEvent(new CustomEvent('onair:board-zoom', { detail: { zoom } }));
    onChange?.(zoom);
    persist();
  }

  function setZoom(next, anchor = null) {
    const target = clamp(next);
    if (target === zoom) return zoom;
    const rect = stage.getBoundingClientRect();
    const ax = anchor ? anchor.x - rect.left : stage.clientWidth / 2;
    const ay = anchor ? anchor.y - rect.top : stage.clientHeight / 2;
    const worldX = (stage.scrollLeft + ax) / zoom;
    const worldY = (stage.scrollTop + ay) / zoom;
    zoom = target;
    apply({ keepCenter: false });
    stage.scrollLeft = worldX * zoom - ax;
    stage.scrollTop = worldY * zoom - ay;
    persist();
    return zoom;
  }

  function zoomIn(anchor) { return setZoom(zoom + ZOOM_LIMITS.step, anchor); }
  function zoomOut(anchor) { return setZoom(zoom - ZOOM_LIMITS.step, anchor); }

  function fit(devices = [], { selected = false } = {}) {
    if (!devices.length) { reset(); return zoom; }
    const xs = devices.map((d) => Number(d.x) || 0), ys = devices.map((d) => Number(d.y) || 0);
    const minX = Math.min(...xs) - 140, maxX = Math.max(...xs) + 340;
    const minY = Math.min(...ys) - 80, maxY = Math.max(...ys) + 240;
    const w = Math.max(320, maxX - minX), h = Math.max(260, maxY - minY);
    const next = clamp(Math.min(stage.clientWidth / w, stage.clientHeight / h, selected ? 1.5 : 1.25));
    zoom = next;
    apply({ keepCenter: false });
    stage.scrollLeft = minX * zoom - Math.max(0, (stage.clientWidth - w * zoom) / 2);
    stage.scrollTop = minY * zoom - Math.max(0, (stage.clientHeight - h * zoom) / 2);
    persist();
    return zoom;
  }

  function reset() {
    zoom = 1;
    apply({ keepCenter: false });
    stage.scrollLeft = 0;
    stage.scrollTop = 0;
    persist();
    return zoom;
  }

  function onWheel(event) {
    if (!event.ctrlKey && !event.metaKey) return;
    event.preventDefault();
    const next = event.deltaY < 0 ? zoom + ZOOM_LIMITS.step : zoom - ZOOM_LIMITS.step;
    setZoom(next, { x: event.clientX, y: event.clientY });
  }
  stage.addEventListener('wheel', onWheel, { passive: false });

  const buttons = {
    in: doc.getElementById('bZoomIn'), out: doc.getElementById('bZoomOut'),
    fit: doc.getElementById('bFitAll'), selection: doc.getElementById('bFitSelection'),
    reset: doc.getElementById('bZoomReset'),
  };
  const listeners = [];
  for (const [name, el] of Object.entries(buttons)) {
    if (!el) continue;
    const fn = () => ({
      in: () => zoomIn(), out: () => zoomOut(),
      fit: () => fit(api.devices?.() || []),
      selection: () => fit(api.selected?.() || [], { selected: true }),
      reset: () => reset(),
    })[name]();
    el.addEventListener('click', fn);
    listeners.push([el, fn]);
  }

  function onKey(event) {
    if (event.target?.matches?.('input,textarea,select,[contenteditable]')) return;
    if (event.key === '+' || event.key === '=') { event.preventDefault(); zoomIn(); }
    else if (event.key === '-' || event.key === '_') { event.preventDefault(); zoomOut(); }
    else if (event.key === '0') { event.preventDefault(); reset(); }
    else if (event.key.toLowerCase() === 'f') { event.preventDefault(); fit(api.devices?.() || []); }
  }
  win.addEventListener('keydown', onKey);

  api = {
    contract: BOARD_ZOOM_CONTRACT,
    zoom: () => zoom,
    setZoom, zoomIn, zoomOut, fit, reset,
    toWorld: (clientX, clientY) => {
      const r = board.getBoundingClientRect();
      return [(clientX - r.left) / zoom, (clientY - r.top) / zoom];
    },
    fromWorld: (x, y) => {
      const r = board.getBoundingClientRect();
      return [r.left + x * zoom, r.top + y * zoom];
    },
    devices: null,
    selected: null,
    destroy: () => {
      stage.removeEventListener('wheel', onWheel);
      win.removeEventListener('keydown', onKey);
      for (const [el, fn] of listeners) el.removeEventListener('click', fn);
      if (api === apiRef) api = null;
    },
  };
  const apiRef = api;
  apply({ keepCenter: false });
  if (saved && Number.isFinite(saved.scrollLeft)) {
    stage.scrollLeft = saved.scrollLeft * zoom;
    stage.scrollTop = saved.scrollTop * zoom;
  }
  return api;
}

export function getBoardZoom() { return api; }
export default initBoardZoom;
