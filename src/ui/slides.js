// Interface leve dos slides de formação: quadros HTML/SVG, sem vídeo externo.
// Modal próprio (criado sob demanda), independente do catálogo e do motor.
import { SLIDES, SLIDE_KEYS, DRAW_TYPES, slideKeyFor } from '../data/slides.js';

const MODAL_ID = 'onair-slides';
const STYLE_ID = 'onair-slides-style';
let index = 0;
let current = null;
let lastFocus = null;

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const CSS = `
#${MODAL_ID}{z-index:33;background:#000d}
#${MODAL_ID} .osl-sheet{max-width:760px;padding:20px;outline:none}
.osl-head{display:flex;align-items:flex-start;gap:12px}
.osl-head h2{margin:0;font-size:32px;line-height:1.05}
.osl-head .btn{margin-left:auto;flex:none}
.osl-note{margin:6px 0 12px;color:var(--mute);font-size:13px}
.osl-canvas{display:grid;grid-template-columns:minmax(0,260px) minmax(0,1fr);gap:16px;align-items:center;background:#14171b;border:1px solid var(--line);border-radius:12px;padding:16px}
.osl-canvas svg{display:block;width:100%;height:auto;color:var(--amb);background:#0d0f12;border:1px solid #2b3139;border-radius:10px}
.osl-canvas h3{margin:0 0 6px;font:700 27px/1.1 "Barlow Condensed",sans-serif;color:var(--ink)}
.osl-canvas p{margin:0;color:#c3cad4;font-size:15px;line-height:1.45}
.osl-number{display:block;margin-bottom:6px;color:var(--mute);font:700 12px Barlow,sans-serif;letter-spacing:.1em;text-transform:uppercase}
.osl-nav{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:14px}
.osl-nav .btn{min-height:40px;height:40px;font-size:16px}
.osl-nav .osl-progress{margin-left:auto;color:var(--mute);font-size:13px}
.osl-dots{display:flex;gap:6px;margin-top:10px}
.osl-dots button{width:34px;height:34px;border-radius:50%;border:1px solid var(--line);background:var(--card);color:var(--mute);font:700 13px Barlow,sans-serif}
.osl-dots button[aria-current="true"]{border-color:var(--amb);background:var(--amb);color:#231700}
.osl-video{margin:12px 0 0;padding:9px 11px;border:1px dashed #47505c;border-radius:9px;color:var(--mute);font-size:13px}
@media(max-width:620px){#${MODAL_ID} .sheet{padding:14px;max-height:calc(100svh - 16px)}.osl-head h2{font-size:26px}.osl-canvas{grid-template-columns:1fr;gap:10px}.osl-canvas svg{max-width:280px;margin:0 auto}}
`;

function ensure() {
  if (typeof document === 'undefined') return null;
  if (!document.getElementById(STYLE_ID)) {
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = CSS;
    document.head.appendChild(style);
  }
  let modal = document.getElementById(MODAL_ID);
  if (!modal) {
    modal = document.createElement('div');
    modal.className = 'modal';
    modal.id = MODAL_ID;
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'oslTitle');
    modal.innerHTML = `<div class="sheet osl-sheet" id="oslSheet" tabindex="-1">
      <header class="osl-head"><div><p class="cl">Formação · house mix</p><h2 id="oslTitle">Slides</h2></div><button class="btn" id="oslClose" type="button">Fechar</button></header>
      <p class="osl-note">Quadros locais em HTML/SVG: sem vídeo externo e sem servidor. Use Anterior e Próxima para estudar.</p>
      <div class="osl-canvas"><div id="oslDraw"></div><div><span class="osl-number" id="oslNumber"></span><h3 id="oslFrameTitle"></h3><p id="oslFrameText"></p></div></div>
      <div class="osl-nav"><button class="btn" id="oslPrev" type="button">← Anterior</button><button class="btn go" id="oslNext" type="button">Próxima →</button><span class="osl-progress" id="oslProgress"></span></div>
      <div class="osl-dots" id="oslDots" role="group" aria-label="Quadros do slide"></div>
      <p class="osl-video" id="oslVideo">Vídeo em breve: o espaço está reservado; os quadros acima já ensinam o equipamento.</p>
    </div>`;
    document.body.appendChild(modal);
    modal.addEventListener('click', (e) => { if (e.target === modal) closeSlides(); });
    modal.addEventListener('keydown', onKeydown);
  }
  return modal;
}

