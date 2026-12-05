// Quiz curto da formação. Errar mostra a explicação e nunca trava: há Pular e Fechar
// o tempo todo. As competências ficam em `onair-quiz-v1`, sem punição permanente.
import {
  QUIZ_KEY, QUESTIONS, questionById, questionsByIds, stepQuizIds, careerQuizIds,
  evaluateAnswer, readQuizState, freshQuizState, recordAnswer, quizStats
} from '../data/quiz.js';

const MODAL_ID = 'onair-quiz';
const STYLE_ID = 'onair-quiz-style';
let list = [];
let at = 0;
let state = freshQuizState();
let results = [];
let free = false;
let contextLabel = '';
let lastFocus = null;
let activeQuestion = null;
let answeredNow = false;

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const TYPE_LABEL = { mc: 'Múltipla escolha', connector: 'Conector', equipment: 'Equipamento', error: 'Erro', solution: 'Solução', diagram: 'Diagrama', tf: 'Verdadeiro / falso' };

const CSS = `
#${MODAL_ID}{z-index:34;background:#000d}
#${MODAL_ID} .oq-sheet{max-width:680px;padding:20px;outline:none}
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
    modal.setAttribute('aria-labelledby', 'oqTitle');
    modal.innerHTML = `<div class="sheet oq-sheet" id="oqSheet" tabindex="-1">
      <header class="oq-head"><div><p class="cl">Formação · quiz</p><h2 id="oqTitle">Quiz da etapa</h2><p class="oq-context" id="oqContext"></p></div><button class="btn" id="oqClose" type="button">Fechar</button></header>
      <div id="oqBody"></div>
    </div>`;
    document.body.appendChild(modal);
    document.getElementById('oqClose').onclick = closeQuiz;
    modal.addEventListener('click', (e) => { if (e.target === modal) closeQuiz(); });
    modal.addEventListener('keydown', onKeydown);
  }
  return modal;
}

function loadState() {
  if (free) return freshQuizState();
  try { return readQuizState(JSON.parse(localStorage.getItem(QUIZ_KEY))); } catch { return freshQuizState(); }
}
function saveState() {
  if (free) return;
  try { localStorage.setItem(QUIZ_KEY, JSON.stringify(state)); } catch {}
}

function paintQuestion(modal) {
  const q = activeQuestion;
  const body = document.getElementById('oqBody');
  if (!q || !body) return;
  const letters = ['A', 'B', 'C', 'D', 'E', 'F'];
  body.innerHTML = `<div class="oq-meta"><span class="tag">${esc(TYPE_LABEL[q.type] || q.type)}</span><span>${at + 1} de ${list.length}</span><span class="oq-bar"><i style="width:${((at) / list.length) * 100}%"></i></span></div>
    <p class="oq-prompt" id="oqPrompt">${esc(q.prompt)}</p>
    <div class="oq-options" id="oqOptions">${q.options.map((o, i) => `<button type="button" class="oq-opt" data-choice="${i}"><span class="key">${letters[i] || i + 1}</span><span>${esc(o)}</span></button>`).join('')}</div>
    <div id="oqFeedback"></div>
    <div class="oq-actions"><button class="btn" id="oqSkip" type="button">Pular</button><span class="oq-spacer"></span><button class="btn go" id="oqNext" type="button" hidden>Próxima pergunta →</button></div>`;
  document.getElementById('oqOptions').onclick = (e) => {
    const b = e.target.closest('[data-choice]');
    if (!b || answeredNow) return;
    choose(modal, Number(b.dataset.choice));
  };
  document.getElementById('oqSkip').onclick = () => advance(modal, false);
  const next = document.getElementById('oqNext');
  if (next) next.onclick = () => advance(modal, true);
}

function choose(modal, choice) {
  const q = activeQuestion;
  if (!q || answeredNow) return;
  const r = evaluateAnswer(q, choice);
  answeredNow = true;
  results.push({ id: q.id, ok: r.ok });
  state = recordAnswer(state, q.id, r.ok);
  saveState();
  const options = document.getElementById('oqOptions');
  [...options.querySelectorAll('[data-choice]')].forEach((b, i) => {
    b.disabled = true;
    if (i === q.answer) b.classList.add('correct');
    else if (i === choice) b.classList.add('wrong');
  });
  const fb = document.getElementById('oqFeedback');
  fb.innerHTML = `<div class="oq-feedback ${r.ok ? 'ok' : 'bad'}" id="oqExplain" role="status"><b>${r.ok ? 'Isso mesmo!' : 'Não é essa — e tudo bem.'}</b>${esc(r.explanation)}${r.ok ? '' : ` Resposta correta: ${esc(q.options[q.answer])}.`}</div>`;
  const next = document.getElementById('oqNext');
  next.hidden = false;
  next.textContent = at === list.length - 1 ? 'Ver resultado →' : 'Próxima pergunta →';
  next.focus({ preventScroll: true });
}

function advance(modal, answered) {
  if (answeredNow && !answered) results.push({ id: activeQuestion.id, ok: false, skipped: true });
  at += 1;
  answeredNow = false;
  if (at >= list.length) paintEnd(modal);
  else { activeQuestion = list[at]; paintQuestion(modal); }
}

function paintEnd(modal) {
  const body = document.getElementById('oqBody');
  const stats = quizStats(state);
  const hits = results.filter((r) => r.ok).length;
  body.innerHTML = `<div class="oq-end"><h3>Quiz concluído</h3>
    <p>${hits} de ${results.length || list.length} respostas corretas nesta rodada. Errar não trava nada: a explicação já foi mostrada e você pode refazer quando quiser.</p>
    <ul>${results.map((r) => { const q = questionById(r.id); return `<li class="${r.ok ? 'ok' : 'bad'}"><b>${esc(q?.prompt || r.id)}</b><span>${r.ok ? 'Acertou' : 'Reveja a explicação e tente de novo depois'}</span></li>`; }).join('')}</ul>
    <p class="oq-save">${free ? 'Modo Livre não pontua: nada foi gravado na carreira.' : `Competências registradas em ${QUIZ_KEY}. ${stats.learned} perguntas aprendidas, ${stats.mastered} competências dominadas.`}</p>
    <div class="oq-actions"><button class="btn go" id="oqDone" type="button">Voltar para a bancada</button><button class="btn" id="oqAgain" type="button">Refazer este quiz</button></div></div>`;
  document.getElementById('oqDone').onclick = closeQuiz;
  document.getElementById('oqAgain').onclick = () => openQuiz({ ids: list.map((q) => q.id), title: document.getElementById('oqTitle').textContent, context: contextLabel, free });
  document.getElementById('oqDone').focus({ preventScroll: true });
}

function onKeydown(e) {
  const modal = document.getElementById(MODAL_ID);
  if (!modal || !modal.classList.contains('show')) return;
  if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeQuiz(); return; }
  if (e.key !== 'Tab') return;
  const focusable = [...modal.querySelectorAll('button:not([disabled]):not([hidden])')];
  if (!focusable.length) return;
  const first = focusable[0], last = focusable[focusable.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}

export function openQuiz(options = {}) {
  const modal = ensure();
  if (!modal) return;
  const opts = typeof options === 'string' ? { ids: stepQuizIds(options) } : options;
  const ids = Array.isArray(opts.ids) ? opts.ids
    : opts.stepId ? stepQuizIds(opts.stepId)
    : opts.completedPhases != null ? careerQuizIds(opts.completedPhases)
    : null;
  const picked = questionsByIds(ids || []).slice(0, 5);
  if (!picked.length) return;
  lastFocus = document.activeElement;
  list = picked;
  at = 0;
  results = [];
  answeredNow = false;
  free = !!opts.free;
  contextLabel = opts.context || (free ? 'Modo Livre não pontua' : 'Formação');
  state = loadState();
  activeQuestion = list[0];
  document.getElementById('oqTitle').textContent = opts.title || 'Quiz da etapa';
  document.getElementById('oqContext').textContent = `${contextLabel} · ${list.length} perguntas · errou, explica e segue em frente`;
  paintQuestion(modal);
  modal.classList.add('show');
  modal.scrollTop = 0;
  document.getElementById('oqSheet').focus({ preventScroll: true });
}

export function closeQuiz() {
  const modal = document.getElementById(MODAL_ID);
  if (!modal || !modal.classList.contains('show')) return;
  modal.classList.remove('show');
  if (lastFocus?.isConnected && typeof lastFocus.focus === 'function') {
    try { lastFocus.focus(); } catch {}
  }
  lastFocus = null;
}

export const quizOpen = () => !!document.getElementById(MODAL_ID)?.classList.contains('show');
export const openStepQuiz = (phaseId, title, context) => openQuiz({ ids: stepQuizIds(phaseId), title, context });

// Gancho de inspeção/QA: a resposta correta fica disponível só para conferência do teste.
if (typeof window !== 'undefined') {
  window.OnAirQuiz = {
    questions: () => list.map((q) => ({ ...q })),
    all: () => QUESTIONS.map((q) => q.id),
    correctIndex: (id) => questionById(id)?.answer ?? -1,
    state: () => ({ ...state }),
    results: () => results.slice(),
    isOpen: quizOpen,
    open: openQuiz,
    close: closeQuiz
  };
}
