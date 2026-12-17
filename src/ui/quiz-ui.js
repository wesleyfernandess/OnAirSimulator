// Lightweight training quiz UI. Self-contained: own modal and launcher, registers with the
// formation hub when present. A wrong answer only shows an explanation; it never blocks the game.
import {
  QUIZ_KEY, QUESTIONS, questionById, questionsByIds, stepQuizIds, careerQuizIds,
  evaluateAnswer, readQuizState, freshQuizState, recordAnswer, quizStats
} from '../data/quiz.js';
import { T, quizText, questionText, questionOptions, currentLang } from '../data/quiz-i18n.js';

const MODAL_ID = 'onair-quiz';
const STYLE_ID = 'onair-quiz-style';
const LAUNCHER_ID = 'bQuiz';
const MODULE_ID = 'quiz';
let list = [];
let at = 0;
let state = freshQuizState();
let results = [];
let free = false;
let contextLabel = '';
let lastFocus = null;
let activeQuestion = null;
let answeredNow = false;
let registered = false;

const doc = typeof document !== 'undefined' ? document : null;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const TYPE_KEY = { mc: 'typeMc', connector: 'typeConnector', equipment: 'typeEquipment', error: 'typeError', solution: 'typeSolution', diagram: 'typeDiagram', tf: 'typeTf' };