/* ---------- desenhos SVG simples (sem imagem externa) ---------- */
const box = (x, y, w, h, label, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="7" fill="#1e2229" stroke="currentColor" stroke-width="2" ${extra}/><text x="${x + w / 2}" y="${y + h / 2 + 5}" text-anchor="middle" fill="#e9ecf1" font-family="Barlow,sans-serif" font-size="13">${esc(label)}</text>`;
const line = (x1, y1, x2, y2, color = 'currentColor', dash = '') => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="3" stroke-linecap="round" ${dash}/>`;
const arrow = (x1, x2, y, color = 'currentColor') => line(x1, y, x2, y, color) + `<path d="M${x2 - 10} ${y - 6}L${x2} ${y}L${x2 - 10} ${y + 6}" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round"/>`;
const text = (x, y, s, size = 12) => `<text x="${x}" y="${y}" fill="#8d96a3" font-family="Barlow,sans-serif" font-size="${size}">${esc(s)}</text>`;

const DRAWS = {
  camera: () => `${box(62, 34, 88, 52, 'CÂMERA')}<circle cx="178" cy="60" r="18" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="178" cy="60" r="8" fill="currentColor" opacity=".55"/>${arrow(150, 164, 60)}`,
  tripod: () => `${box(96, 18, 52, 26, 'CÂMERA')}${line(122, 44, 122, 68)}${line(122, 68, 82, 108)}${line(122, 68, 162, 108)}${line(122, 68, 122, 110)}${text(10, 116, 'apoio, não leva sinal')}`,
  monitor: () => `${box(52, 24, 136, 72, 'MONITOR')}${line(120, 96, 120, 110)}${line(94, 112, 146, 112)}${text(76, 64, 'programa / preview', 11)}`,
  switcher: () => `${box(84, 26, 78, 68, 'SWITCHER')}${['C1', 'C2', 'C3'].map((t, i) => box(10, 22 + i * 26, 48, 20, t)).join('')}${arrow(58, 84, 60)}${arrow(162, 184, 60)}${text(180, 64, 'PGM', 11)}`,
  capture: () => `${box(14, 32, 54, 48, 'HDMI')}${arrow(68, 96, 56)}${box(96, 26, 54, 60, 'CAPTURA')}${arrow(150, 178, 56)}${box(178, 32, 48, 48, 'USB')}`,
  mic: () => `${box(94, 16, 52, 60, 'MIC')}<circle cx="120" cy="30" r="16" fill="currentColor" opacity=".45"/>${line(120, 76, 120, 100)}${arrow(120, 120, 108, '#8d96a3')}${text(136, 96, 'XLR → mesa', 11)}`,
  interface: () => `${box(82, 26, 84, 66, 'INTERFACE')}${['XLR 1', 'XLR 2'].map((t, i) => box(12, 30 + i * 30, 52, 22, t)).join('')}${arrow(64, 82, 52)}${arrow(166, 192, 66)}${text(186, 70, 'USB', 11)}`,
  mixer: () => `${box(70, 22, 108, 78, 'MESA DE SOM')}${['1', '2', '3', '4'].map((t, i) => `<circle cx="${86 + i * 24}" cy="48" r="7" fill="none" stroke="currentColor" stroke-width="2"/><text x="${86 + i * 24}" y="52" text-anchor="middle" fill="#e9ecf1" font-size="10">${t}</text>`).join('')}${line(74, 74, 174, 74)}${text(78, 92, 'master', 11)}${text(176, 92, 'aux', 11)}`,
  converter: () => `${box(10, 32, 48, 48, 'SDI')}${arrow(58, 88, 56)}${box(88, 26, 68, 60, 'CONVERSOR')}${arrow(156, 188, 56)}${box(188, 32, 44, 48, 'HDMI')}${text(96, 104, 'entrada → saída', 11)}`,
  encoder: () => `${box(10, 32, 50, 48, 'PGM')}${arrow(60, 92, 56)}${box(92, 26, 66, 60, 'ENCODER')}${arrow(158, 186, 56)}${box(186, 30, 50, 52, 'RED')}${text(94, 104, 'stream na internet', 11)}`,
  switch: () => `${box(86, 22, 68, 76, 'SWITCH')}${['PC', 'ENC', 'CAM'].map((t, i) => box(10, 20 + i * 28, 50, 20, t)).join('')}${arrow(60, 86, 52)}${arrow(154, 182, 66)}${text(178, 70, 'NET', 11)}`,
  cable: () => `${arrow(24, 212, 60, '#ffb21e')}${text(24, 40, 'saída')}${text(190, 88, 'entrada')}`,
  flow: () => `${['FONTE', 'CAPTURA', 'CORTE', 'NET'].map((t, i) => box(6 + i * 60, 36, 50, 48, t)).join('')}${[66, 126, 186].map((x) => arrow(x - 10, x + 4, 60)).join('')}`,
  power: () => `${box(16, 32, 64, 52, 'TOMADA')}${arrow(80, 152, 58, '#ffb21e')}${box(152, 32, 72, 52, 'EQUIPO')}${text(76, 102, 'AC: saída → entrada obrigatória', 11)}`,
  internet: () => `${box(18, 34, 58, 50, 'HOUSE MIX')}${arrow(76, 156, 59, '#2fcf63')}${box(156, 30, 70, 58, 'INTERNET')}${text(76, 104, 'RJ45 até o ponto do local', 11)}`,
  ports: () => `${box(24, 24, 84, 72, 'ENTRADAS')}${box(132, 24, 84, 72, 'SAÍDAS')}${arrow(108, 132, 60)}${text(36, 112, 'in', 11)}${text(162, 112, 'out', 11)}`,
  lens: () => `<circle cx="120" cy="60" r="42" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="120" cy="60" r="24" fill="currentColor" opacity=".35"/><circle cx="120" cy="60" r="10" fill="#0d0f12" stroke="currentColor" stroke-width="2"/>`
};

const drawSvg = (kind) => {
  const safe = DRAW_TYPES.includes(kind) ? kind : 'ports';
  return `<svg viewBox="0 0 240 120" role="img" aria-label="Desenho esquemático: ${esc(safe)}">${DRAWS[safe]()}</svg>`;
};

/* ---------- render ---------- */
function paint(modal, goTo) {
  const entry = current;
  if (!entry || !modal) return;
  const total = entry.frames.length;
  index = Math.max(0, Math.min(total - 1, typeof goTo === 'number' ? goTo : index));
  const frame = entry.frames[index];
  document.getElementById('oslTitle').textContent = `Slides · ${entry.name}`;
  document.getElementById('oslNumber').textContent = `Quadro ${index + 1} de ${total}`;
  document.getElementById('oslFrameTitle').textContent = frame.title;
  document.getElementById('oslFrameText').textContent = frame.text;
  document.getElementById('oslDraw').innerHTML = drawSvg(frame.draw);
  document.getElementById('oslProgress').textContent = `${index + 1}/${total}`;
  document.getElementById('oslPrev').disabled = index === 0;
  document.getElementById('oslNext').disabled = index === total - 1;
  document.getElementById('oslDots').innerHTML = entry.frames.map((_, i) =>
    `<button type="button" data-frame="${i}" aria-current="${i === index}" aria-label="Ir para o quadro ${i + 1}">${i + 1}</button>`).join('');
  document.getElementById('oslVideo').hidden = entry.video !== null;
}

function bind(modal) {
  document.getElementById('oslClose').onclick = closeSlides;
  document.getElementById('oslPrev').onclick = () => paint(modal, index - 1);
  document.getElementById('oslNext').onclick = () => paint(modal, index + 1);
  document.getElementById('oslDots').onclick = (e) => {
    const b = e.target.closest('[data-frame]');
    if (b) paint(modal, Number(b.dataset.frame));
  };
}

function onKeydown(e) {
  const modal = document.getElementById(MODAL_ID);
  if (!modal || !modal.classList.contains('show')) return;
  if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeSlides(); return; }
  if (e.key === 'ArrowRight' && index < (current?.frames.length || 1) - 1) { e.preventDefault(); paint(modal, index + 1); return; }
  if (e.key === 'ArrowLeft' && index > 0) { e.preventDefault(); paint(modal, index - 1); return; }
  if (e.key !== 'Tab') return;
  const focusable = [...modal.querySelectorAll('button:not([disabled])')];
  if (!focusable.length) return;
  const first = focusable[0], last = focusable[focusable.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}

export function openSlides(options = {}) {
  const modal = ensure();
  if (!modal) return;
  const opts = typeof options === 'string' ? { key: options } : options;
  const key = slideKeyFor(opts.key || opts.type || opts.id, opts.catalog || null) || 'camera';
  const entry = SLIDES[key];
  if (!entry) return;
  lastFocus = document.activeElement;
  current = entry;
  index = 0;
  paint(modal, 0);
  bind(modal);
  modal.classList.add('show');
  modal.scrollTop = 0;
  document.getElementById('oslSheet').focus({ preventScroll: true });
}

export function closeSlides() {
  const modal = document.getElementById(MODAL_ID);
  if (!modal || !modal.classList.contains('show')) return;
  modal.classList.remove('show');
  current = null;
  if (lastFocus?.isConnected && typeof lastFocus.focus === 'function') {
    try { lastFocus.focus(); } catch {}
  }
  lastFocus = null;
}

export const slidesOpen = () => !!document.getElementById(MODAL_ID)?.classList.contains('show');

// Gancho de inspeção/QA: expõe apenas leitura, nunca modifica o estado do jogo.
if (typeof window !== 'undefined') {
  window.OnAirSlides = {
    keys: () => SLIDE_KEYS.slice(),
    current: () => current?.id || null,
    frames: () => (current?.frames || []).map((f) => ({ ...f })),
    index: () => index,
    isOpen: slidesOpen,
    open: openSlides,
    close: closeSlides
  };
}
