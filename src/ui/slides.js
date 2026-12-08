// Lightweight training slides UI. Self-contained: creates its own modal and launcher,
// and registers with the formation hub when one is available. No index.html edits.
import { SLIDES, SLIDE_KEYS, DRAW_TYPES, slideKeyFor } from '../data/slides.js';
import { T, slideText, currentLang } from '../data/slides-i18n.js';

const MODAL_ID = 'onair-slides';
const STYLE_ID = 'onair-slides-style';
const LAUNCHER_ID = 'bSlides';
const MODULE_ID = 'slides';
let index = 0;
let current = null;
let lastFocus = null;
let registered = false;

const doc = typeof document !== 'undefined' ? document : null;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const CSS = `
#${MODAL_ID}{z-index:33;background:#000d}
#${MODAL_ID} .osl-sheet{max-width:760px;padding:20px;outline:none}
#${LAUNCHER_ID}{white-space:nowrap}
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

function ensureStyle() {
  if (!doc || doc.getElementById(STYLE_ID)) return;
  const style = doc.createElement('style');
  style.id = STYLE_ID;
  style.textContent = CSS;
  doc.head.appendChild(style);
}

function ensure() {
  if (!doc) return null;
  ensureStyle();
  let modal = doc.getElementById(MODAL_ID);
  if (!modal) {
    modal = doc.createElement('div');
    modal.className = 'modal';
    modal.id = MODAL_ID;
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'oslTitle');
    modal.innerHTML = `<div class="sheet osl-sheet" id="oslSheet" tabindex="-1">
      <header class="osl-head"><div><p class="cl" data-t="eyebrow">${T('eyebrow')}</p><h2 id="oslTitle">${T('slides')}</h2></div><button class="btn" id="oslClose" type="button" data-t="close">${T('close')}</button></header>
      <p class="osl-note" data-t="note">${T('note')}</p>
      <div class="osl-canvas"><div id="oslDraw"></div><div><span class="osl-number" id="oslNumber"></span><h3 id="oslFrameTitle"></h3><p id="oslFrameText"></p></div></div>
      <div class="osl-nav"><button class="btn" id="oslPrev" type="button" data-t="prev">${T('prev')}</button><button class="btn go" id="oslNext" type="button" data-t="next">${T('next')}</button><span class="osl-progress" id="oslProgress"></span></div>
      <div class="osl-dots" id="oslDots" role="group" aria-label="${T('dotsAria')}"></div>
      <p class="osl-video" id="oslVideo" data-t="video">${T('video')}</p>
    </div>`;
    doc.body.appendChild(modal);
    modal.addEventListener('click', (e) => { if (e.target === modal) closeSlides(); });
  }
  return modal;
}

/* ---------- deterministic SVG drawings (no external assets) ---------- */
const box = (x, y, w, h, label, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="7" fill="#1e2229" stroke="currentColor" stroke-width="2" ${extra}/><text x="${x + w / 2}" y="${y + h / 2 + 5}" text-anchor="middle" fill="#e9ecf1" font-family="Barlow,sans-serif" font-size="13">${esc(label)}</text>`;
const line = (x1, y1, x2, y2, color = 'currentColor', dash = '') => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="3" stroke-linecap="round" ${dash}/>`;
const arrow = (x1, x2, y, color = 'currentColor') => line(x1, y, x2, y, color) + `<path d="M${x2 - 10} ${y - 6}L${x2} ${y}L${x2 - 10} ${y + 6}" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round"/>`;
const label = (x, y, s, size = 12) => `<text x="${x}" y="${y}" fill="#8d96a3" font-family="Barlow,sans-serif" font-size="${size}">${esc(s)}</text>`;

