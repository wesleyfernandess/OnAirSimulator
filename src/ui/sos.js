// Plantão SOS: chamados com falha plantada na bancada oficial.
// Módulo autocontido: injeta botão, modal e painel de diagnóstico sem editar index.html.
import { SOS, sosById, sosIndex, nextSos, freshSosState, evaluateSos } from '../data/sos.js';
import { sosText } from '../data/sos-i18n.js';
import { icon } from './icons.js';
import { t, lang } from '../i18n/i18n.js';

const STYLE_ID = 'onair-sos-style';
const STYLE = `#bSos{white-space:nowrap}
#sos .sos-card{border:1px solid var(--line);border-radius:10px;padding:12px;margin:8px 0;background:var(--card)}
#sos .sos-card.done{border-color:#2c6b45}#sos .sos-card.cur{border-color:var(--amb)}
#sos .sos-k{display:flex;gap:10px;align-items:center;color:var(--mute);font-size:12px}
#sos .sos-list{margin:8px 0 0 18px}#sos .sos-list li{margin:3px 0;color:#c7cfda;font-size:13px}
#sos .sos-progress{height:8px;border-radius:999px;background:#2b3139;overflow:hidden;margin:10px 0}
#sos .sos-progress i{display:block;height:100%;background:var(--grn)}
#onair-sos-panel{position:fixed;z-index:55;right:16px;top:72px;width:min(360px,calc(100vw - 32px));
max-height:75vh;overflow:auto;background:#171d26f2;border:1px solid #6b2c2c;border-radius:12px;padding:14px;
box-shadow:0 14px 40px #0008;color:#e9ecf1;font:500 14px "Barlow",sans-serif}
#onair-sos-panel h3{margin:0 0 6px;font:700 20px "Barlow Condensed",sans-serif;color:#ffb4ae}
#onair-sos-panel .acts{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}
#onair-sos-panel .btn{min-height:40px;padding:8px 12px;border-radius:8px;border:1px solid #46515e;background:#222c38;color:#e9ecf1;cursor:pointer}
#onair-sos-panel .btn.go{background:var(--amb);color:#231700;border-color:var(--amb)}
#onair-sos-panel .reqs{padding:0;list-style:none}#onair-sos-panel .reqs li{padding:5px 8px;border-radius:7px;background:#1c2632;margin:4px 0;font-size:13px}
#onair-sos-panel .reqs li.ok{color:#8fe0ab}#onair-sos-panel .reqs li.bad{color:#ffb4ae}`;
const doc = globalThis.document;
if (doc && !doc.getElementById(STYLE_ID)) {
  const s = doc.createElement('style'); s.id = STYLE_ID; s.textContent = STYLE; doc.head.appendChild(s);
}

const KEY = 'onair-sos-v1';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const empty = () => ({ version: 1, completed: {}, attempts: {} });
const st = (v) => sosText(v, lang());

function validProgress(raw) {
  if (!raw || typeof raw !== 'object') return empty();
  return {
    version: 1,
    completed: raw.completed && typeof raw.completed === 'object' ? { ...raw.completed } : {},
    attempts: raw.attempts && typeof raw.attempts === 'object' ? { ...raw.attempts } : {},
  };
}
export function loadSosProgress() {
  try { return validProgress(JSON.parse(localStorage.getItem(KEY))); } catch { return empty(); }
}
export function saveSosProgress(p) {
  try { localStorage.setItem(KEY, JSON.stringify(validProgress(p))); } catch {}
}
export function recordSosAttempt(id) {
  const p = loadSosProgress(); p.attempts[id] = (p.attempts[id] || 0) + 1; saveSosProgress(p); return p;
}
export function recordSosSuccess(id) {
  const p = loadSosProgress(); p.completed[id] = { at: new Date().toISOString() }; saveSosProgress(p); return p;
}
export const sosCompleted = (p, id) => !!p?.completed?.[id];
export const sosDoneCount = (p) => SOS.filter((c) => sosCompleted(p, c.id)).length;

let modal = null, body = null, panel = null, current = null;

function ensureModal() {
  if (modal) return modal;
  modal = doc.createElement('div'); modal.className = 'modal'; modal.id = 'sos';
  modal.setAttribute('role', 'dialog'); modal.setAttribute('aria-modal', 'true');
  modal.innerHTML = '<div class="sheet" id="sosBody"></div>';
  doc.body.appendChild(modal); body = doc.getElementById('sosBody');
  modal.addEventListener('click', (e) => { if (e.target === modal) closeSos(); });
  return modal;
}
function ensureButton() {
  if (doc.getElementById('bSos')) return;
  const b = doc.createElement('button'); b.id = 'bSos'; b.type = 'button'; b.className = 'btn';
  b.title = t('sos.open'); b.setAttribute('aria-label', t('sos.open'));
  b.innerHTML = `<span class="ic" aria-hidden="true">${icon('sos', 18)}</span><span class="lbl">${t('sos.short')}</span>`;
  b.addEventListener('click', () => openSos());
  doc.querySelector('.top')?.appendChild(b);
}

