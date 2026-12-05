// Ciclo completo do evento (MOD-10): painel autônomo, sem tocar em app.js/index.html.
// O integrador monta onde quiser:
//   import { mountEventCycle } from './ui/event-cycle.js';
//   const ciclo = mountEventCycle({ doc, win, host, storage, phaseId, chapter });
//
// Toda a regra vem de `src/data/event-cycle.js` (puro). Aqui só há render, eventos
// e persistência. A chave `onair-ciclo-evento-<fase>` guarda o ciclo da fase.

import {
  CYCLE_VERSION,
  CYCLE_STEPS,
  cycleSummary,
  canAdvance,
  createEventCycle,
  normalizeCycle,
  advanceCycle,
  skipStep,
  unlockChapter,
  linkVisit,
  linkBench,
  linkRehearsal,
  linkOperation,
  linkFinance,
  linkAssessment,
} from '../data/event-cycle.js';

// Etapas com módulo de origem: a UI prefere evidência real ao texto digitado.
export const LINK_BY_STEP = Object.freeze({
  visita: linkVisit,
  montagem: linkBench,
  ensaio: linkRehearsal,
  operacao: linkOperation,
  'fechamento-financeiro': linkFinance,
  avaliacao: linkAssessment,
});

export const EVENT_CYCLE_UI_VERSION = 1;
export const CYCLE_STORAGE_PREFIX = 'onair-ciclo-evento-';
export const DEFAULT_CHAPTER = 'Fundamentos';

const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[char]));

const STATUS_LABEL = Object.freeze({
  ready: 'Pronta',
  complete: 'Concluída',
  skipped: 'Pulada',
  pending: 'Aguardando',
  locked: 'Bloqueada',
});

export function cycleStorageKey(phaseId) {
  return `${CYCLE_STORAGE_PREFIX}${phaseId || 'f1-forum'}`;
}

export function progressMarkup(summary) {
  const value = summary && Number.isFinite(Number(summary.progress)) ? Number(summary.progress) : 0;
  const pct = Math.max(0, Math.min(100, Math.round(value * 100)));
  return `<div class="ec-progress" role="progressbar" aria-label="Progresso do ciclo do evento" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%"></i></div>`;
}

export function stepRowHtml(step, index, options = {}) {
  if (!step || typeof step.id !== 'string') return '';
  const opts = options && typeof options === 'object' ? options : {};
  const can = Boolean(opts.can);
  const status = STATUS_LABEL[step.status] || step.status;
  const evidence = step.evidence?.label ? String(step.evidence.label).slice(0, 90) : '';
  const reason = step.status === 'locked'
    ? `Requer capítulo ${step.chapter}`
    : step.dependsOn?.length
      ? `Depende de: ${step.dependsOn.join(', ')}`
      : 'Primeira etapa do ciclo';
  const drafts = opts.drafts instanceof Map ? opts.drafts : new Map();
  const draft = drafts.has(step.id) ? String(drafts.get(step.id)) : '';
  const resolved = step.status === 'complete' || step.status === 'skipped';
  const skipLabel = step.optional && !resolved
    ? `<button type="button" class="ec-btn ec-skip" data-ec-skip="${escapeHtml(step.id)}" aria-label="Pular etapa opcional ${escapeHtml(step.label)}">Pular</button>`
    : '';
  const advanceLabel = resolved ? 'Registrada' : 'Avançar';
  return `<li class="ec-step" data-ec-status="${escapeHtml(step.status)}" data-step="${escapeHtml(step.id)}">
    <span class="ec-index" aria-hidden="true">${String(index + 1).padStart(2, '0')}</span>
    <div class="ec-info">
      <b>${escapeHtml(step.label)}${step.optional ? '<em> opcional</em>' : ''}</b>
      <small>${escapeHtml(step.hint || '')}</small>
      <small class="ec-reason">${escapeHtml(evidence || reason)}</small>
      <span class="ec-status">${escapeHtml(status)}${step.completedBy ? ` · ${escapeHtml(step.completedBy)}` : ''}</span>
    </div>
    <div class="ec-actions">
      <input class="ec-evidence" type="text" data-ec-evidence="${escapeHtml(step.id)}" value="${escapeHtml(draft)}" placeholder="Evidência da etapa" aria-label="Evidência de ${escapeHtml(step.label)}" ${resolved ? 'disabled' : ''}>
      <button type="button" class="ec-btn ec-advance" data-ec-advance="${escapeHtml(step.id)}" aria-label="Avançar etapa ${escapeHtml(step.label)}" ${can ? '' : 'disabled'}>${advanceLabel}</button>
      ${skipLabel}
    </div>
  </li>`;
}