const DRAWS = {
  camera: (lang) => `${box(62, 34, 88, 52, T('camera', lang))}<circle cx="178" cy="60" r="18" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="178" cy="60" r="8" fill="currentColor" opacity=".55"/>${arrow(150, 164, 60)}`,
  tripod: (lang) => `${box(96, 18, 52, 26, T('camera', lang))}${line(122, 44, 122, 68)}${line(122, 68, 82, 108)}${line(122, 68, 162, 108)}${line(122, 68, 122, 110)}${label(10, 116, T('noSignal', lang))}`,
  monitor: (lang) => `${box(52, 24, 136, 72, T('monitor', lang))}${line(120, 96, 120, 110)}${line(94, 112, 146, 112)}${label(76, 64, T('programPreview', lang), 11)}`,
  switcher: (lang) => `${box(84, 26, 78, 68, T('switcher', lang))}${['C1', 'C2', 'C3'].map((t, i) => box(10, 22 + i * 26, 48, 20, t)).join('')}${arrow(58, 84, 60)}${arrow(162, 184, 60)}${label(180, 64, T('pgm', lang), 11)}`,
  capture: (lang) => `${box(14, 32, 54, 48, T('hdmi', lang))}${arrow(68, 96, 56)}${box(96, 26, 54, 60, T('capture', lang))}${arrow(150, 178, 56)}${box(178, 32, 48, 48, T('usb', lang))}`,
  mic: (lang) => `${box(94, 16, 52, 60, T('mic', lang))}<circle cx="120" cy="30" r="16" fill="currentColor" opacity=".45"/>${line(120, 76, 120, 100)}${arrow(120, 120, 108, '#8d96a3')}${label(136, 96, T('micToMixer', lang), 11)}`,
  interface: (lang) => `${box(82, 26, 84, 66, T('interface', lang))}${['XLR 1', 'XLR 2'].map((t, i) => box(12, 30 + i * 30, 52, 22, t)).join('')}${arrow(64, 82, 52)}${arrow(166, 192, 66)}${label(186, 70, T('usb', lang), 11)}`,
  mixer: (lang) => `${box(70, 22, 108, 78, T('mixer', lang))}${['1', '2', '3', '4'].map((t, i) => `<circle cx="${86 + i * 24}" cy="48" r="7" fill="none" stroke="currentColor" stroke-width="2"/><text x="${86 + i * 24}" y="52" text-anchor="middle" fill="#e9ecf1" font-size="10">${t}</text>`).join('')}${line(74, 74, 174, 74)}${label(78, 92, T('master', lang), 11)}${label(176, 92, T('aux', lang), 11)}`,
  converter: (lang) => `${box(10, 32, 48, 48, T('sdi', lang))}${arrow(58, 88, 56)}${box(88, 26, 68, 60, T('converter', lang))}${arrow(156, 188, 56)}${box(188, 32, 44, 48, T('hdmi', lang))}${label(96, 104, T('inToOut', lang), 11)}`,
  encoder: (lang) => `${box(10, 32, 50, 48, T('pgm', lang))}${arrow(60, 92, 56)}${box(92, 26, 66, 60, T('encoder', lang))}${arrow(158, 186, 56)}${box(186, 30, 50, 52, T('red', lang))}${label(94, 104, T('stream', lang), 11)}`,
  switch: (lang) => `${box(86, 22, 68, 76, T('networkSwitch', lang))}${['PC', 'ENC', 'CAM'].map((t, i) => box(10, 20 + i * 28, 50, 20, t)).join('')}${arrow(60, 86, 52)}${arrow(154, 182, 66)}${label(178, 70, T('net', lang), 11)}`,
  cable: (lang) => `${arrow(24, 212, 60, '#ffb21e')}${label(24, 40, T('output', lang))}${label(190, 88, T('input', lang))}`,
  flow: (lang) => `${[T('source', lang), T('capture', lang), T('cut', lang), T('net', lang)].map((t, i) => box(6 + i * 60, 36, 50, 48, t)).join('')}${[66, 126, 186].map((x) => arrow(x - 10, x + 4, 60)).join('')}`,
  power: (lang) => `${box(16, 32, 64, 52, T('outlet', lang))}${arrow(80, 152, 58, '#ffb21e')}${box(152, 32, 72, 52, T('device', lang))}${label(76, 102, T('ac', lang), 11)}`,
  internet: (lang) => `${box(18, 34, 58, 50, 'HOUSE MIX')}${arrow(76, 156, 59, '#2fcf63')}${box(156, 30, 70, 58, 'INTERNET')}${label(76, 104, T('rj45', lang), 11)}`,
  ports: (lang) => `${box(24, 24, 84, 72, T('inputs', lang))}${box(132, 24, 84, 72, T('outputs', lang))}${arrow(108, 132, 60)}${label(36, 112, T('in', lang), 11)}${label(162, 112, T('out', lang), 11)}`,
  lens: () => `<circle cx="120" cy="60" r="42" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="120" cy="60" r="24" fill="currentColor" opacity=".35"/><circle cx="120" cy="60" r="10" fill="#0d0f12" stroke="currentColor" stroke-width="2"/>`
};

