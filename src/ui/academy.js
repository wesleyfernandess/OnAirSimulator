// Academia: exercícios guiados na bancada oficial, com progresso local.
// Módulo autocontido: injeta seu botão, modal e painel de prática sem editar index.html.
import { ACADEMY, exerciseById, freshAcademyState, evaluateAcademy, nextExercise } from '../data/academy.js';
import { academyText } from '../data/academy-i18n.js';
import { icon } from './icons.js';
import { t, tx, lang } from '../i18n/i18n.js';

const STYLE_ID = 'onair-academy-style';
const STYLE = `#bAcademy{white-space:nowrap}
#academy .ac-card{border:1px solid var(--line);border-radius:10px;padding:12px;margin:8px 0;background:var(--card)}
#academy .ac-card.done{border-color:#2c6b45}#academy .ac-card.cur{border-color:var(--amb)}
#academy .ac-k{display:flex;gap:10px;align-items:center;color:var(--mute);font-size:12px}
#academy .ac-tag{display:inline-flex;align-items:center;gap:3px;color:#7fe0a0}
#academy .ac-steps{margin:8px 0 0 18px;color:#c7cfda;font-size:13px}
#academy .ac-progress{height:8px;border-radius:999px;background:#2b3139;overflow:hidden;margin:10px 0}
#academy .ac-progress i{display:block;height:100%;background:var(--grn)}
#academy .ac-reqs{list-style:none;padding:0;margin:10px 0}
#academy .ac-reqs li{padding:6px 8px;border-radius:7px;background:#1c2632;margin:5px 0;font-size:13px}
#academy .ac-reqs li.ok{color:#8fe0ab}#academy .ac-reqs li.bad{color:#ffb4ae}
#onair-academy-panel{position:fixed;z-index:55;right:16px;top:72px;width:min(340px,calc(100vw - 32px));
max-height:75vh;overflow:auto;background:#171d26f2;border:1px solid #46515e;border-radius:12px;padding:14px;
box-shadow:0 14px 40px #0008;color:#e9ecf1;font:500 14px "Barlow",sans-serif}
#onair-academy-panel h3{margin:0 0 6px;font:700 20px "Barlow Condensed",sans-serif;color:#f4d58d}
#onair-academy-panel ol{margin:6px 0 10px 18px}#onair-academy-panel .acts{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}
#onair-academy-panel .btn{min-height:40px;padding:8px 12px;border-radius:8px;border:1px solid #46515e;background:#222c38;color:#e9ecf1;cursor:pointer}
#onair-academy-panel .btn.go{background:var(--amb);color:#231700;border-color:var(--amb)}`;
const doc = globalThis.document;
if (doc && !doc.getElementById(STYLE_ID)) {
  const s = doc.createElement('style'); s.id = STYLE_ID; s.textContent = STYLE; doc.head.appendChild(s);
}

const KEY = 'onair-academia-v1';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const empty = () => ({ version: 1, completed: {}, attempts: {} });
const at = (v) => academyText(v, lang());

function validProgress(raw) {
  if (!raw || typeof raw !== 'object') return empty();
  return {
    version: 1,
    completed: raw.completed && typeof raw.completed === 'object' ? { ...raw.completed } : {},
    attempts: raw.attempts && typeof raw.attempts === 'object' ? { ...raw.attempts } : {},
  };
}
export function loadProgress() {
  try { return validProgress(JSON.parse(localStorage.getItem(KEY))); } catch { return empty(); }
}
export function saveProgress(p) {
  try { localStorage.setItem(KEY, JSON.stringify(validProgress(p))); } catch {}
}
export function recordAttempt(id) {
  const p = loadProgress(); p.attempts[id] = (p.attempts[id] || 0) + 1; saveProgress(p); return p;
}
export function recordSuccess(id) {
  const p = loadProgress(); p.completed[id] = { at: new Date().toISOString() }; saveProgress(p); return p;
}
export const isCompleted = (p, id) => !!p?.completed?.[id];
export const doneCount = (p) => ACADEMY.filter((e) => isCompleted(p, e.id)).length;

let modal = null, body = null, panel = null, current = null;

function ensureModal() {
  if (modal) return modal;
  modal = doc.createElement('div'); modal.className = 'modal'; modal.id = 'academy';
  modal.setAttribute('role', 'dialog'); modal.setAttribute('aria-modal', 'true');
  modal.innerHTML = '<div class="sheet" id="academyBody"></div>';
  doc.body.appendChild(modal); body = doc.getElementById('academyBody');
  modal.addEventListener('click', (e) => { if (e.target === modal) closeAcademy(); });
  return modal;
}
function ensureButton() {
  if (doc.getElementById('bAcademy')) return;
  const b = doc.createElement('button'); b.id = 'bAcademy'; b.type = 'button'; b.className = 'btn';
  b.title = t('academy.open'); b.setAttribute('aria-label', t('academy.open'));
  b.innerHTML = `<span class="ic" aria-hidden="true">${icon('academy', 18)}</span><span class="lbl">${t('academy.short')}</span>`;
  b.addEventListener('click', () => openAcademy());
  doc.querySelector('.top')?.appendChild(b);
}