export function cycleListHtml(cycle, options = {}) {
  const base = normalizeCycle(cycle);
  return base.steps.map((step, index) => stepRowHtml(step, index, {
    ...options,
    can: canAdvance(base, step.id),
  })).join('');
}

const CSS = `
#eventCycle{--ec-bg:#101519;--ec-card:#161c23;--ec-line:#384452;--ec-ink:#eef2f7;--ec-mute:#9aa7b6;--ec-amb:#ffb21e;--ec-grn:#7ee787;--ec-blu:#63b3ff;--ec-red:#ff8a80;position:fixed;left:12px;top:12px;z-index:68;width:min(430px,calc(100vw - 16px));max-height:min(86vh,820px);display:flex;flex-direction:column;background:var(--ec-bg);border:1px solid var(--ec-line);border-radius:14px;box-shadow:0 18px 48px #000a;color:var(--ec-ink);font-family:Barlow,"Segoe UI",sans-serif;box-sizing:border-box;overflow:hidden}
#eventCycle *{box-sizing:border-box}
#eventCycle .ec-head{padding:10px 12px;border-bottom:1px solid var(--ec-line);background:linear-gradient(180deg,#18222c,#101519)}
#eventCycle .ec-kicker{margin:0;color:var(--ec-amb);font:600 12px/1.1 "Barlow Condensed",sans-serif;letter-spacing:.08em;text-transform:uppercase}
#eventCycle h3{margin:2px 0 0;font:700 19px/1.15 "Barlow Condensed",sans-serif}
#eventCycle .ec-head-row{display:flex;align-items:baseline;gap:8px}
#eventCycle .ec-chapter{margin-left:auto;color:var(--ec-mute);font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#eventCycle .ec-progress{height:6px;border-radius:99px;background:#232b34;overflow:hidden;margin:8px 0 0}
#eventCycle .ec-progress i{display:block;height:100%;background:linear-gradient(90deg,var(--ec-blu),var(--ec-grn));transition:width .2s linear}
#eventCycle .ec-notice{margin:8px 12px 0;padding:6px 9px;border-radius:8px;font-size:12px;line-height:1.3}
#eventCycle .ec-notice.ok{border:1px solid #2c6b45;background:#10251a;color:#b7f7c8}
#eventCycle .ec-notice.warn{border:1px solid #6b5520;background:#251d0d;color:#ffe0a3}
#eventCycle .ec-body{overflow-y:auto;padding:8px 12px 12px;min-width:0;scrollbar-width:thin}
#eventCycle .ec-list{list-style:none;margin:0;padding:0;display:grid;gap:6px}
#eventCycle .ec-step{display:grid;grid-template-columns:26px minmax(0,1fr);gap:8px;padding:8px;border:1px solid #2b3541;border-radius:10px;background:var(--ec-card)}
#eventCycle .ec-index{font:700 15px/1.2 "Barlow Condensed",sans-serif;color:var(--ec-mute)}
#eventCycle .ec-info{min-width:0;display:grid;gap:2px}
#eventCycle .ec-info b{font-size:13.5px;line-height:1.2}
#eventCycle .ec-info em{color:var(--ec-mute);font-size:10px;font-style:normal;font-weight:400}
#eventCycle .ec-info small{color:#c0c9d4;font-size:11.5px;line-height:1.3;overflow-wrap:anywhere}
#eventCycle .ec-info .ec-reason{color:var(--ec-mute)}
#eventCycle .ec-status{color:var(--ec-blu);font:700 10px/1.3 "Barlow Condensed",sans-serif;text-transform:uppercase;letter-spacing:.05em}
#eventCycle .ec-actions{grid-column:2;display:flex;gap:5px;min-width:0;margin-top:3px}
#eventCycle .ec-evidence{flex:1;min-width:0;min-height:34px;padding:0 8px;border:1px solid #46505e;border-radius:7px;background:#0d1116;color:var(--ec-ink);font:inherit;font-size:12px}
#eventCycle .ec-evidence:focus-visible{outline:none;border-color:var(--ec-amb)}
#eventCycle .ec-btn{min-height:34px;padding:0 9px;border:1px solid var(--ec-line);border-radius:7px;background:#202833;color:var(--ec-ink);font:700 11px/1 "Barlow Condensed",sans-serif;cursor:pointer;white-space:nowrap}
#eventCycle .ec-advance{border-color:var(--ec-amb);background:var(--ec-amb);color:#231700}
#eventCycle .ec-skip{color:var(--ec-mute)}
#eventCycle .ec-btn:focus-visible{outline:none;box-shadow:0 0 0 2px var(--ec-amb)}
#eventCycle .ec-btn[disabled],#eventCycle .ec-evidence[disabled]{opacity:.45;cursor:default}
#eventCycle .ec-step[data-ec-status="complete"]{border-color:#2c6b45}
#eventCycle .ec-step[data-ec-status="complete"] .ec-status{color:var(--ec-grn)}
#eventCycle .ec-step[data-ec-status="skipped"] .ec-status{color:var(--ec-mute)}
#eventCycle .ec-step[data-ec-status="locked"]{opacity:.62}
#eventCycle .ec-step[data-ec-status="locked"] .ec-status{color:var(--ec-red)}
#eventCycle .ec-foot{padding:7px 12px;border-top:1px solid var(--ec-line);color:var(--ec-mute);font-size:11px;display:flex;gap:8px}
#eventCycle .ec-foot b{color:var(--ec-ink);margin-left:auto}
@media(max-width:520px){
  #eventCycle{left:8px;top:8px;width:calc(100vw - 16px);max-height:min(78vh,680px)}
  #eventCycle .ec-actions{flex-wrap:wrap}
  #eventCycle .ec-evidence{flex-basis:100%}
  #eventCycle .ec-btn{flex:1}
}
@media(prefers-reduced-motion:reduce){#eventCycle .ec-progress i{transition:none}}
`;

