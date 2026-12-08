// Formação B1–B2: painel de orientação e acesso às duas primeiras produções do operador.
// Registra-se no hub único (#56) e expõe `onairB1` para o onboarding (#61).
// Não cria launcher permanente: o hub é o ponto de acesso.
import { OPERATOR } from '../data/operator.js';
import { t, tx, lang } from '../i18n/i18n.js';

const STYLE_ID = 'onair-b1-style';
const STYLE = `#onair-b1-panel{position:fixed;z-index:56;right:16px;top:72px;width:min(380px,calc(100vw - 32px));
max-height:76vh;overflow:auto;background:#171d26f6;border:1px solid #46515e;border-radius:12px;padding:14px;
box-shadow:0 14px 40px #0009;color:#e9ecf1;font:500 14px "Barlow",sans-serif}
#onair-b1-panel h3{margin:0 0 6px;font:700 20px "Barlow Condensed",sans-serif;color:#f4d58d}
#onair-b1-panel p{margin:6px 0;color:#c7cfda;line-height:1.45}
#onair-b1-panel .b1-card{border:1px solid var(--line);border-radius:10px;padding:11px;margin:10px 0;background:var(--card)}
#onair-b1-panel .b1-card h4{margin:0 0 4px;font-size:16px;color:#f4d58d}
#onair-b1-panel .b1-card small{display:block;color:var(--mute);margin-bottom:6px}
#onair-b1-panel .acts{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}
#onair-b1-panel .btn{min-height:40px;padding:8px 12px;border-radius:8px;border:1px solid #46515e;background:#222c38;color:#e9ecf1;cursor:pointer}
#onair-b1-panel .btn.go{background:var(--amb);color:#231700;border-color:var(--amb)}
#onair-b1-panel .btn:focus-visible{outline:3px solid var(--amb);outline-offset:2px}`;
const doc = globalThis.document;
if (doc && !doc.getElementById(STYLE_ID)) {
  const s = doc.createElement('style'); s.id = STYLE_ID; s.textContent = STYLE; doc.head.appendChild(s);
}
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const at = (v) => v?.[lang()] ?? v?.pt ?? '';
let panel = null;

function close() {
  panel?.remove(); panel = null;
}
function start(id) {
  if (!OPERATOR.some((p) => p.id === id)) return false;
  try { localStorage.setItem('onair-fase-atual', id); } catch {}
  if (doc?.location) doc.location.reload();
  return true;
}
function open() {
  if (panel) { close(); return panel; }
  panel = doc.createElement('div');
  panel.id = 'onair-b1-panel';
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', tx(t('formation.b1')));
  panel.innerHTML = `<h3>${esc(tx(t('formation.b1')))}</h3><p>${esc(tx(t('formation.b1Desc')))}</p>`;
  for (const p of OPERATOR) {
    const card = doc.createElement('div');
    card.className = 'b1-card';
    card.innerHTML = `<h4>${esc(at(p.title))}</h4><small>${esc(at(p.chapter))} · ${esc(at(p.skill))}</small><p>${esc(at(p.summary))}</p>`;
    const b = doc.createElement('button');
    b.type = 'button'; b.className = 'btn go'; b.dataset.b1phase = p.id;
    b.textContent = `${tx(t('formation.b1Open'))}: ${at(p.title)}`;
    b.addEventListener('click', () => start(p.id));
    card.appendChild(b);
    panel.appendChild(card);
  }
  const x = doc.createElement('button');
  x.type = 'button'; x.className = 'btn'; x.textContent = tx(t('formation.b1Close'));
  x.addEventListener('click', close);
  const acts = doc.createElement('div'); acts.className = 'acts'; acts.appendChild(x);
  panel.appendChild(acts);
  doc.body.appendChild(panel);
  panel.querySelector('button')?.focus({ preventScroll: true });
  return panel;
}

globalThis.onairB1 = { open, close, start, phases: OPERATOR.map((p) => ({ id: p.id, title: p.title })) };
globalThis.onairFormationModules = globalThis.onairFormationModules || [];
if (!globalThis.onairFormationModules.some((m) => m?.id === 'b1')) {
  globalThis.onairFormationModules.push({
    id: 'b1',
    label: () => t('formation.b1'),
    desc: () => t('formation.b1Desc'),
    open,
  });
}
