// Zoom e pan da bancada 2D, independentes do zoom do navegador.
// O estado canônico da bancada continua em pixels do tabuleiro (2200×1500);
// aqui apenas mudamos a apresentação e convertemos coordenadas de ponteiro.
// O zoom é global (vale para toda a bancada), não por fase.
const KEY = 'onair-zoom-v1';
// Chaves antigas (zoom por fase da bancada) só para migrar a posição já salva.
const OLD_KEYS = ['onair-bancada-zoom-bancada', 'onair-bancada-zoom-global'];
// O mínimo precisa caber a bancada inteira no celular ("enquadrar tudo").
const MIN = 0.1;
const MAX = 2;
const BASE_W = 2200;
const BASE_H = 1500;

export const BOARD_ZOOM_CONTRACT = 'onair.board.zoom/1';
export const ZOOM_LIMITS = Object.freeze({ min: MIN, max: MAX, step: 0.2, baseWidth: BASE_W, baseHeight: BASE_H });

let api = null;

export function initBoardZoom({ doc = globalThis.document, win = globalThis.window,
  stage = null, board = null, wrap = null, onChange = null } = {}) {
  if (!doc || !stage || !board) return { zoom: () => 1, destroy: () => {} };
  const spacer = wrap || board.parentElement || board;
  if (api) api.destroy();
  let zoom = 1;
  let ready = false;

  const readSaved = () => {
    try {
      for (const key of [KEY, ...OLD_KEYS]) {
        const raw = win.localStorage?.getItem(key);
        if (raw != null) return JSON.parse(raw);
      }
    } catch {}
    return null;
  };
  const saved = readSaved();
  if (saved && Number.isFinite(Number(saved.zoom))) zoom = clamp(Number(saved.zoom));

  function clamp(value) { return Math.min(MAX, Math.max(MIN, Math.round(value * 100) / 100)); }

  // Guarda a rolagem em coordenadas do tabuleiro (mundo), não em pixels da tela:
  // assim a posição não muda de lugar quando o zoom muda entre uma visita e outra.
  function persist() {
    if (!ready) return;
    try {
      win.localStorage?.setItem(KEY, JSON.stringify({
        zoom, left: Math.round(stage.scrollLeft / zoom), top: Math.round(stage.scrollTop / zoom),
      }));
    } catch {}
  }

  function apply({ keepCenter = true, silent = false } = {}) {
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
    if (!silent) persist();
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
    if (!devices.length) return zoom;
    const xs = devices.map((d) => Number(d.x) || 0), ys = devices.map((d) => Number(d.y) || 0);
    const minX = Math.min(...xs) - 140, maxX = Math.max(...xs) + 340;
    const minY = Math.min(...ys) - 80, maxY = Math.max(...ys) + 240;
    const w = Math.max(320, maxX - minX), h = Math.max(260, maxY - minY);
    const next = clamp(Math.min(stage.clientWidth / w, stage.clientHeight / h, selected ? 1.5 : 1.25));
    zoom = next;
    apply({ keepCenter: false });
    stage.scrollLeft = Math.max(0, minX * zoom - Math.max(0, (stage.clientWidth - w * zoom) / 2));
    stage.scrollTop = Math.max(0, minY * zoom - Math.max(0, (stage.clientHeight - h * zoom) / 2));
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

  // A rolagem também é posição da bancada: salva sempre que ela para (não só quando o zoom muda).
  let scrollTimer = 0;
  function onScroll() { clearTimeout(scrollTimer); scrollTimer = setTimeout(persist, 160); }
  stage.addEventListener('scroll', onScroll, { passive: true });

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
    // Ctrl/Cmd/Alt: atalhos do navegador (zoom, busca…) continuam valendo.
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.target?.matches?.('input,textarea,select,[contenteditable]')) return;
    // Com um modal aberto (briefing, fases, resultado…), os atalhos da bancada ficam quietos.
    if (doc.querySelector('.modal.show')) return;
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
      stage.removeEventListener('scroll', onScroll);
      clearTimeout(scrollTimer);
      win.removeEventListener('keydown', onKey);
      for (const [el, fn] of listeners) el.removeEventListener('click', fn);
      if (api === apiRef) api = null;
    },
  };
  const apiRef = api;
  apply({ keepCenter: false, silent: true });
  if (saved) {
    // Formato novo já em coordenadas do tabuleiro; o antigo guardava pixels na tela,
    // então converte para o mundo dividindo pelo zoom da época e reaplica no zoom atual.
    const oldZoom = Number(saved.zoom) || 1;
    const left = Number.isFinite(saved.left) ? saved.left : (Number(saved.scrollLeft) || 0) / oldZoom;
    const top = Number.isFinite(saved.top) ? saved.top : (Number(saved.scrollTop) || 0) / oldZoom;
    stage.scrollLeft = left * zoom;
    stage.scrollTop = top * zoom;
  }
  ready = true;
  return api;
}

export function getBoardZoom() { return api; }
export default initBoardZoom;