const drawSvg = (kind, lang) => {
  const safe = DRAW_TYPES.includes(kind) ? kind : 'ports';
  return `<svg viewBox="0 0 240 120" role="img" aria-label="${esc(T('drawAria', lang, { kind: safe }))}">${DRAWS[safe](lang)}</svg>`;
};

/* ---------- render ---------- */
function paint(modal, goTo, lang = currentLang()) {
  const entry = current;
  if (!entry || !modal) return;
  const total = entry.frames.length;
  index = Math.max(0, Math.min(total - 1, typeof goTo === 'number' ? goTo : index));
  const frame = entry.frames[index];
  doc.getElementById('oslTitle').textContent = T('title', lang, { name: slideText(entry.name, lang) });
  doc.getElementById('oslNumber').textContent = T('frame', lang, { n: index + 1, total });
  doc.getElementById('oslFrameTitle').textContent = slideText(frame.title, lang);
  doc.getElementById('oslFrameText').textContent = slideText(frame.text, lang);
  doc.getElementById('oslDraw').innerHTML = drawSvg(frame.draw, lang);
  doc.getElementById('oslProgress').textContent = `${index + 1}/${total}`;
  doc.getElementById('oslPrev').disabled = index === 0;
  doc.getElementById('oslNext').disabled = index === total - 1;
  doc.getElementById('oslDots').innerHTML = entry.frames.map((_, i) =>
    `<button type="button" data-frame="${i}" aria-current="${i === index}" aria-label="${esc(T('frameAria', lang, { n: i + 1 }))}">${i + 1}</button>`).join('');
  doc.getElementById('oslVideo').hidden = entry.video !== null;
}

function bind(modal) {
  doc.getElementById('oslClose').onclick = closeSlides;
  doc.getElementById('oslPrev').onclick = () => paint(modal, index - 1);
  doc.getElementById('oslNext').onclick = () => paint(modal, index + 1);
  doc.getElementById('oslDots').onclick = (e) => {
    const b = e.target.closest('[data-frame]');
    if (b) paint(modal, Number(b.dataset.frame));
  };
}

function onKeydown(e) {
  const modal = doc?.getElementById(MODAL_ID);
  if (!modal || !modal.classList.contains('show')) return;
  if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeSlides(); return; }
  if (e.key === 'ArrowRight' && index < (current?.frames.length || 1) - 1) { e.preventDefault(); paint(modal, index + 1); return; }
  if (e.key === 'ArrowLeft' && index > 0) { e.preventDefault(); paint(modal, index - 1); return; }
  if (e.key !== 'Tab') return;
  const focusable = [...modal.querySelectorAll('button:not([disabled])')];
  if (!focusable.length) return;
  const first = focusable[0], last = focusable[focusable.length - 1];
  if (e.shiftKey && doc.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && doc.activeElement === last) { e.preventDefault(); first.focus(); }
}

export function openSlides(options = {}) {
  const modal = ensure();
  if (!modal) return false;
  const opts = typeof options === 'string' ? { key: options } : options;
  const key = slideKeyFor(opts.key || opts.type || opts.id, opts.catalog || null) || 'camera';
  const entry = SLIDES[key];
  if (!entry) return false;
  lastFocus = doc.activeElement;
  current = entry;
  index = 0;
  paint(modal, 0);
  bind(modal);
  modal.classList.add('show');
  modal.scrollTop = 0;
  doc.getElementById('oslSheet').focus({ preventScroll: true });
  return true;
}

