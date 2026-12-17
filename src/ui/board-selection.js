// Seleção múltipla, alinhamento e distribuição da bancada 2D.
// O estado canônico permanece em S (app.js); este módulo apenas fornece ações.
const GRID = 20;
export const BOARD_SELECTION_CONTRACT = 'onair.board.selection/1';
const STYLE = `.selbar{display:inline-flex;gap:4px;padding:4px 0}
.selbar button{min-height:40px;min-width:40px;border-radius:8px;border:1px solid #47505c;background:#1c2632;color:#e9ecf1;font:700 14px "Barlow Condensed",sans-serif;cursor:pointer}
.selbar button:disabled{opacity:.4;cursor:not-allowed}
.selbar button:focus-visible{outline:3px solid var(--amb);outline-offset:2px}
.dev.sel{outline:3px solid var(--amb);outline-offset:2px}`;
if (globalThis.document && !document.getElementById('board-selection-style')) {
  const s = document.createElement('style'); s.id = 'board-selection-style'; s.textContent = STYLE;
  document.head.appendChild(s);
}

export function mountBoardSelection({ doc = globalThis.document, board = null,
  getDevices = () => [], onChange = () => {}, onRemove = null } = {}) {
  if (!doc || !board) return { selected: () => [], destroy: () => {} };
  let picked = new Set();
  const uids = () => getDevices().map((d) => d.uid);

  function paint() {
    board.querySelectorAll('.dev').forEach((el) => {
      el.classList.toggle('sel', picked.has(el.dataset.uid));
    });
    doc.querySelectorAll('[data-sel-action]').forEach((b) => {
      const need = ['alignL', 'alignC', 'alignR', 'distribute'].includes(b.dataset.selAction);
      b.disabled = !need || picked.size < (b.dataset.selAction === 'distribute' ? 2 : 1);
    });
  }

  function apply(fn) {
    const devices = getDevices().filter((d) => picked.has(d.uid));
    fn(devices);
    onChange();
    paint();
  }

  function align(mode) {
    const list = getDevices().filter((d) => picked.has(d.uid));
    if (list.length < 2) return;
    const xs = list.map((d) => Number(d.x) || 0);
    const min = Math.min(...xs), max = Math.max(...xs);
    const target = mode === 'left' ? min : mode === 'right' ? max : (min + max) / 2;
    for (const d of list) d.x = Math.round(target / GRID) * GRID;
    onChange(); paint();
  }

  function distribute() {
    const list = getDevices().filter((d) => picked.has(d.uid))
      .sort((a, b) => (Number(a.x) || 0) - (Number(b.x) || 0));
    if (list.length < 3) return;
    const first = Number(list[0].x) || 0, last = Number(list[list.length - 1].x) || 0;
    const step = Math.round((last - first) / (list.length - 1) / GRID) * GRID;
    list.forEach((d, i) => { d.x = Math.round((first + i * step) / GRID) * GRID; });
    onChange(); paint();
  }

  function onClick(e) {
    const el = e.target.closest('.dev');
    if (!el) return;
    if (!e.shiftKey && !e.metaKey && !e.ctrlKey) {
      if (picked.size > 1) { picked = new Set([el.dataset.uid]); paint(); }
      return;
    }
    e.preventDefault();
    if (picked.has(el.dataset.uid)) picked.delete(el.dataset.uid); else picked.add(el.dataset.uid);
    paint();
  }

  function onKey(e) {
    if (e.target?.matches?.('input,textarea,select,[contenteditable]')) return;
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'a') {
      e.preventDefault(); picked = new Set(uids()); paint(); return;
    }
    if (e.key === 'Delete' && onRemove && picked.size) {
      e.preventDefault(); [...picked].forEach(onRemove); picked.clear(); onChange(); paint();
    }
  }

  const actions = { alignL: () => align('left'), alignC: () => align('center'),
    alignR: () => align('right'), distribute };
  const listeners = [];
  doc.querySelectorAll('[data-sel-action]').forEach((b) => {
    const fn = actions[b.dataset.selAction];
    if (fn) { b.addEventListener('click', fn); listeners.push([b, fn]); }
  });
  board.addEventListener('click', onClick);
  doc.addEventListener('keydown', onKey);
  paint();
  return {
    contract: BOARD_SELECTION_CONTRACT,
    selected: () => [...picked],
    selectAll: () => { picked = new Set(uids()); paint(); },
    clear: () => { picked.clear(); paint(); },
    apply, paint,
    destroy: () => { board.removeEventListener('click', onClick); doc.removeEventListener('keydown', onKey);
      for (const [b, fn] of listeners) b.removeEventListener('click', fn); },
  };
}