function safeStorage(win) {
  try { return win?.localStorage || null; } catch { return null; }
}

function readSaved(storage, phaseId) {
  if (!storage) return null;
  try {
    const raw = JSON.parse(storage.getItem(cycleStorageKey(phaseId)) || 'null');
    if (!raw || raw.version !== EVENT_CYCLE_UI_VERSION || raw.phaseId !== phaseId || !raw.cycle) return null;
    const cycle = normalizeCycle(raw.cycle);
    if (cycle.steps.length !== CYCLE_STEPS.length || cycle.phaseId !== phaseId) return null;
    return cycle;
  } catch { return null; }
}

function shellHtml(summary, rows, notice, phaseLabel) {
  const noticeHtml = notice
    ? `<div class="ec-notice ${notice.kind}" role="status">${escapeHtml(notice.text)}</div>`
    : '';
  const percent = Math.round(summary.progress * 100);
  return `<header class="ec-head">
    <p class="ec-kicker">Ciclo do evento · MOD-10</p>
    <div class="ec-head-row"><h3>${escapeHtml(phaseLabel)}</h3><span class="ec-chapter">${escapeHtml(summary.chapter)}</span></div>
    ${progressMarkup(summary)}
  </header>
  ${noticeHtml}
  <div class="ec-body"><ol class="ec-list" aria-label="Etapas do ciclo do evento">${rows}</ol></div>
  <footer class="ec-foot"><span>${summary.completed}/${summary.total} concluídas · ${summary.skipped} puladas · ${summary.locked} bloqueadas</span><b>${percent}%</b></footer>`;
}

