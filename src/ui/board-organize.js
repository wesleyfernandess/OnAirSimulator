// Barra contextual de seleção: alinhamento, distribuição, organização e agrupamento.
// Reaproveita a seleção do PR #45 (.dev.sel); quando ele não está instalado,
// ativa uma seleção mínima equivalente, sem criar um segundo estado canônico.
import { CATALOG } from '../data/equipment.js';
import { alignLayout, distributeLayout, organizeLayout, LAYOUT_CONTRACT } from '../data/board-layout.js';
import { t } from '../i18n/i18n.js';

const STYLE_ID = 'onair-organize-style';
const STYLE = `#onair-orgbar,.selbar.cntx{position:fixed;z-index:60;display:none;gap:3px;padding:5px;border-radius:11px;
background:#171d26f2;border:1px solid #46515e;box-shadow:0 10px 30px #0008}
#onair-orgbar.show,.selbar.cntx.show{display:inline-flex}
#onair-orgbar button,.selbar.cntx button{min-width:36px;min-height:36px;border-radius:8px;border:1px solid #39434f;background:#222c38;color:#e9ecf1;
font:700 15px "Barlow Condensed",sans-serif;cursor:pointer}
#onair-orgbar button:hover,.selbar.cntx button:hover{border-color:var(--amb)}
#onair-orgbar button:focus-visible,.selbar.cntx button:focus-visible{outline:3px solid var(--amb);outline-offset:2px}
#onair-orgbar .sep,.selbar.cntx .sep{width:1px;background:#46515e;margin:2px 3px}`;
const doc = globalThis.document;
if (doc && !doc.getElementById(STYLE_ID)) {
  const s = doc.createElement('style'); s.id = STYLE_ID; s.textContent = STYLE; doc.head.appendChild(s);
}

const ACTIONS = [
  ['alignL', 'L', 'bench.alignLeft'], ['alignHC', 'C', 'bench.alignCenter'],
  ['alignR', 'R', 'bench.alignRight'], ['alignT', 'T', 'bench.alignTop'],
  ['alignVC', '↕', 'bench.alignVCenter'], ['alignB', 'B', 'bench.alignBottom'],
  ['distributeH', '↔', 'bench.distribute'], ['distributeV', '↕', 'bench.distributeV'],
  ['grid', '▦', 'bench.organizeGrid'], ['row', '▬', 'bench.organizeRow'],
  ['column', '▮', 'bench.organizeColumn'], ['workflow', '⇢', 'bench.organizeWorkflow'],
  ['group', '⊞', 'bench.groupCreate'],
];

let bar = null, board = null, raf = 0, fallback = false;
const picked = new Set();

function applyPicked() {
  if (!fallback || !board) return;
  board.querySelectorAll('.dev').forEach((el) => el.classList.toggle('sel', picked.has(el.dataset.uid)));
}

function selected() {
  if (!board) return [];
  return [...board.querySelectorAll('.dev.sel')].map((el) => ({
    uid: el.dataset.uid,
    x: parseFloat(el.style.left) || 0,
    y: parseFloat(el.style.top) || 0,
    w: el.offsetWidth || 210,
    h: el.offsetHeight || 80,
  }));
}

function apply(positions) {
  globalThis.dispatchEvent(new CustomEvent('onair:organize:apply', { detail: { positions } }));
}

function run(action) {
  const list = selected();
  if (list.length < 2) return;
  const sizes = Object.fromEntries(list.map((d) => [d.uid, { w: d.w, h: d.h }]));
  const devices = list.map(({ uid, x, y }) => ({ uid, x, y }));
  let positions;
  if (action.startsWith('align')) positions = alignLayout(devices, {
    alignL: 'left', alignHC: 'hcenter', alignR: 'right',
    alignT: 'top', alignVC: 'vcenter', alignB: 'bottom',
  }[action], sizes);
  else if (action.startsWith('distribute')) positions = distributeLayout(devices, action === 'distributeV' ? 'y' : 'x', sizes);
  else if (action === 'group') {
    globalThis.dispatchEvent(new CustomEvent('onair:group:create', { detail: { uids: list.map((d) => d.uid) } }));
    return;
  } else positions = organizeLayout({
    devices, sizes, catalog: CATALOG,
    mode: { grid: 'grid', row: 'horizontal', column: 'vertical', workflow: 'workflow' }[action],
  });
  apply(positions);
}