function card(ch, n, progress, currentId) {
  const done = sosCompleted(progress, ch.id), cur = ch.id === currentId;
  const attempts = progress.attempts?.[ch.id] || 0;
  const status = done ? t('sos.done') : cur ? t('sos.inProgress') : attempts ? t('sos.attempted', { n: attempts }) : t('sos.new');
  const action = done ? t('sos.repeat') : cur ? t('sos.continue') : t('sos.start');
  return `<li class="sos-card${done ? ' done' : ''}${cur ? ' cur' : ''}">
    <div class="sos-k"><span>${t('sos.call', { n })}</span><span>${esc(st(ch.client))}</span>${done ? `<span class="ac-tag ok">${icon('check', 15)}${t('sos.done')}</span>` : ''}</div>
    <h3>${esc(st(ch.title))}</h3><p>${esc(st(ch.symptom || ch.brief || ''))}</p>
    <div class="ac-meta"><span>${esc(status)}</span><button class="btn go" type="button" data-start="${esc(ch.id)}" aria-label="${esc(action)}: ${esc(st(ch.title))}">${esc(action)}</button></div>
  </li>`;
}
function shell(progress, currentId) {
  const done = sosDoneCount(progress), pct = SOS.length ? (done / SOS.length) * 100 : 0;
  return `<div class="ac-head"><div><p class="cl">${t('sos.mode')}</p><h2 id="sT">${t('sos.title')}</h2></div>
    <button class="btn" id="sClose" type="button">${t('sos.close')}</button></div>
    <p class="small muted">${t('sos.note')}</p>
    <div class="sos-progress"><div class="bar" role="progressbar" aria-label="${t('sos.progress')}" aria-valuemin="0" aria-valuemax="${SOS.length}" aria-valuenow="${done}"><i style="width:${pct}%"></i></div></div>
    <ul class="sos-list">${SOS.map((c, i) => card(c, i + 1, progress, currentId)).join('')}</ul>
    <div class="acts"><button class="btn go" id="sClose2" type="button">${t('sos.close')}</button></div>`;
}

export function openSos({ currentId = null } = {}) {
  ensureModal(); ensureButton();
  body.innerHTML = shell(loadSosProgress(), currentId);
  doc.getElementById('sClose').onclick = closeSos;
  doc.getElementById('sClose2').onclick = closeSos;
  body.querySelectorAll('[data-start]').forEach((b) => {
    b.onclick = () => { const ch = sosById(b.dataset.start); if (ch) start(ch); };
  });
  modal.scrollTop = 0; modal.classList.add('show');
  body.querySelector('[data-start]')?.focus({ preventScroll: true });
}
export function closeSos() {
  modal?.classList.remove('show');
  doc.getElementById('bSos')?.focus({ preventScroll: true });
}
export const sosOpen = () => !!modal?.classList.contains('show');

function start(ch) {
  current = ch; recordSosAttempt(ch.id);
  globalThis.dispatchEvent(new CustomEvent('onair:sos:start', { detail: { challenge: ch } }));
  closeSos(); showPanel();
}
function showPanel(result = null) {
  if (!current) return;
  if (!panel) { panel = doc.createElement('div'); panel.id = 'onair-sos-panel'; doc.body.appendChild(panel); }
  panel.innerHTML = `<h3>${esc(st(current.title))}</h3>
    <p>${esc(st(current.symptom || current.brief || ''))}</p>
    <p class="small muted">${t('sos.modeNote')}</p>
    ${result ? `<ul class="reqs">${result.reqs.map((r) => `<li class="${r.ok ? 'ok' : 'bad'}">${r.ok ? '✓' : '○'} ${esc(st(r.label))}${r.ok ? '' : `<br><small>${esc(st(r.hint))}</small>`}</li>`).join('')}</ul>` : ''}
    ${result?.allOk ? `<p class="ok">${t('sos.fixed')}</p>` : ''}
    <div class="acts"><button class="btn go" id="sCheck" type="button">${t('sos.check')}</button>
    <button class="btn" id="sNext" type="button">${t('sos.next')}</button>
    <button class="btn" id="sExit" type="button">${t('sos.exit')}</button></div>`;
  doc.getElementById('sCheck').onclick = check;
  doc.getElementById('sNext').onclick = () => { const n = nextSos(current.id); if (n) start(n); };
  doc.getElementById('sExit').onclick = () => {
    globalThis.dispatchEvent(new CustomEvent('onair:sos:exit'));
    current = null; panel.remove(); panel = null;
  };
  if (result?.allOk) recordSosSuccess(current.id);
}
function check() {
  if (!current) return;
  globalThis.dispatchEvent(new CustomEvent('onair:sos:evaluate', { detail: { callback: (ev) => showPanel(ev) } }));
}

if (doc) {
  const boot = () => { ensureModal(); ensureButton(); };
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', boot); else boot();
}
globalThis.onairSos = { open: openSos, close: closeSos, loadSosProgress, sosDoneCount, tx: st };