export function mountEventCycle(options = {}) {
  const opts = options && typeof options === 'object' ? options : {};
  const doc = opts.doc ?? (typeof document !== 'undefined' ? document : null);
  const win = opts.win ?? (typeof window !== 'undefined' ? window : null);
  const storage = opts.storage === undefined ? safeStorage(win) : opts.storage;
  const phaseId = typeof opts.phaseId === 'string' && opts.phaseId
    ? opts.phaseId
    : (() => { try { return storage?.getItem('onair-fase-atual') || 'f1-forum'; } catch { return 'f1-forum'; } })();
  const seed = Number.isFinite(Number(opts.seed)) ? Number(opts.seed) : 1;
  const saved = readSaved(storage, phaseId);
  let cycle = saved || createEventCycle(phaseId, seed, opts.chapter ? { chapter: opts.chapter } : {});
  if (saved && opts.chapter) cycle = unlockChapter(cycle, opts.chapter);
  let notice = null;
  let destroyed = false;
  let root = null;
  let style = null;
  let ownsStyle = false;
  const drafts = new Map();

  function persist() {
    if (!storage) return false;
    try {
      storage.setItem(cycleStorageKey(phaseId), JSON.stringify({
        version: EVENT_CYCLE_UI_VERSION,
        phaseId,
        cycle,
      }));
      return true;
    } catch { return false; }
  }

  function setNotice(kind, text) {
    notice = { kind: kind === 'ok' ? 'ok' : 'warn', text: String(text) };
  }

  const canUseDom = Boolean(doc && doc.body && typeof doc.createElement === 'function'
    && typeof doc.head?.append === 'function');

  const api = {
    phaseId,
    get root() { return root; },
    get destroyed() { return destroyed; },
    state() { return normalizeCycle(cycle); },
    summary() { return cycleSummary(cycle); },
    advance(stepId, evidence) {
      if (destroyed) return false;
      const link = LINK_BY_STEP[stepId];
      const payload = link && typeof opts.getEvidence === 'function'
        ? opts.getEvidence(stepId, cycle) : null;
      const result = link && payload
        ? link(cycle, payload)
        : advanceCycle(cycle, stepId, evidence);
      if (result.ok) {
        cycle = result.cycle;
        drafts.delete(stepId);
        setNotice('ok', `${result.step?.label || stepId}: evidência registrada.`);
      } else {
        setNotice('warn', {
          'not-found': 'Etapa inexistente.',
          'already-done': 'Esta etapa já foi registrada.',
          'missing-evidence': 'Informe uma evidência antes de avançar.',
          'chapter-locked': 'Esta etapa ainda está bloqueada pelo capítulo.',
          'contract-evidence': 'Esta etapa exige evidência do módulo responsável, não texto livre.',
          'invalid-evidence': 'A evidência do módulo está incompleta.',
          dependencies: 'Conclua as etapas anteriores antes desta.',
        }[result.reason] || 'Não foi possível avançar.');
      }
      persist();
      render();
      return result.ok;
    },
    skip(stepId, reason) {
      if (destroyed) return false;
      const result = skipStep(cycle, stepId, reason || 'Etapa opcional pulada no painel');
      if (result.ok) {
        cycle = result.cycle;
        setNotice('ok', `${result.step?.label || stepId}: etapa opcional pulada.`);
      } else {
        setNotice('warn', result.reason === 'not-optional'
          ? 'Só etapas opcionais podem ser puladas.'
          : 'Não foi possível pular esta etapa.');
      }
      persist();
      render();
      return result.ok;
    },
    setChapter(chapter) {
      if (destroyed) return null;
      cycle = unlockChapter(cycle, chapter);
      persist();
      render();
      return cycle.chapter;
    },
    reset(seedValue) {
      if (destroyed) return false;
      cycle = createEventCycle(phaseId, Number.isFinite(Number(seedValue)) ? Number(seedValue) : seed, opts.chapter ? { chapter: opts.chapter } : {});
      drafts.clear();
      notice = null;
      persist();
      render();
      return true;
    },
    destroy() {
      if (destroyed) return false;
      destroyed = true;
      if (root && typeof root.removeEventListener === 'function') root.removeEventListener('click', onClick);
      if (root?.parentNode) root.parentNode.removeChild(root);
      if (ownsStyle && style?.parentNode) style.parentNode.removeChild(style);
      return true;
    },
  };

  if (!canUseDom) return api;

  style = doc.getElementById('eventCycleStyles');
  if (!style) {
    style = doc.createElement('style');
    style.id = 'eventCycleStyles';
    style.textContent = CSS;
    (doc.head || doc.documentElement).append(style);
    ownsStyle = true;
  }

  root = doc.createElement('section');
  root.id = 'eventCycle';
  root.className = 'ec';
  root.setAttribute('role', 'region');
  root.setAttribute('aria-label', 'Ciclo completo do evento');
  const host = opts.host || doc.body;
  host.append(root);

  function captureDrafts() {
    if (!root?.querySelectorAll) return;
    root.querySelectorAll('[data-ec-evidence]').forEach((input) => {
      const id = input.getAttribute('data-ec-evidence');
      if (id && typeof input.value === 'string') drafts.set(id, input.value);
    });
  }

  function render() {
    if (destroyed || !root) return;
    captureDrafts();
    const summary = cycleSummary(cycle);
    root.dataset.progress = String(summary.progress);
    root.dataset.complete = String(summary.complete);
    const rows = cycle.steps.map((step, index) => stepRowHtml(step, index, { can: canAdvance(cycle, step.id), drafts })).join('');
    root.innerHTML = shellHtml(summary, rows, notice, phaseId);
  }

  function onClick(event) {
    const target = event.target?.closest?.('[data-ec-advance],[data-ec-skip]');
    if (!target || !root.contains(target)) return;
    const advanceId = target.getAttribute('data-ec-advance');
    if (advanceId) {
      const input = root.querySelector(`[data-ec-evidence="${advanceId}"]`);
      const evidence = input?.value ?? drafts.get(advanceId) ?? '';
      api.advance(advanceId, evidence);
      return;
    }
    const skipId = target.getAttribute('data-ec-skip');
    if (skipId) api.skip(skipId);
  }

  root.addEventListener('click', onClick);
  render();
  return api;
}