export function closeSlides() {
  const modal = doc?.getElementById(MODAL_ID);
  if (!modal || !modal.classList.contains('show')) return;
  modal.classList.remove('show');
  current = null;
  if (lastFocus?.isConnected && typeof lastFocus.focus === 'function') {
    try { lastFocus.focus(); } catch {}
  }
  lastFocus = null;
}

export const slidesOpen = () => !!doc?.getElementById(MODAL_ID)?.classList.contains('show');

/* ---------- hub registration and standalone launcher ---------- */
const moduleEntry = {
  id: MODULE_ID,
  label: () => T('moduleLabel'),
  desc: () => T('moduleDesc'),
  open: () => openSlides(),
  available: () => !!doc
};

function removeLauncher() {
  doc?.getElementById(LAUNCHER_ID)?.remove();
}

function installLauncher() {
  if (registered || !doc || doc.getElementById(LAUNCHER_ID)) return;
  const button = doc.createElement('button');
  button.id = LAUNCHER_ID;
  button.type = 'button';
  button.className = 'btn';
  button.textContent = T('slides');
  button.title = T('launcherTitle');
  button.setAttribute('aria-label', T('launcherTitle'));
  button.addEventListener('click', (e) => { e.stopPropagation(); openSlides(); });
  (doc.querySelector('.top') || doc.body).appendChild(button);
}

function ensureRegistry() {
  if (!Array.isArray(globalThis.onairFormationModules)) globalThis.onairFormationModules = [];
  const list = globalThis.onairFormationModules;
  if (!list.some((m) => m && m.id === MODULE_ID)) list.push(moduleEntry);
  return list;
}

function registerModule() {
  if (registered) return true;
  const hub = globalThis.onairFormationHub;
  try {
    if (hub && typeof hub.register === 'function') {
      hub.register(moduleEntry);
      registered = true;
      removeLauncher();
      return true;
    }
  } catch {}
  // No hub yet: keep the standalone launcher, but publish the module so a later hub discovers it.
  ensureRegistry();
  return false;
}

function localize() {
  const modal = doc?.getElementById(MODAL_ID);
  if (modal) {
    const lang = currentLang();
    modal.querySelectorAll('[data-t]').forEach((el) => { el.textContent = T(el.dataset.t, lang); });
    doc.getElementById('oslDots').setAttribute('aria-label', T('dotsAria', lang));
    if (current) paint(modal, index, lang);
  }
  const button = doc?.getElementById(LAUNCHER_ID);
  if (button) {
    button.textContent = T('slides');
    button.title = T('launcherTitle');
    button.setAttribute('aria-label', T('launcherTitle'));
  }
}

function boot() {
  if (!registerModule()) installLauncher();
  localize();
}

if (doc) {
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', boot);
  else boot();
} else {
  registerModule();
}
doc?.addEventListener('keydown', onKeydown);
globalThis.addEventListener?.('onair:formation-hub', registerModule);
globalThis.addEventListener?.('onair:lang', localize);
globalThis.addEventListener?.('onair:langchange', localize);

// QA hook: read-only inspection plus explicit open/close. Never touches game state.
if (typeof window !== 'undefined') {
  window.OnAirSlides = {
    keys: () => SLIDE_KEYS.slice(),
    current: () => current?.id || null,
    frames: () => (current?.frames || []).map((f) => ({ ...f })),
    index: () => index,
    isOpen: slidesOpen,
    open: openSlides,
    close: closeSlides,
    translate: (v, lang) => slideText(v, lang),
    registration: () => ({ id: MODULE_ID, registered, launcher: !!doc?.getElementById(LAUNCHER_ID), inRegistry: (globalThis.onairFormationModules || []).some((m) => m?.id === MODULE_ID) })
  };
}