const CSS = `
#${MODAL_ID}{z-index:34;background:#000d}
#${MODAL_ID} .oq-sheet{max-width:680px;padding:20px;outline:none}
#${LAUNCHER_ID}{white-space:nowrap}
.oq-head{display:flex;align-items:flex-start;gap:12px}
.oq-head h2{margin:0;font-size:30px;line-height:1.05}
.oq-head .btn{margin-left:auto;flex:none}
.oq-context{margin:4px 0 0;color:var(--mute);font-size:13px}
.oq-meta{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:12px 0;color:var(--mute);font-size:13px}
.oq-meta .tag{border:1px solid #6b5520;background:#2a2213;color:var(--amb);border-radius:999px;padding:2px 9px;font:700 11px Barlow,sans-serif;letter-spacing:.05em;text-transform:uppercase}
.oq-bar{height:8px;border-radius:4px;background:#2b3139;overflow:hidden;flex:1 1 140px}
.oq-bar i{display:block;height:100%;background:var(--amb);border-radius:4px;transition:width .2s}
.oq-prompt{margin:4px 0 12px;font-size:17px;line-height:1.4;color:#e9ecf1}
.oq-options{display:grid;gap:8px}
.oq-opt{display:flex;align-items:flex-start;gap:10px;width:100%;min-height:48px;padding:9px 12px;text-align:left;background:var(--card);border:1px solid var(--line);border-radius:9px;color:var(--ink);font:500 15px Barlow,sans-serif}
.oq-opt:hover:not(:disabled){border-color:var(--amb)}
.oq-opt .key{flex:none;display:grid;place-items:center;width:26px;height:26px;border-radius:6px;background:#101215;color:var(--amb);font:700 14px Barlow,sans-serif}
.oq-opt.correct{border-color:#2c6b45;background:#16261c}
.oq-opt.wrong{border-color:var(--red);background:#281616}
.oq-feedback{margin:12px 0 0;padding:10px 12px;border-radius:9px;font-size:14px;line-height:1.45}
.oq-feedback.ok{border:1px solid #2c6b45;background:#16261c;color:#cfe8d8}
.oq-feedback.bad{border:1px solid #6b2a26;background:#281616;color:#f3c9c5}
.oq-feedback b{display:block;margin-bottom:3px}
.oq-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}
.oq-actions .btn{min-height:42px;height:42px;font-size:16px}
.oq-actions .oq-spacer{flex:1}
.oq-end h3{margin:4px 0;font:700 26px/1.1 "Barlow Condensed",sans-serif;color:var(--grn)}
.oq-end ul{list-style:none;padding:0;margin:10px 0;display:grid;gap:5px}
.oq-end li{background:var(--card);border:1px solid var(--line);border-radius:8px;padding:6px 10px;font-size:14px}
.oq-end li.ok{border-color:#2c6b45}.oq-end li.bad{border-color:#6b2a26}
.oq-save{margin:8px 0 0;color:var(--mute);font-size:13px}
@media(max-width:600px){#${MODAL_ID} .sheet{padding:14px;max-height:calc(100svh - 16px)}.oq-head h2{font-size:25px}.oq-prompt{font-size:16px}}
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
    modal.setAttribute('aria-labelledby', 'oqTitle');
    modal.innerHTML = `<div class="sheet oq-sheet" id="oqSheet" tabindex="-1">
      <header class="oq-head"><div><p class="cl" data-t="eyebrow">${T('eyebrow')}</p><h2 id="oqTitle">${T('title')}</h2><p class="oq-context" id="oqContext"></p></div><button class="btn" id="oqClose" type="button" data-t="close">${T('close')}</button></header>
      <div id="oqBody"></div>
    </div>`;
    doc.body.appendChild(modal);
    doc.getElementById('oqClose').onclick = closeQuiz;
    modal.addEventListener('click', (e) => { if (e.target === modal) closeQuiz(); });
  }
  return modal;
}

function loadState() {
  if (free) return freshQuizState();
  try { return readQuizState(JSON.parse(globalThis.localStorage?.getItem(QUIZ_KEY))); } catch { return freshQuizState(); }
}
function saveState() {
  if (free) return;
  try { globalThis.localStorage?.setItem(QUIZ_KEY, JSON.stringify(state)); } catch {}
}

function showMessage(modal, message) {
  const body = doc?.getElementById('oqBody');
  if (!body) return;
  body.innerHTML = `<p class="oq-prompt" id="oqEmpty">${esc(message)}</p><div class="oq-actions"><button class="btn go" id="oqDone" type="button" data-t="back">${T('back')}</button></div>`;
  doc.getElementById('oqDone').onclick = closeQuiz;
  doc.getElementById('oqDone').focus({ preventScroll: true });
}

function paintQuestion(modal) {
  const q = activeQuestion;
  const body = doc?.getElementById('oqBody');
  if (!q || !body) return;
  try {
    const lang = currentLang();
    const letters = ['A', 'B', 'C', 'D', 'E', 'F'];
    const options = questionOptions(q, lang);
    body.innerHTML = `<div class="oq-meta"><span class="tag">${esc(T(TYPE_KEY[q.type] || 'typeMc', lang))}</span><span>${at + 1} de ${list.length}</span><span class="oq-bar"><i style="width:${((at) / list.length) * 100}%"></i></span></div>
      <p class="oq-prompt" id="oqPrompt">${esc(questionText(q, 'prompt', lang))}</p>
      <div class="oq-options" id="oqOptions">${options.map((o, i) => `<button type="button" class="oq-opt" data-choice="${i}"><span class="key">${letters[i] || i + 1}</span><span>${esc(o)}</span></button>`).join('')}</div>
      <div id="oqFeedback"></div>
      <div class="oq-actions"><button class="btn" id="oqSkip" type="button" data-t="skip">${T('skip', lang)}</button><span class="oq-spacer"></span><button class="btn go" id="oqNext" type="button" hidden>${T('next', lang)}</button></div>`;
    doc.getElementById('oqOptions').onclick = (e) => {
      const b = e.target.closest('[data-choice]');
      if (!b || answeredNow) return;
      choose(modal, Number(b.dataset.choice));
    };
    doc.getElementById('oqSkip').onclick = () => advance(modal, false);
    const next = doc.getElementById('oqNext');
    if (next) next.onclick = () => advance(modal, true);
  } catch {
    showMessage(modal, T('unavailable', currentLang()));
  }
}

function choose(modal, choice) {
  const q = activeQuestion;
  if (!q || answeredNow) return;
  const lang = currentLang();
  let r;
  try { r = evaluateAnswer(q, choice); }
  catch { r = { ok: false, explanation: T('unavailable', lang), correctIndex: q.answer }; }
  answeredNow = true;
  results.push({ id: q.id, ok: !!r.ok });
  try { state = recordAnswer(state, q.id, !!r.ok); saveState(); } catch {}
  const options = doc.getElementById('oqOptions');
  if (options) [...options.querySelectorAll('[data-choice]')].forEach((b, i) => {
    b.disabled = true;
    if (i === q.answer) b.classList.add('correct');
    else if (i === choice) b.classList.add('wrong');
  });
  const fb = doc.getElementById('oqFeedback');
  if (fb) {
    const heading = r.ok ? T('success', lang) : T('failure', lang);
    const explanation = r.ok ? T('genericSuccess', lang) : questionText(q, 'explanation', lang);
    const correct = r.ok ? '' : ` ${T('correctAnswer', lang, { answer: questionOptions(q, lang)[q.answer] ?? '' })}`;
    fb.innerHTML = `<div class="oq-feedback ${r.ok ? 'ok' : 'bad'}" id="oqExplain" role="status"><b>${esc(heading)}</b>${esc(explanation)}${esc(correct)}</div>`;
  }
  const next = doc.getElementById('oqNext');
  if (next) {
    next.hidden = false;
    next.textContent = at === list.length - 1 ? T('result', lang) : T('next', lang);
    next.focus({ preventScroll: true });
  }
}

function advance(modal, answered) {
  if (answeredNow && !answered && activeQuestion) results.push({ id: activeQuestion.id, ok: false, skipped: true });
  at += 1;
  answeredNow = false;
  if (at >= list.length) paintEnd(modal);
  else { activeQuestion = list[at]; paintQuestion(modal); }
}

function paintEnd(modal) {
  const body = doc?.getElementById('oqBody');
  if (!body) return;
  try {
    const lang = currentLang();
    const stats = quizStats(state);
    const hits = results.filter((r) => r.ok).length;
    body.innerHTML = `<div class="oq-end"><h3>${T('done', lang)}</h3>
      <p>${T('summary', lang, { hits, total: results.length || list.length })}</p>
      <ul>${results.map((r) => {
        const q = questionById(r.id);
        return `<li class="${r.ok ? 'ok' : 'bad'}"><b>${esc(q ? questionText(q, 'prompt', lang) : r.id)}</b><span>${r.ok ? T('hit', lang) : T('miss', lang)}</span></li>`;
      }).join('')}</ul>
      <p class="oq-save">${free ? T('freeSave', lang) : T('saved', lang, { key: QUIZ_KEY, learned: stats.learned, mastered: stats.mastered })}</p>
      <div class="oq-actions"><button class="btn go" id="oqDone" type="button" data-t="back">${T('back', lang)}</button><button class="btn" id="oqAgain" type="button" data-t="again">${T('again', lang)}</button></div></div>`;
    doc.getElementById('oqDone').onclick = closeQuiz;
    doc.getElementById('oqAgain').onclick = () => openQuiz({ ids: list.map((q) => q.id), title: doc.getElementById('oqTitle').textContent, context: contextLabel, free });
    doc.getElementById('oqDone').focus({ preventScroll: true });
  } catch {
    showMessage(modal, T('unavailable', currentLang()));
  }
}

function onKeydown(e) {
  const modal = doc?.getElementById(MODAL_ID);
  if (!modal || !modal.classList.contains('show')) return;
  if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeQuiz(); return; }
  if (e.key !== 'Tab') return;
  const focusable = [...modal.querySelectorAll('button:not([disabled]):not([hidden])')];
  if (!focusable.length) return;
  const first = focusable[0], last = focusable[focusable.length - 1];
  if (e.shiftKey && doc.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && doc.activeElement === last) { e.preventDefault(); first.focus(); }
}

export function openQuiz(options = {}) {
  const modal = ensure();
  if (!modal) return false;
  try {
    const opts = typeof options === 'string' ? { ids: stepQuizIds(options) } : (options || {});
    const ids = Array.isArray(opts.ids) ? opts.ids
      : opts.stepId ? stepQuizIds(opts.stepId)
      : opts.completedPhases != null ? careerQuizIds(opts.completedPhases)
      : null;
    const picked = questionsByIds(ids || []).slice(0, 5);
    lastFocus = doc.activeElement;
    list = picked;
    at = 0;
    results = [];
    answeredNow = false;
    free = !!opts.free;
    contextLabel = opts.context || (free ? T('freeContext') : T('trainingContext'));
    state = loadState();
    activeQuestion = list[0] || null;
    doc.getElementById('oqTitle').textContent = opts.title || T('title');
    modal.classList.add('show');
    modal.scrollTop = 0;
    doc.getElementById('oqSheet').focus({ preventScroll: true });
    if (!activeQuestion) { showMessage(modal, T('empty')); return false; }
    const lang = currentLang();
    doc.getElementById('oqContext').textContent = T('context', lang, { context: contextLabel, count: list.length });
    paintQuestion(modal);
    return true;
  } catch {
    try { showMessage(modal, T('empty')); modal.classList.add('show'); } catch {}
    return false;
  }
}

export function closeQuiz() {
  const modal = doc?.getElementById(MODAL_ID);
  if (!modal || !modal.classList.contains('show')) return;
  modal.classList.remove('show');
  if (lastFocus?.isConnected && typeof lastFocus.focus === 'function') {
    try { lastFocus.focus(); } catch {}
  }
  lastFocus = null;
}

export const quizOpen = () => !!doc?.getElementById(MODAL_ID)?.classList.contains('show');
export const openStepQuiz = (phaseId, title, context) => openQuiz({ ids: stepQuizIds(phaseId), title, context });

/* ---------- hub registration and standalone launcher ---------- */
const moduleEntry = {
  id: MODULE_ID,
  label: () => T('moduleLabel'),
  desc: () => T('moduleDesc'),
  open: () => openQuiz(),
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
  button.textContent = T('short');
  button.title = T('launcherTitle');
  button.setAttribute('aria-label', T('launcherTitle'));
  button.addEventListener('click', (e) => { e.stopPropagation(); openQuiz(); });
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
    if (activeQuestion && !doc.getElementById('oqEmpty')) {
      doc.getElementById('oqContext').textContent = T('context', lang, { context: contextLabel, count: list.length });
      paintQuestion(modal);
    }
  }
  const button = doc?.getElementById(LAUNCHER_ID);
  if (button) {
    button.textContent = T('short');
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
  window.OnAirQuiz = {
    questions: () => list.map((q) => ({ ...q })),
    all: () => QUESTIONS.map((q) => q.id),
    correctIndex: (id) => questionById(id)?.answer ?? -1,
    state: () => ({ ...state }),
    results: () => results.slice(),
    isOpen: quizOpen,
    open: openQuiz,
    close: closeQuiz,
    translate: (v, lang) => quizText(v, lang),
    registration: () => ({ id: MODULE_ID, registered, launcher: !!doc?.getElementById(LAUNCHER_ID), inRegistry: (globalThis.onairFormationModules || []).some((m) => m?.id === MODULE_ID) })
  };
}
