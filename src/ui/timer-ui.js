// Cronômetro de montagem (issue #12): camada fina de DOM em cima de src/data/timer.js.
// Não altera regras de fase nem estrelas; o tempo é recorde local, sem XP.
import {
  newTimer, startTimer, pauseTimer, resumeTimer, stopTimer, resetTimer, snapshotTimer,
  elapsed, formatDuration, recordTime, bestTime,
} from '../data/timer.js';
import { t } from '../i18n/i18n.js';

const KEY = (phaseId) => `onair-montagem-${phaseId}`;
const RECORD_KEY = 'onair-montagem-record-v1';
const SAVE_EVERY_MS = 5000;
const safeStorage = () => {
  try { return window.localStorage; } catch { return null; }
};

export function createAssemblyTimer({ phaseId = 'f0-tutorial', storage = safeStorage() } = {}) {
  let currentPhase = phaseId;
  let timer = load(currentPhase);
  let host = null;
  let label = null;
  let time = null;
  let record = loadRecord();
  let best = bestTime(record, currentPhase);
  let tick = null;
  let lastSaved = 0;

  function loadRecord() {
    try { return JSON.parse(storage?.getItem(RECORD_KEY) || 'null') || {}; } catch { return {}; }
  }
  function saveRecord() {
    try { storage?.setItem(RECORD_KEY, JSON.stringify(record)); } catch {}
  }

  function load(id) {
    try {
      const raw = storage?.getItem(KEY(id));
      if (!raw) return newTimer(0);
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return newTimer(0);
      // Recarregar não soma o tempo com a página fechada: restaura o último instantâneo parado.
      return { ...newTimer(0), ...parsed, running: false, startedAt: null };
    } catch { return newTimer(0); }
  }

  function save() {
    lastSaved = performance.now();
    try {
      // snapshotTimer consolida o trecho andado e move startedAt para agora; sem isso
      // o mesmo intervalo seria somado de novo a cada salvamento.
      timer = snapshotTimer(timer, lastSaved);
      storage?.setItem(KEY(currentPhase), JSON.stringify(timer));
    } catch {}
  }

  function paint() {
    const now = performance.now();
    const ms = elapsed(timer, now);
    if (label) label.textContent = t('timer.assembly');
    if (time) {
      time.textContent = formatDuration(ms);
      time.title = best != null ? `${t('timer.best')} ${formatDuration(best)}` : '';
    }
    if (host) host.setAttribute('aria-label', `${t('timer.assembly')} ${formatDuration(ms)}`);
    if (timer.running && now - lastSaved >= SAVE_EVERY_MS) save();
  }

  function mount(container) {
    if (host && host.isConnected) return;
    host = document.createElement('span');
    host.id = 'assemblyTimer';
    host.setAttribute('role', 'timer');
    host.setAttribute('aria-live', 'off');
    label = document.createElement('span');
    label.className = 'lbl';
    time = document.createElement('b');
    host.append(label, time);
    (container || document.querySelector('header.top') || document.body).append(host);
    paint();
  }

  function setPhase(id) {
    if (!id || id === currentPhase) return;
    save();
    currentPhase = id;
    timer = load(id);
    best = bestTime(record, id);
    paint();
  }

  // Só a primeira montagem inicia; depois de parado, editar retoma de onde parou.
  // Tentativa encerrada (finished) só recomeça com reset().
  function start() {
    if (timer.running || timer.finished) return;
    timer = timer.elapsedMs > 0
      ? resumeTimer(timer, performance.now())
      : startTimer(timer, performance.now());
    paint();
    save();
  }

  // Congela no clique de Testar. O recorde só entra quando o resultado passa (finish).
  function stop() {
    timer = pauseTimer(timer, performance.now(), false);
    const ms = timer.elapsedMs;
    save();
    paint();
    return ms;
  }

  // Resultado aprovado: guarda o recorde uma única vez e encerra a tentativa.
  function finish() {
    if (timer.finished) return timer.elapsedMs;
    timer = stopTimer(timer, performance.now());
    const ms = timer.elapsedMs;
    if (ms > 0) {
      record = recordTime(record, currentPhase, ms);
      saveRecord();
      best = bestTime(record, currentPhase);
    }
    save();
    paint();
    return ms;
  }

  function reset() {
    timer = resetTimer();
    save(); paint();
  }

  // Desfazer do Recomeçar devolve o cronômetro anterior sem retomar a contagem.
  function restore(next) {
    timer = { ...newTimer(0), ...(next || {}), running: false, startedAt: null };
    save(); paint();
  }

  function startTicking() {
    if (tick) return;
    tick = setInterval(paint, 500);
  }

  return {
    mount, setPhase, start, stop, finish, reset, restore, startTicking,
    get phaseId() { return currentPhase; },
    get state() { return timer; },
    get elapsedMs() { return elapsed(timer, performance.now()); },
    get element() { return host; },
    save,
  };
}

export { formatDuration, recordTime, bestTime };
