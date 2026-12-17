// Tutorial A1–A8: instrutor contextual na bancada oficial.
// Funciona com ou sem o hub de formação (#56), sem duplicar launchers quando o hub existe.
import { TUTORIAL, tutorialText, tutorialStepById, tutorialNext, stepDone, freshTutorialState } from '../data/tutorial.js';
import { icon } from './icons.js';
import { t, lang } from '../i18n/i18n.js';

const STYLE_ID = 'onair-tutorial-style';
const STYLE = `#bTutorial{white-space:nowrap}
#onair-tutorial{position:fixed;z-index:58;left:14px;top:72px;width:min(360px,calc(100vw - 28px));
max-height:78vh;overflow:auto;background:#171d26f6;border:1px solid #6b5520;border-radius:12px;padding:14px;
box-shadow:0 14px 40px #0008;color:#e9ecf1;font:500 14px "Barlow",sans-serif}
#onair-tutorial h3{margin:0 0 4px;font:700 20px "Barlow Condensed",sans-serif;color:#f4d58d}
#onair-tutorial .tut-step{color:var(--mute);font-size:12px}
#onair-tutorial .tut-why{margin:8px 0;color:#c7cfda}
#onair-tutorial .tut-wire{font:600 13px ui-monospace,monospace;color:#9ecbff;background:#111821;padding:7px;border-radius:7px}
#onair-tutorial .tut-ok{color:#8fe0ab;margin:8px 0}
#onair-tutorial .acts{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}
#onair-tutorial button{min-height:40px;padding:8px 12px;border-radius:8px;border:1px solid #46515e;background:#222c38;color:#e9ecf1;cursor:pointer}
#onair-tutorial button.go{background:var(--amb);color:#231700;border-color:var(--amb)}
.dev.tut-hi,.port.tut-hi{outline:3px solid #ffb21e;outline-offset:2px;animation:tutPulse 1.2s ease-in-out infinite}
@keyframes tutPulse{50%{outline-color:#ffb21e55}}`;
const doc = globalThis.document;
if (doc && !doc.getElementById(STYLE_ID)) {
  const s = doc.createElement('style'); s.id = STYLE_ID; s.textContent = STYLE; doc.head.appendChild(s);
}

const KEY = 'onair-tutorial-v1';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const txt = (v) => tutorialText(v, lang());
const load = () => { try { const p = JSON.parse(localStorage.getItem(KEY)); return p && typeof p === 'object' ? p : { step: 0, done: false }; } catch { return { step: 0, done: false }; } };
const save = (p) => { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch {} };

let panel = null, current = null, campaign = null, watching = null;

function clearHighlights() {
  doc.querySelectorAll('.tut-hi').forEach((el) => el.classList.remove('tut-hi'));
}
function highlight(step) {
  clearHighlights();
  if (!step) return;
  for (const ref of [step.from, step.to]) {
    doc.querySelector(`.dev[data-uid="${CSS.escape(ref.uid)}"]`)?.classList.add('tut-hi');
    doc.querySelector(`.port[data-uid="${CSS.escape(ref.uid)}"][data-port="${CSS.escape(ref.port)}"]`)?.classList.add('tut-hi');
  }
}
function stateOf() {
  let result = null;
  globalThis.dispatchEvent(new CustomEvent('onair:tutorial:state', { detail: { callback: (s) => { result = s; } } }));
  return result;
}

function render() {
  if (!panel || !current) return;
  const p = load();
  const done = p.done && p.step >= TUTORIAL.length;
  panel.innerHTML = `<h3>${esc(txt(current.title))}</h3>
    <div class="tut-step">${t('tutorial.step', { n: Math.min(p.step + 1, TUTORIAL.length), total: TUTORIAL.length })}</div>
    <p>${esc(txt(current.goal))}</p>
    <p class="tut-why">${esc(txt(current.hint))}</p>
    <div class="tut-wire">${esc(current.from.uid)}:${esc(current.from.port)} → ${esc(current.to.uid)}:${esc(current.to.port)}</div>
    <div class="tut-ok" id="tutStatus"></div>
    <div class="acts"><button class="go" id="tutCheck" type="button">${t('tutorial.check')}</button>
    <button id="tutNext" type="button">${t('tutorial.next')}</button>
    <button id="tutExit" type="button">${t('tutorial.exit')}</button></div>
    ${done ? `<p class="tut-ok">${t('tutorial.finished')}</p>` : ''}`;
  doc.getElementById('tutCheck').onclick = check;
  doc.getElementById('tutNext').onclick = advance;
  doc.getElementById('tutExit').onclick = exit;
  highlight(current);
  check();
}
function check() {
  const status = doc.getElementById('tutStatus'); if (!status || !current) return;
  const ok = stepDone(stateOf(), current);
  status.textContent = ok ? t('tutorial.ok') : t('tutorial.waiting');
  status.style.color = ok ? '#8fe0ab' : '#f4d58d';
  if (ok) {
    const p = load(); p.done = true; p.step = Math.max(p.step, TUTORIAL.indexOf(current) + 1); save(p);
  }
  return ok;
}
function advance() {
  const p = load();
  const next = tutorialNext(current.id) || (p.step >= TUTORIAL.length ? null : tutorialStepById(TUTORIAL[Math.min(p.step, TUTORIAL.length - 1)].id));
  if (!next) { render(); return; }
  current = next; save({ step: TUTORIAL.indexOf(next), done: false }); render();
}
function open() {
  if (panel) { panel.remove(); panel = null; clearHighlights(); return; }
  if (campaign === null) {
    globalThis.dispatchEvent(new CustomEvent('onair:tutorial:start', { detail: { state: freshTutorialState() } }));
    campaign = true;
  }
  const p = load();
  current = tutorialStepById(TUTORIAL[Math.min(p.step, TUTORIAL.length - 1)].id);
  panel = doc.createElement('div'); panel.id = 'onair-tutorial'; panel.setAttribute('role', 'dialog'); doc.body.appendChild(panel);
  if (!watching) {
    watching = setInterval(() => { if (panel && current) check(); }, 700);
  }
  render();
}
function close() { if (panel) open(); }
function exit() {
  clearHighlights();
  if (watching) { clearInterval(watching); watching = null; }
  panel?.remove(); panel = null; current = null;
  globalThis.dispatchEvent(new CustomEvent('onair:tutorial:exit'));
  campaign = null;
}

function boot() {
  const hub = globalThis.onairFormationHub;
  if (hub && typeof hub.register === 'function') {
    hub.register({ id: 'tutorial', label: () => t('tutorial.open'), desc: () => t('tutorial.desc'), open, available: () => true });
  } else if (!doc.getElementById('bTutorial')) {
    const b = doc.createElement('button'); b.id = 'bTutorial'; b.type = 'button'; b.className = 'btn';
    b.title = t('tutorial.open'); b.setAttribute('aria-label', t('tutorial.open'));
    b.innerHTML = `<span class="ic" aria-hidden="true">${icon('academy', 18)}</span><span class="lbl">${t('tutorial.short')}</span>`;
    b.addEventListener('click', open); doc.querySelector('.top')?.appendChild(b);
  }
}

globalThis.onairTutorial = { open, close, exit, load, render };
if (doc) {
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', boot); else boot();
}
export { open, close, exit };
