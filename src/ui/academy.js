// Academia (UI): lista de exercícios curtos, progresso local e abertura do modo de prática.
// A validação e os dados ficam em src/data/academy.js; aqui só há a tela e o progresso.
import { ACADEMY } from '../data/academy.js';
import { icon } from './icons.js';

const KEY = 'onair-academia-v1';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const empty = () => ({ version: 1, completed: {}, attempts: {} });

function validProgress(raw) {
  if (!raw || typeof raw !== 'object') return empty();
  return {
    version: 1,
    completed: raw.completed && typeof raw.completed === 'object' ? { ...raw.completed } : {},
    attempts: raw.attempts && typeof raw.attempts === 'object' ? { ...raw.attempts } : {}
  };
}

export function loadProgress() {
  try { return validProgress(JSON.parse(localStorage.getItem(KEY))); } catch { return empty(); }
}

export function saveProgress(progress) {
  try { localStorage.setItem(KEY, JSON.stringify(validProgress(progress))); } catch {}
}

// Conta uma tentativa e devolve o progresso atualizado (a UI usa para mostrar repetição).
export function recordAttempt(id) {
  const p = loadProgress();
  p.attempts[id] = (p.attempts[id] || 0) + 1;
  saveProgress(p);
  return p;
}

export function recordSuccess(id) {
  const p = loadProgress();
  p.completed[id] = { at: new Date().toISOString() };
  saveProgress(p);
  return p;
}

export const isCompleted = (progress, id) => !!progress?.completed?.[id];
export const doneCount = (progress) => ACADEMY.filter((e) => isCompleted(progress, e.id)).length;

function card(exercise, n, progress, currentId) {
  const done = isCompleted(progress, exercise.id);
  const current = exercise.id === currentId;
  const attempts = progress.attempts?.[exercise.id] || 0;
  const status = done ? 'Concluído' : current ? 'Em andamento' : attempts ? `Tentado ${attempts}×` : 'Novo';
  const action = done ? 'Repetir' : current ? 'Continuar' : 'Praticar';
  return `<li class="ac-card${done ? ' done' : ''}${current ? ' cur' : ''}">
    <div class="ac-k"><span>Exercício ${n}</span><span>${esc(exercise.minutes)} min</span>${done ? `<span class="ac-tag ok">${icon('check', 15)}Feito</span>` : ''}</div>
    <h3>${esc(exercise.title)}</h3>
    <p>${esc(exercise.goal)}</p>
    <ol class="ac-steps">${exercise.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>
    <div class="ac-meta"><span>${esc(status)}</span><button class="btn go" type="button" data-start="${esc(exercise.id)}" aria-label="${action}: ${esc(exercise.title)}">${action}</button></div>
  </li>`;
}

function shell(progress, currentId, canExit) {
  const done = doneCount(progress);
  const pct = ACADEMY.length ? (done / ACADEMY.length) * 100 : 0;
  return `<div class="ac-head">
      <div><p class="cl">Modo treino</p><h2 id="aT">Academia</h2></div>
      <button class="btn" id="aClose" type="button">Fechar</button>
    </div>
    <p class="small muted ac-note">Exercícios curtos na mesma bancada do jogo. A energia já vem ligada quando o foco é o sinal. Você pode repetir quantas vezes quiser: nada aqui gasta verba, XP ou cartas da campanha.</p>
    <div class="ac-progress"><div class="bar" role="progressbar" aria-label="Exercícios concluídos" aria-valuemin="0" aria-valuemax="${ACADEMY.length}" aria-valuenow="${done}"><i style="width:${pct}%"></i></div><b>${done}/${ACADEMY.length} concluídos</b></div>
    <ul class="ac-list">${ACADEMY.map((e, i) => card(e, i + 1, progress, currentId)).join('')}</ul>
    <div class="acts ac-foot">${canExit ? '<button class="btn" id="aExit" type="button">Sair e voltar à campanha</button>' : ''}<button class="btn go" id="aClose2" type="button">Voltar para a bancada</button></div>`;
}

export function openAcademy({ currentId = null, onStart, onExit = null } = {}) {
  const modal = document.getElementById('academy');
  const body = document.getElementById('academyBody');
  if (!modal || !body) return;
  const progress = loadProgress();
  body.innerHTML = shell(progress, currentId, !!onExit);
  const close = () => closeAcademy();
  document.getElementById('aClose').onclick = close;
  document.getElementById('aClose2').onclick = close;
  const exit = document.getElementById('aExit');
  if (exit) exit.onclick = () => { close(); onExit?.(); };
  body.querySelectorAll('[data-start]').forEach((b) => {
    b.onclick = () => { close(); onStart?.(b.dataset.start); };
  });
  // Clique no fundo fecha; atribuição direta evita empilhar ouvintes a cada abertura.
  modal.onclick = (ev) => { if (ev.target === modal) close(); };
  modal.scrollTop = 0;
  modal.classList.add('show');
  body.querySelector('[data-start]')?.focus({ preventScroll: true });
}

export function closeAcademy() {
  const modal = document.getElementById('academy');
  if (!modal || !modal.classList.contains('show')) return;
  modal.classList.remove('show');
  document.getElementById('bAcademy')?.focus();
}

export const academyOpen = () => !!document.getElementById('academy')?.classList.contains('show');
