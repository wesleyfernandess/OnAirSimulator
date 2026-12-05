// Plantão SOS (UI): lista de chamados de emergência, progresso local e entrada no modo.
// A falha, a correção e a avaliação ficam em src/data/sos.js; aqui só há a tela e o progresso.
import { SOS } from '../data/sos.js';
import { icon } from './icons.js';

const KEY = 'onair-sos-v1';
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

export function loadSosProgress() {
  try { return validProgress(JSON.parse(localStorage.getItem(KEY))); } catch { return empty(); }
}

export function saveSosProgress(progress) {
  try { localStorage.setItem(KEY, JSON.stringify(validProgress(progress))); } catch {}
}

export function recordSosAttempt(id) {
  const p = loadSosProgress();
  p.attempts[id] = (p.attempts[id] || 0) + 1;
  saveSosProgress(p);
  return p;
}

export function recordSosSuccess(id) {
  const p = loadSosProgress();
  p.completed[id] = { at: new Date().toISOString() };
  saveSosProgress(p);
  return p;
}

export const sosCompleted = (progress, id) => !!progress?.completed?.[id];
export const sosDoneCount = (progress) => SOS.filter((c) => sosCompleted(progress, c.id)).length;

function card(challenge, n, progress, currentId) {
  const done = sosCompleted(progress, challenge.id);
  const current = challenge.id === currentId;
  const attempts = progress.attempts?.[challenge.id] || 0;
  const status = done ? 'Resolvido' : current ? 'Em atendimento' : attempts ? `Tentado ${attempts}×` : 'Aberto';
  const action = done ? 'Repetir' : current ? 'Continuar' : 'Atender';
  return `<li class="ac-card so-card${done ? ' done' : ''}${current ? ' cur' : ''}">
    <div class="ac-k"><span>Chamado ${n}</span><span>${esc(challenge.client)}</span><span>${esc(challenge.minutes)} min</span>${done ? `<span class="ac-tag ok">${icon('check', 15)}Resolvido</span>` : ''}</div>
    <h3>${esc(challenge.title)}</h3>
    <p class="so-symptom"><b>Sintoma:</b> ${esc(challenge.symptom)}</p>
    <div class="ac-meta"><span>${esc(status)}</span><button class="btn go" type="button" data-sos-start="${esc(challenge.id)}" aria-label="${action} chamado: ${esc(challenge.title)}">${action}</button></div>
  </li>`;
}

function shell(progress, currentId, canExit) {
  const done = sosDoneCount(progress);
  const pct = SOS.length ? (done / SOS.length) * 100 : 0;
  return `<div class="ac-head">
      <div><p class="cl">Modo plantão</p><h2 id="soT">${esc('Plantão SOS')}</h2></div>
      <button class="btn" id="soClose" type="button">Fechar</button>
    </div>
    <p class="small muted ac-note">${SOS.length} chamados de emergência: a bancada chega montada e com uma falha plantada. Leia o sintoma, encontre o problema e deixe o sinal chegar na internet. Cada chamado abre sempre igual, então dá para repetir e comparar.</p>
    <ul class="ac-steps">
      <li>Não há instrução de montagem: o diagnóstico é seu. O checklist mostra quais sintomas ainda falham.</li>
      <li>Você pode adicionar equipamentos, ligar cabos e clicar num cabo para removê-lo.</li>
      <li><b>Nada aqui gera XP, dinheiro, estrelas ou cartas.</b> A campanha fica exatamente como estava.</li>
    </ul>
    <div class="ac-progress"><div class="bar" role="progressbar" aria-label="Chamados resolvidos" aria-valuemin="0" aria-valuemax="${SOS.length}" aria-valuenow="${done}"><i style="width:${pct}%"></i></div><b>${done}/${SOS.length} resolvidos</b></div>
    <ul class="ac-list so-list">${SOS.map((c, i) => card(c, i + 1, progress, currentId)).join('')}</ul>
    <div class="acts ac-foot">${canExit ? '<button class="btn" id="soExit" type="button">Sair e voltar à campanha</button>' : ''}<button class="btn go" id="soClose2" type="button">Voltar para a bancada</button></div>`;
}

export function openSos({ currentId = null, onStart, onExit = null } = {}) {
  const modal = document.getElementById('sos');
  const body = document.getElementById('sosBody');
  if (!modal || !body) return;
  const progress = loadSosProgress();
  body.innerHTML = shell(progress, currentId, !!onExit);
  const close = () => closeSos();
  document.getElementById('soClose').onclick = close;
  document.getElementById('soClose2').onclick = close;
  const exit = document.getElementById('soExit');
  if (exit) exit.onclick = () => { close(); onExit?.(); };
  body.querySelectorAll('[data-sos-start]').forEach((b) => {
    b.onclick = () => { close(); onStart?.(b.dataset.sosStart); };
  });
  // Clique no fundo fecha; atribuição direta evita empilhar ouvintes a cada abertura.
  modal.onclick = (ev) => { if (ev.target === modal) close(); };
  modal.scrollTop = 0;
  modal.classList.add('show');
  body.querySelector('[data-sos-start]')?.focus({ preventScroll: true });
}

export function closeSos() {
  const modal = document.getElementById('sos');
  if (!modal || !modal.classList.contains('show')) return;
  modal.classList.remove('show');
  document.getElementById('bSos')?.focus();
}

export const sosOpen = () => !!document.getElementById('sos')?.classList.contains('show');
