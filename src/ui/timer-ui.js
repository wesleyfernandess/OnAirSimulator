// Cronômetro de montagem (issue #12): camada fina de DOM em cima de src/data/timer.js.
// Não altera regras de fase nem estrelas; o tempo é recorde local e bônus informativo.
import {
  newTimer, startTimer, pauseTimer, resumeTimer, stopTimer, resetTimer, snapshotTimer,
  elapsed, formatDuration, recordTime, bestTime, timeBonus,
} from '../data/timer.js';
import { t } from '../i18n/i18n.js';

const KEY = (phaseId) => `onair-montagem-${phaseId}`;
const RECORD_KEY = 'onair-montagem-record-v1';
const safeStorage = () => {
  try { return window.localStorage; } catch { return null; }
};

export function createAssemblyTimer({ phaseId = 'f0-tutorial', storage = safeStorage(), onRecord = null } = {}) {
  let currentPhase = phaseId;
  let timer = load(currentPhase);
  let host = null;
  let label = null;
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
      return { ...newTimer(0), ...parsed, running: false, startedAt: null };
    } catch { return newTimer(0); }
  }

  function save() {
    try {
      // snapshotTimer consolida o trecho andado e move startedAt para agora; sem isso
      // o mesmo intervalo seria somado de novo a cada salvamento.
      timer = snapshotTimer(timer, performance.now());
      storage?.setItem(KEY(currentPhase), JSON.stringify(timer));
    } catch {}
  }

  function paint() {
    if (!label) return;
    const ms = elapsed(timer, performance.now());
    label.textContent = `${t('timer.assembly')} ${formatDuration(ms)}`;
    if (best != null) label.title = `${t('timer.best')} ${formatDuration(best)}`;
    lastSaved += 500;
    if (lastSaved >= 5000 && timer.running) { lastSaved = 0; save(); }
  }

  function mount(container) {
    if (host && host.isConnected) return;
    host = document.createElement('span');
    host.id = 'assemblyTimer';
    host.className = 'finish';
    host.setAttribute('role', 'timer');
    host.setAttribute('aria-live', 'off');
    host.style.cssText = 'display:inline-flex;align-items:center;gap:6px;min-height:34px;padding:0 10px;border:1px solid #47505c;border-radius:999px;background:#15181d;color:#f2cc60;font:700 13px Barlow,sans-serif;white-space:nowrap';
    label = document.createElement('b');
    label.textContent = `${t('timer.assembly')} ${formatDuration(elapsed(timer, performance.now()))}`;
    host.append(label);
    (container || document.getElementById('boardBar') || document.body).append(host);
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

  function start() {
    if (timer.running || timer.finished) return;
    timer = startTimer(timer, performance.now());
    paint();
    save();
  }

  function stop({ record = true } = {}) {
    if (!timer.running && timer.elapsedMs === 0) return 0;
    timer = stopTimer(timer, performance.now());
    const ms = timer.elapsedMs;
    save();
    if (record && ms > 0) {
      record = recordTime(record, currentPhase, ms);
      saveRecord();
      best = bestTime(record, currentPhase);
      if (onRecord) onRecord(currentPhase, ms, timeBonus(ms, null));
    }
    paint();
    return ms;
  }

  function pause(hidden = false) {
    if (!timer.running) return;
    timer = pauseTimer(timer, performance.now(), hidden);
    save(); paint();
  }

  function resume() {
    if (timer.running) return;
    timer = resumeTimer(timer, performance.now());
    paint(); save();
  }

  function reset() {
    timer = resetTimer();
    save(); paint();
  }

  function bestFor(id = currentPhase) {
    return bestTime(record, id);
  }

  function startTicking() {
    if (tick) return;
    tick = setInterval(paint, 500);
  }
  function stopTicking() {
    if (!tick) return;
    clearInterval(tick); tick = null;
  }

  return {
    mount, setPhase, start, stop, pause, resume, reset, bestFor,
    startTicking, stopTicking,
    get phaseId() { return currentPhase; },
    get state() { return timer; },
    get elapsedMs() { return elapsed(timer, performance.now()); },
    get element() { return host; },
    save,
  };
}

export { formatDuration, recordTime, bestTime, timeBonus };