function card(e, n, progress, currentId) {
  const done = isCompleted(progress, e.id), cur = e.id === currentId;
  const attempts = progress.attempts?.[e.id] || 0;
  const status = done ? t('academy.done') : cur ? t('academy.inProgress') : attempts ? t('academy.attempted', { n: attempts }) : t('academy.new');
  const action = done ? t('academy.repeat') : cur ? t('academy.continue') : t('academy.practice');
  return `<li class="ac-card${done ? ' done' : ''}${cur ? ' cur' : ''}">
    <div class="ac-k"><span>${t('academy.exercise', { n })}</span><span>${esc(e.minutes)} ${t('academy.minutes')}</span>${done ? `<span class="ac-tag ok">${icon('check', 15)}${t('academy.done')}</span>` : ''}</div>
    <h3>${esc(at(e.title))}</h3><p>${esc(at(e.goal))}</p>
    <ol class="ac-steps">${(e.steps || []).map((s) => `<li>${esc(at(s))}</li>`).join('')}</ol>
    <div class="ac-meta"><span>${esc(status)}</span><button class="btn go" type="button" data-start="${esc(e.id)}" aria-label="${esc(action)}: ${esc(at(e.title))}">${esc(action)}</button></div>
  </li>`;
}

function shell(progress, currentId) {
  const done = doneCount(progress), pct = ACADEMY.length ? (done / ACADEMY.length) * 100 : 0;
  return `<div class="ac-head"><div><p class="cl">${t('academy.training')}</p><h2 id="aT">${t('academy.title')}</h2></div>
    <button class="btn" id="aClose" type="button">${t('academy.close')}</button></div>
    <p class="small muted ac-note">${t('academy.note')}</p>
    <div class="ac-progress"><div class="bar" role="progressbar" aria-label="${t('academy.progress')}" aria-valuemin="0" aria-valuemax="${ACADEMY.length}" aria-valuenow="${done}"><i style="width:${pct}%"></i></div></div>
    <ul class="ac-list">${ACADEMY.map((e, i) => card(e, i + 1, progress, currentId)).join('')}</ul>
    <div class="acts ac-foot"><button class="btn go" id="aClose2" type="button">${t('academy.close')}</button></div>`;
}

export function openAcademy({ currentId = null } = {}) {
  ensureModal(); ensureButton();
  body.innerHTML = shell(loadProgress(), currentId);
  doc.getElementById('aClose').onclick = closeAcademy;
  doc.getElementById('aClose2').onclick = closeAcademy;
  body.querySelectorAll('[data-start]').forEach((b) => {
    b.onclick = () => { const ex = exerciseById(b.dataset.start); if (ex) start(ex); };
  });
  modal.scrollTop = 0; modal.classList.add('show');
  body.querySelector('[data-start]')?.focus({ preventScroll: true });
}
export function closeAcademy() {
  modal?.classList.remove('show');
  doc.getElementById('bAcademy')?.focus({ preventScroll: true });
}
export const academyOpen = () => !!modal?.classList.contains('show');

function start(ex) {
  current = ex;
  recordAttempt(ex.id);
  globalThis.dispatchEvent(new CustomEvent('onair:academy:start', { detail: { exercise: ex } }));
  closeAcademy();
  showPanel();
}

function showPanel(result = null) {
  if (!current) return;
  if (!panel) { panel = doc.createElement('div'); panel.id = 'onair-academy-panel'; doc.body.appendChild(panel); }
  const reqs = result?.reqs || [];
  panel.innerHTML = `<h3>${esc(at(current.title))}</h3>
    <p>${esc(at(current.goal))}</p>
    <ol>${(current.steps || []).map((s) => `<li>${esc(at(s))}</li>`).join('')}</ol>
    <p class="small muted">${esc(at(current.hint))}</p>
    ${result ? `<ul class="ac-reqs">${reqs.map((r) => `<li class="${r.ok ? 'ok' : 'bad'}">${r.ok ? '✓' : '○'} ${esc(at(r.label))}${r.ok ? '' : `<br><small>${esc(at(r.hint))}</small>`}</li>`).join('')}</ul>` : ''}
    ${result?.allOk ? `<p class="ok">${t('academy.completed')}</p>` : ''}
    <div class="acts"><button class="btn go" id="acCheck" type="button">${t('academy.check')}</button>
    <button class="btn" id="acNext" type="button">${t('academy.next')}</button>
    <button class="btn" id="acExit" type="button">${t('academy.exit')}</button></div>`;
  doc.getElementById('acCheck').onclick = check;
  doc.getElementById('acNext').onclick = () => { const n = nextExercise(current.id); if (n) start(n); };
  doc.getElementById('acExit').onclick = () => {
    globalThis.dispatchEvent(new CustomEvent('onair:academy:exit'));
    current = null; panel.remove(); panel = null;
  };
  if (result?.allOk) recordSuccess(current.id);
}

function check() {
  if (!current) return;
  globalThis.dispatchEvent(new CustomEvent('onair:academy:evaluate', {
    detail: { callback: (ev) => showPanel(ev) },
  }));
}

if (doc) {
  const boot = () => { ensureModal(); ensureButton(); };
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', boot); else boot();
}
globalThis.onairAcademy = { open: openAcademy, close: closeAcademy, loadProgress, doneCount, tx: at };
export { start };