function build() {
  if (bar) return bar;
  const existing = doc.querySelector('.selbar');
  bar = existing || doc.createElement('div');
  if (existing) bar.classList.add('cntx');
  else { bar.id = 'onair-orgbar'; bar.setAttribute('role', 'toolbar'); doc.body.appendChild(bar); }
  bar.setAttribute('aria-label', t('bench.contextToolbar'));
  const legacy = { alignL: 'alignL', alignHC: 'alignC', alignR: 'alignR', distributeH: 'distribute' };
  for (const [id, glyph, key] of ACTIONS) {
    const old = legacy[id] && bar.querySelector(`[data-sel-action="${legacy[id]}"]`);
    if (old) { old.title = t(key); old.setAttribute('aria-label', t(key)); continue; }
    if (id === 'group' && !bar.querySelector('.sep')) {
      const s = doc.createElement('span'); s.className = 'sep'; bar.appendChild(s);
    }
    let b = bar.querySelector(`[data-org="${id}"]`);
    if (!b) {
      b = doc.createElement('button'); b.type = 'button'; b.dataset.org = id;
      b.textContent = glyph; bar.appendChild(b);
    }
    b.title = t(key); b.setAttribute('aria-label', t(key));
  }
  bar.addEventListener('click', (e) => { const b = e.target.closest('[data-org]'); if (b) run(b.dataset.org); });
  return bar;
}

function place(list) {
  if (!bar || !list.length) return;
  const rects = list.map((d) => board.querySelector(`.dev[data-uid="${CSS.escape(d.uid)}"]`)?.getBoundingClientRect()).filter(Boolean);
  if (!rects.length) return;
  const left = Math.min(...rects.map((r) => r.left));
  const top = Math.min(...rects.map((r) => r.top));
  bar.style.left = Math.max(8, Math.min(innerWidth - bar.offsetWidth - 8, left)) + 'px';
  bar.style.top = Math.max(8, top - bar.offsetHeight - 10) + 'px';
}

function refresh() {
  if (!board) return;
  applyPicked();
  const list = selected();
  build();
  if (list.length < 2) { bar.classList.remove('show'); return; }
  bar.setAttribute('aria-label', t('bench.contextToolbar'));
  bar.querySelectorAll('[data-org]').forEach((b) => {
    const label = t(ACTIONS.find((a) => a[0] === b.dataset.org)?.[2] || 'bench.contextToolbar');
    b.title = label; b.setAttribute('aria-label', label);
  });
  bar.classList.add('show'); place(list);
}

function fallbackSelection() {
  fallback = true;
  board.addEventListener('click', (e) => {
    const el = e.target.closest('.dev'); if (!el) return;
    const uid = el.dataset.uid;
    if (e.shiftKey || e.metaKey || e.ctrlKey) { if (picked.has(uid)) picked.delete(uid); else picked.add(uid); }
    else { picked.clear(); picked.add(uid); }
    applyPicked(); queue();
  });
  doc.addEventListener('keydown', (e) => {
    if (e.target?.matches?.('input,textarea,select,[contenteditable]')) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') {
      e.preventDefault(); board.querySelectorAll('.dev').forEach((d) => picked.add(d.dataset.uid));
      applyPicked(); queue();
    }
  });
}

function queue() { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; refresh(); }); }

if (doc) {
  const start = () => {
    board = doc.getElementById('board'); if (!board) return;
    if (!doc.querySelector('[data-sel-action]')) fallbackSelection();
    new MutationObserver(queue).observe(board, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
    addEventListener('onair:lang', () => queue());
    addEventListener('resize', () => queue());
    doc.getElementById('stage')?.addEventListener('scroll', () => queue(), { passive: true });
    refresh();
  };
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', start); else start();
}

globalThis.onairBoardOrganize = { contract: LAYOUT_CONTRACT, refresh, run, selected };
export { refresh, run };
