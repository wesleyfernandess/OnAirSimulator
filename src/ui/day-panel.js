// Dia do evento (#17): painel autônomo com relógio comprimido, agenda do briefing,
// notificações de EVENT_TEMPLATES e resumo final.
//
// O módulo NÃO escreve na carreira e NÃO edita app.js/index.html. O integrador monta:
//   import { mountDayPanel } from './ui/day-panel.js';
//   const panel = mountDayPanel({ phaseId: localStorage.getItem('onair-fase-atual') });
//
// Persistência: `onair-dia-evento-<fase>` guarda o dia, o tempo decorrido e os prazos
// perdidos. Assim o mesmo evento é retomado depois de um reload, sem sortear outro dia
// e sem aplicar duas vezes uma escolha.
//
// Funções puras exportadas (testáveis sem DOM): formatClock, eventCard, dayState, summaryCard.

import {
  DEFAULT_DURATION_MIN,
  createDay,
  daySummary,
  resolveEvent,
} from '../data/events.js';
import { BRIEFINGS } from '../data/briefings.js';

export const DAY_PANEL_VERSION = 1;
export const DAY_STORAGE_PREFIX = 'onair-dia-evento-';
export const EVENT_START_MIN = 14 * 60; // 14:00, início do programa
export const SETUP_START_MIN = 8 * 60; // 08:00, montagem
export const SETUP_END_MIN = 12 * 60; // 12:00
export const LUNCH_END_MIN = 13 * 60; // 13:00
export const TEARDOWN_MIN = 90; // desmontagem depois do programa
export const SPEEDS = [1, 4, 40];
export const DEFAULT_SPEED = 40;
// Janela para responder um acontecimento. O prazo é medido no relógio do dia, não em segundos reais:
// pausar congela a contagem e 40x anda 40 vezes mais rápido.
export const RESPONSE_WINDOW_MIN = 30;

const number = (value, fallback = 0) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
};
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export function dayStorageKey(phaseId) {
  return `${DAY_STORAGE_PREFIX}${phaseId || 'f1-forum'}`;
}

export function formatClock(minutes) {
  const total = Math.round(number(minutes, 0));
  const wrapped = ((total % (24 * 60)) + (24 * 60)) % (24 * 60);
  const hh = String(Math.floor(wrapped / 60)).padStart(2, '0');
  const mm = String(wrapped % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[char]));

const money = (value) => {
  const n = Math.round(number(value, 0));
  return `${n < 0 ? '-$' : '$'} ${Math.abs(n).toLocaleString('pt-BR')}`;
};

const typeLabel = (type) => ({
  question: 'Pergunta',
  request: 'Pedido',
  incident: 'Imprevisto',
}[type] || 'Acontecimento');

// Agenda fixa do dia. O programa começa às 14:00 e ocupa `durationMin`; por isso as fases
// anteriores aparecem concluídas quando o painel abre e a desmontagem entra depois.
export function agendaFor(day) {
  const duration = Math.max(1, Math.round(number(day?.durationMin, DEFAULT_DURATION_MIN)));
  return [
    { id: 'montagem', label: 'Montagem', startMin: SETUP_START_MIN, endMin: SETUP_END_MIN, detail: 'Estrutura, cabos e energia' },
    { id: 'almoco', label: 'Almoço', startMin: SETUP_END_MIN, endMin: LUNCH_END_MIN, detail: 'Pausa da equipe' },
    { id: 'ensaio', label: 'Ensaio', startMin: LUNCH_END_MIN, endMin: EVENT_START_MIN, detail: 'Passagem de retorno e câmeras' },
    { id: 'evento', label: 'Evento', startMin: EVENT_START_MIN, endMin: EVENT_START_MIN + duration, detail: `${duration} min de programa` },
    {
      id: 'desmontagem',
      label: 'Desmontagem',
      startMin: EVENT_START_MIN + duration,
      endMin: EVENT_START_MIN + duration + TEARDOWN_MIN,
      detail: 'Recolher e conferir o material',
    },
  ];
}

export function dayState(day, elapsedMin = 0) {
  const source = day && typeof day === 'object' ? day : {};
  const durationMin = Math.max(1, Math.round(number(source.durationMin, DEFAULT_DURATION_MIN)));
  const totalMin = durationMin + TEARDOWN_MIN;
  const elapsed = clamp(number(elapsedMin, 0), 0, totalMin);
  const nowAbs = EVENT_START_MIN + elapsed;
  const summary = daySummary(source);

  const agenda = agendaFor(source).map((block) => ({
    ...block,
    startClock: formatClock(block.startMin),
    endClock: formatClock(block.endMin),
    status: nowAbs >= block.endMin ? 'done' : nowAbs >= block.startMin ? 'current' : 'next',
  }));
  const currentBlock = agenda.find((block) => block.status === 'current') || null;

  const events = Array.isArray(source.agenda) ? source.agenda : [];
  const due = events
    .filter((event) => event && event.status !== 'resolved' && number(event.atMin, Infinity) <= elapsed)
    .sort((a, b) => number(a.atMin) - number(b.atMin) || String(a.id).localeCompare(String(b.id)))
    .map((event) => ({ id: event.id, title: event.title, type: event.type, atMin: number(event.atMin) }));
  const nextEvent = events
    .filter((event) => event && event.status !== 'resolved' && number(event.atMin, Infinity) > elapsed)
    .sort((a, b) => number(a.atMin) - number(b.atMin) || String(a.id).localeCompare(String(b.id)))
    .map((event) => ({ id: event.id, title: event.title, type: event.type, atMin: number(event.atMin) }))[0] || null;

  return {
    phaseId: typeof source.phaseId === 'string' ? source.phaseId : '',
    durationMin,
    teardownMin: TEARDOWN_MIN,
    totalMin,
    elapsedMin: elapsed,
    clock: formatClock(nowAbs),
    progress: totalMin > 0 ? elapsed / totalMin : 0,
    ended: elapsed >= totalMin,
    eventEnded: elapsed >= durationMin,
    agenda,
    currentBlock,
    due,
    nextEvent,
    summary,
  };
}

const effectText = (effect) => {
  const e = effect && typeof effect === 'object' ? effect : {};
  const parts = [];
  const signed = (value) => `${number(value) > 0 ? '+' : ''}${Math.round(number(value))}`;
  if (number(e.satisfaction)) parts.push(`${signed(e.satisfaction)} cliente`);
  if (number(e.teamSatisfaction)) parts.push(`${signed(e.teamSatisfaction)} equipe`);
  if (number(e.cashDelta)) parts.push(`${number(e.cashDelta) < 0 ? '-' : '+'}${money(Math.abs(number(e.cashDelta)))}`);
  if (number(e.addon)) parts.push(`+${money(e.addon)} aditivo`);
  if (number(e.extraMinutes)) parts.push(`+${Math.round(number(e.extraMinutes))} min`);
  if (Array.isArray(e.needsEquipment) && e.needsEquipment.length) parts.push(`precisa: ${e.needsEquipment.join(', ')}`);
  return parts.join(' · ');
};

// Card de uma notificação. `remainingMin`/`windowMin` alimentam a barra e a contagem.
export function eventCard(event, options = {}) {
  if (!event || typeof event !== 'object' || event.id == null) return '';
  const opts = options && typeof options === 'object' ? options : {};
  const windowMin = Math.max(1, number(opts.windowMin, RESPONSE_WINDOW_MIN));
  const remaining = clamp(number(opts.remainingMin, windowMin), 0, windowMin);
  const pct = Math.round((remaining / windowMin) * 100);
  const clock = opts.clock || formatClock(EVENT_START_MIN + number(event.atMin));
  const choices = Array.isArray(event.options) ? event.options : [];
  const choicesHtml = choices.map((choice) => {
    if (!choice || choice.id == null) return '';
    const effect = effectText(choice.effect);
    return `<button type="button" class="dp-option" data-action="choice" data-event="${escapeHtml(event.id)}" data-choice="${escapeHtml(choice.id)}">
      <span class="dp-option-label">${escapeHtml(choice.label)}</span>
      <span class="dp-option-hint">${escapeHtml(choice.hint)}</span>
      ${effect ? `<span class="dp-option-effect">${escapeHtml(effect)}</span>` : ''}
    </button>`;
  }).join('');

  return `<article class="dp-event" data-event="${escapeHtml(event.id)}" aria-label="${escapeHtml(typeLabel(event.type))}: ${escapeHtml(event.title)}">
    <div class="dp-event-head">
      <span class="dp-kind dp-kind-${escapeHtml(event.type || 'event')}">${escapeHtml(typeLabel(event.type))}</span>
      <span class="dp-event-at">${escapeHtml(clock)}</span>
      <span class="dp-sla" data-dp-sla>${formatClock(remaining)}</span>
    </div>
    <h4>${escapeHtml(event.title)}</h4>
    <p>${escapeHtml(event.prompt)}</p>
    <div class="dp-sla-bar" role="progressbar" aria-label="Prazo para responder" aria-valuemin="0" aria-valuemax="${windowMin}" aria-valuenow="${Math.round(remaining)}">
      <i data-dp-sla-bar style="width:${pct}%"></i>
    </div>
    <div class="dp-options">${choicesHtml}</div>
  </article>`;
}

export function summaryCard(summary) {
  const s = summary && typeof summary === 'object' ? summary : {};
  const pending = Array.isArray(s.pending) ? s.pending : [];
  const pendingHtml = pending.length
    ? `<ul class="dp-pending">${pending.slice(0, 5).map((event) => `<li><b>${escapeHtml(event.title)}</b><span>${escapeHtml(formatClock(EVENT_START_MIN + number(event.atMin)))}</span></li>`).join('')}${pending.length > 5 ? `<li class="more">+${pending.length - 5} outra(s) pendência(s)</li>` : ''}</ul>`
    : '<p class="dp-clear">Nenhuma pendência: todos os acontecimentos foram respondidos.</p>';

  return `<section class="dp-result" aria-label="Resumo final do dia">
    <div class="dp-result-head"><h4>Fim do dia</h4><span>${Number(s.resolvedCount) || 0}/${Number(s.total) || 0} respondidos</span></div>
    <div class="dp-result-grid">
      <div><span>Satisfação do cliente</span><b>${Math.round(number(s.satisfaction))}/100</b></div>
      <div><span>Satisfação da equipe</span><b>${Math.round(number(s.teamSatisfaction))}/100</b></div>
      <div><span>Aditivos</span><b>${escapeHtml(money(s.addons))}</b></div>
      <div><span>Caixa do dia</span><b class="${number(s.cashDelta) < 0 ? 'neg' : 'pos'}">${escapeHtml(money(s.cashDelta))}</b></div>
      <div><span>Tempo extra</span><b>+${Math.round(number(s.extraMinutes))} min</b></div>
      <div><span>Pendências</span><b>${pending.length}</b></div>
    </div>
    ${pendingHtml}
  </section>`;
}

const safeStorage = (win) => {
  try { return win?.localStorage || null; } catch { return null; }
};

function readSaved(storage, phaseId) {
  if (!storage) return null;
  try {
    const saved = JSON.parse(storage.getItem(dayStorageKey(phaseId)) || 'null');
    if (!saved || saved.version !== DAY_PANEL_VERSION) return null;
    if (saved.phaseId !== phaseId || !saved.day || !Array.isArray(saved.day.agenda)) return null;
    return saved;
  } catch { return null; }
}

function writeSaved(storage, phaseId, day, elapsedMin, expired, ended) {
  if (!storage) return false;
  try {
    storage.setItem(dayStorageKey(phaseId), JSON.stringify({
      version: DAY_PANEL_VERSION,
      phaseId,
      day,
      elapsedMin: Math.round(elapsedMin * 100) / 100,
      expired: [...expired],
      ended,
      savedAt: Date.now(),
    }));
    return true;
  } catch { return false; }
}

const CSS = `
#dayPanel{--dp-bg:#101318;--dp-card:#151a21;--dp-line:#3a4452;--dp-ink:#f2f4f8;--dp-mute:#9aa4b2;--dp-amb:#ffb21e;--dp-grn:#7ee787;--dp-red:#ff8a80;position:fixed;right:12px;bottom:12px;z-index:70;width:min(360px,calc(100vw - 16px));max-height:min(78vh,760px);display:flex;flex-direction:column;background:var(--dp-bg);border:1px solid var(--dp-line);border-radius:14px;box-shadow:0 18px 50px #000b;color:var(--dp-ink);font-family:Barlow,"Segoe UI",sans-serif;box-sizing:border-box;overflow:hidden}
#dayPanel *{box-sizing:border-box}
#dayPanel .dp-head{display:flex;align-items:center;gap:8px;padding:10px 12px;border-bottom:1px solid var(--dp-line);background:linear-gradient(180deg,#18202a,#101318);min-width:0}
#dayPanel .dp-head-copy{flex:1;min-width:0}
#dayPanel .dp-kicker{margin:0;color:var(--dp-amb);font:600 14px/1.1 "Barlow Condensed",sans-serif;letter-spacing:.03em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#dayPanel h3{margin:1px 0 0;font-size:16px;line-height:1.15;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#dayPanel .dp-clock-wrap{display:flex;flex-direction:column;align-items:flex-end;min-width:64px}
#dayPanel .dp-clock{font:700 25px/1 "Barlow Condensed",sans-serif;color:var(--dp-amb);font-variant-numeric:tabular-nums}
#dayPanel .dp-speed-label{color:var(--dp-mute);font-size:11px;line-height:1.2}
#dayPanel .dp-icon-btn{width:38px;height:38px;min-height:38px;border-radius:9px;border:1px solid var(--dp-line);background:var(--dp-card);color:var(--dp-ink);font:700 18px/1 sans-serif;cursor:pointer;display:grid;place-items:center;flex:none;touch-action:manipulation}
#dayPanel .dp-icon-btn:hover,#dayPanel .dp-icon-btn:focus-visible{border-color:var(--dp-amb);outline:none}
#dayPanel .dp-body{overflow-y:auto;overflow-x:hidden;padding:0 12px 12px;min-width:0;scrollbar-width:thin;scrollbar-color:var(--dp-line) transparent}
#dayPanel .dp-progress{height:5px;border-radius:99px;background:#242a33;overflow:hidden;margin:8px 0 10px}
#dayPanel .dp-progress i{display:block;height:100%;background:linear-gradient(90deg,var(--dp-amb),#ff7a59);transition:width .25s linear}
#dayPanel .dp-stats{display:grid;grid-template-columns:1fr 1fr;gap:7px;margin:0 0 9px}
#dayPanel .dp-stat{min-width:0;padding:6px 8px;border:1px solid #2a323d;border-radius:8px;background:var(--dp-card)}
#dayPanel .dp-stat span{display:block;color:var(--dp-mute);font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#dayPanel .dp-stat b{display:block;font:700 18px/1.1 "Barlow Condensed",sans-serif;color:var(--dp-ink)}
#dayPanel .dp-stat .bar{height:3px;margin-top:4px;border-radius:99px;background:#242a33;overflow:hidden}
#dayPanel .dp-stat .bar i{display:block;height:100%;background:var(--dp-grn)}
#dayPanel .dp-stat.team .bar i{background:#57b6ff}
#dayPanel .dp-sec-title{margin:0 0 5px;color:var(--dp-mute);font:600 11px/1.1 "Barlow Condensed",sans-serif;text-transform:uppercase;letter-spacing:.08em}
#dayPanel .dp-agenda{list-style:none;margin:0 0 8px;padding:0;display:grid;gap:1px}
#dayPanel .dp-agenda li{display:grid;grid-template-columns:9px minmax(0,1fr) auto;align-items:center;gap:6px;min-height:22px;padding:2px 5px;border-radius:6px;color:#c3cad4;font-size:12px;min-width:0}
#dayPanel .dp-agenda .dot{width:7px;height:7px;border-radius:50%;background:#59606b;flex:none}
#dayPanel .dp-agenda .lbl{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#dayPanel .dp-agenda .tm{color:var(--dp-mute);font-size:11px;font-variant-numeric:tabular-nums;white-space:nowrap}
#dayPanel .dp-agenda li.done{opacity:.55}
#dayPanel .dp-agenda li.done .dot{background:var(--dp-grn)}
#dayPanel .dp-agenda li.current{background:#1d2630;color:var(--dp-ink);box-shadow:inset 2px 0 0 var(--dp-amb)}
#dayPanel .dp-agenda li.current .dot{background:var(--dp-amb);box-shadow:0 0 0 3px #ffb21e2e}
#dayPanel .dp-agenda li.current .tm{color:var(--dp-amb)}
#dayPanel .dp-live{min-width:0}
#dayPanel .dp-event{margin:0;padding:9px;border:1px solid #6b5520;border-radius:10px;background:linear-gradient(180deg,#241d0e,#171b21);min-width:0}
#dayPanel .dp-event-head{display:flex;align-items:center;gap:6px;min-width:0}
#dayPanel .dp-kind{padding:2px 6px;border-radius:99px;background:#3a2c0d;color:#ffd479;font:700 10px/1.4 "Barlow Condensed",sans-serif;text-transform:uppercase;letter-spacing:.05em;white-space:nowrap}
#dayPanel .dp-kind-incident{background:#3d1717;color:#ffb4aa}
#dayPanel .dp-kind-request{background:#12324a;color:#9bdcff}
#dayPanel .dp-event-at{margin-left:auto;color:var(--dp-mute);font-size:11px;font-variant-numeric:tabular-nums;white-space:nowrap}
#dayPanel .dp-sla{color:#ffd479;font:700 13px/1 "Barlow Condensed",sans-serif;font-variant-numeric:tabular-nums;white-space:nowrap}
#dayPanel .dp-event h4{margin:6px 0 3px;font-size:17px;line-height:1.15}
#dayPanel .dp-event p{margin:0 0 6px;color:#d7dbe2;font-size:12.5px;line-height:1.35}
#dayPanel .dp-sla-bar{height:4px;border-radius:99px;background:#242a33;overflow:hidden;margin:0 0 7px}
#dayPanel .dp-sla-bar i{display:block;height:100%;background:linear-gradient(90deg,#ffb21e,#ff7a59);transition:width .3s linear}
#dayPanel .dp-options{display:grid;gap:5px}
#dayPanel .dp-option{width:100%;min-height:44px;padding:7px 8px;border:1px solid #46505e;border-radius:8px;background:#20262f;color:var(--dp-ink);text-align:left;cursor:pointer;font:inherit;touch-action:manipulation}
#dayPanel .dp-option:hover,#dayPanel .dp-option:focus-visible{border-color:var(--dp-amb);background:#2a2414;outline:none}
#dayPanel .dp-option-label{display:block;font-size:13px;font-weight:700;line-height:1.2}
#dayPanel .dp-option-hint{display:block;margin-top:2px;color:#b8c0cb;font-size:11.5px;line-height:1.25}
#dayPanel .dp-option-effect{display:block;margin-top:3px;color:#ffd479;font-size:11px;line-height:1.2}
#dayPanel .dp-idle{margin:0;padding:10px;border:1px dashed #3a4452;border-radius:9px;background:#12161c;color:var(--dp-mute);font-size:12px;line-height:1.35}
#dayPanel .dp-idle b{display:block;color:var(--dp-ink);font-size:13px;margin-bottom:2px}
#dayPanel .dp-notice{margin:0 0 7px;padding:6px 8px;border-radius:7px;font-size:12px;line-height:1.3}
#dayPanel .dp-notice.ok{border:1px solid #2c6b45;background:#10251a;color:#b7f7c8}
#dayPanel .dp-notice.warn{border:1px solid #6b5520;background:#251d0d;color:#ffe0a3}
#dayPanel .dp-result{padding:9px;border:1px solid #2c6b45;border-radius:10px;background:#101f16;min-width:0}
#dayPanel .dp-result-head{display:flex;align-items:baseline;gap:8px;margin-bottom:6px}
#dayPanel .dp-result-head h4{margin:0;font-size:18px;color:#b7f7c8}
#dayPanel .dp-result-head span{margin-left:auto;color:var(--dp-mute);font-size:11px}
#dayPanel .dp-result-grid{display:grid;grid-template-columns:1fr 1fr;gap:5px 8px}
#dayPanel .dp-result-grid span{display:block;color:var(--dp-mute);font-size:10.5px;line-height:1.15}
#dayPanel .dp-result-grid b{display:block;font:700 15px/1.2 "Barlow Condensed",sans-serif;color:var(--dp-ink)}
#dayPanel .dp-result-grid b.pos{color:var(--dp-grn)}
#dayPanel .dp-result-grid b.neg{color:var(--dp-red)}
#dayPanel .dp-pending{list-style:none;margin:7px 0 0;padding:6px 0 0;border-top:1px solid #2c6b45;display:grid;gap:3px;max-height:100px;overflow:auto}
#dayPanel .dp-pending li{display:flex;gap:8px;font-size:11.5px;line-height:1.25;color:#d7dbe2}
#dayPanel .dp-pending li span{margin-left:auto;color:var(--dp-mute);font-variant-numeric:tabular-nums;white-space:nowrap}
#dayPanel .dp-pending li.more{color:var(--dp-mute)}
#dayPanel .dp-clear{margin:7px 0 0;color:#b7f7c8;font-size:11.5px;line-height:1.3}
#dayPanel .dp-controls{display:flex;align-items:center;gap:6px;padding-top:8px;margin-top:2px;border-top:1px solid var(--dp-line);position:sticky;bottom:0;background:var(--dp-bg)}
#dayPanel .dp-main{flex:1;min-width:0;min-height:40px;height:40px;padding:0 10px;border-radius:8px;border:1px solid var(--dp-amb);background:var(--dp-amb);color:#231700;font:700 14px/1 "Barlow Condensed",sans-serif;cursor:pointer;touch-action:manipulation}
#dayPanel .dp-main:hover,#dayPanel .dp-main:focus-visible{filter:brightness(1.08);outline:none}
#dayPanel .dp-main[disabled]{background:#2b3039;border-color:#3a4452;color:#8a929d;cursor:default}
#dayPanel .dp-speeds{display:flex;gap:3px;flex:none}
#dayPanel .dp-speeds button{min-width:36px;min-height:36px;padding:0 5px;border:1px solid var(--dp-line);border-radius:7px;background:var(--dp-card);color:var(--dp-mute);font:700 12px/1 "Barlow Condensed",sans-serif;cursor:pointer;touch-action:manipulation}
#dayPanel .dp-speeds button.on{border-color:var(--dp-amb);color:var(--dp-amb);background:#2a2414}
#dayPanel .dp-speeds button:hover,#dayPanel .dp-speeds button:focus-visible{outline:none;border-color:var(--dp-amb)}
#dayPanel .dp-foot{display:flex;align-items:center;gap:8px;margin-top:6px;color:var(--dp-mute);font-size:10.5px;line-height:1.2}
#dayPanel .dp-foot span:last-child{margin-left:auto;text-align:right}
#dayPanel[data-collapsed="true"]{width:auto;max-width:calc(100vw - 16px)}
#dayPanel[data-collapsed="true"] .dp-body{display:none}
#dayPanel[data-collapsed="true"] .dp-head-copy{display:none}
#dayPanel[data-collapsed="true"] .dp-clock-wrap{flex-direction:row;align-items:baseline;gap:5px;min-width:0}
#dayPanel[data-collapsed="true"] .dp-head{padding:7px 8px}
#dayPanel[data-collapsed="true"] .dp-speed-label{font-size:10px}
@media(max-width:520px){
  #dayPanel{right:8px;bottom:8px;width:calc(100vw - 16px);max-height:min(72vh,620px)}
  #dayPanel .dp-head{padding:8px 10px}
  #dayPanel .dp-clock{font-size:23px}
  #dayPanel .dp-body{padding:0 10px 10px}
  #dayPanel .dp-event h4{font-size:16px}
}
@media(max-width:399px){
  #dayPanel{right:6px;bottom:6px;width:calc(100vw - 12px);max-height:min(70vh,580px)}
  #dayPanel .dp-head-copy .dp-kicker{font-size:12px}
  #dayPanel .dp-result-grid{grid-template-columns:1fr 1fr}
}
@media(prefers-reduced-motion:reduce){
  #dayPanel .dp-progress i,#dayPanel .dp-sla-bar i{transition:none}
}
`;

const shell = () => `<header class="dp-head">
  <div class="dp-head-copy"><p class="dp-kicker">Dia do evento</p><h3 id="dpPhase">Fase</h3></div>
  <div class="dp-clock-wrap"><span class="dp-clock" id="dpClock">14:00</span><span class="dp-speed-label" id="dpSpeedLabel">40x · pausado</span></div>
  <button type="button" class="dp-icon-btn" id="dpCollapse" data-action="collapse" aria-expanded="true" aria-label="Recolher painel do dia">−</button>
</header>
<div class="dp-body">
  <div class="dp-progress" role="progressbar" aria-label="Progresso do dia" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i id="dpProgress"></i></div>
  <div class="dp-stats">
    <div class="dp-stat"><span>Satisfação do cliente</span><b id="dpClientVal">80</b><div class="bar"><i id="dpClientBar" style="width:80%"></i></div></div>
    <div class="dp-stat team"><span>Satisfação da equipe</span><b id="dpTeamVal">80</b><div class="bar"><i id="dpTeamBar" style="width:80%"></i></div></div>
  </div>
  <p class="dp-sec-title">Agenda do briefing</p>
  <ul class="dp-agenda" id="dpAgenda" aria-label="Agenda do dia"></ul>
  <div class="dp-live" id="dpLive" aria-live="polite"></div>
  <div class="dp-controls">
    <button type="button" class="dp-main" id="dpToggle" data-action="toggle">Iniciar</button>
    <div class="dp-speeds" role="group" aria-label="Velocidade do relógio">
      <button type="button" data-action="speed" data-speed="1" aria-label="Velocidade 1x">1x</button>
      <button type="button" data-action="speed" data-speed="4" aria-label="Velocidade 4x">4x</button>
      <button type="button" data-action="speed" data-speed="40" aria-label="Velocidade 40x">40x</button>
    </div>
  </div>
  <div class="dp-foot"><span id="dpFooterLeft">Começa pausado</span><span id="dpFooterRight">1x = tempo real</span></div>
</div>`;

const REGISTRY = new WeakMap();

function noopApi(phaseId, state) {
  return {
    phaseId,
    root: null,
    destroyed: false,
    start() { return false; },
    pause() { return false; },
    open() {},
    close() {},
    setSpeed() { return DEFAULT_SPEED; },
    advance() {},
    state,
    destroy() {},
  };
}

export function mountDayPanel(options = {}) {
  const opts = options && typeof options === 'object' ? options : {};
  const doc = opts.doc ?? (typeof document !== 'undefined' ? document : null);
  const win = opts.win ?? (typeof window !== 'undefined' ? window : null);
  const storage = opts.storage === undefined ? safeStorage(win) : opts.storage;
  const phaseId = (() => {
    if (typeof opts.phaseId === 'string' && opts.phaseId) return opts.phaseId;
    try { return storage?.getItem('onair-fase-atual') || 'f1-forum'; } catch { return 'f1-forum'; }
  })();
  const phaseLabel = (() => {
    const brief = BRIEFINGS.find((item) => item && item.id === phaseId);
    if (!brief || typeof brief.title !== 'string') return phaseId;
    const parts = brief.title.split(' · ');
    return parts.length > 1 ? parts.slice(1).join(' · ') : brief.title;
  })();

  const canUseDom = Boolean(doc && doc.body && typeof doc.createElement === 'function');
  // Destruir a instância anterior ANTES de ler o save: o destroy pode gravar o ponto
  // atual do dia, e o novo mount precisa enxergar esse ponto se for retomar o evento.
  const previous = canUseDom ? REGISTRY.get(doc) : null;
  if (previous && !previous.destroyed) previous.destroy();

  const saved = readSaved(storage, phaseId);
  const durationMin = Math.max(1, Math.round(number(
    saved?.day?.durationMin ?? opts.durationMin,
    DEFAULT_DURATION_MIN,
  )));
  const seed = Math.floor(number(saved?.day?.seed ?? opts.seed, 1));
  let day = saved?.day && Array.isArray(saved.day.agenda)
    ? saved.day
    : createDay(phaseId, durationMin, seed);
  let elapsedMin = clamp(number(saved?.elapsedMin, 0), 0, durationMin + TEARDOWN_MIN);
  const expired = new Set(
    (Array.isArray(saved?.expired) ? saved.expired : []).filter((id) => typeof id === 'string'),
  );
  const surfacedAt = new Map();
  let running = false;
  let speed = DEFAULT_SPEED;
  let timer = null;
  let lastTick = 0;
  let lastPersistedElapsed = elapsedMin;
  let notice = null;
  let noticeTimer = null;
  let collapsed = opts.collapsed === true;
  let destroyed = false;
  let lastLiveSignature = '';
  let lastAgendaSignature = '';

  if (!canUseDom) {
    return noopApi(phaseId, () => {
      const state = dayState(day, elapsedMin);
      return { ...state, running, speed, phaseId, expired: [...expired], ended: state.ended };
    });
  }

  let style = doc.getElementById('dayPanelStyles');
  let ownsStyle = false;
  if (!style) {
    style = doc.createElement('style');
    style.id = 'dayPanelStyles';
    style.textContent = CSS;
    (doc.head || doc.documentElement || doc.body).append(style);
    ownsStyle = true;
  }

  const root = doc.createElement('aside');
  root.id = 'dayPanel';
  root.className = 'dp';
  root.dataset.collapsed = String(collapsed);
  root.setAttribute('role', 'region');
  root.setAttribute('aria-label', 'Dia do evento');
  root.innerHTML = shell();
  doc.body.append(root);

  const el = {
    phase: root.querySelector('#dpPhase'),
    clock: root.querySelector('#dpClock'),
    speedLabel: root.querySelector('#dpSpeedLabel'),
    collapse: root.querySelector('#dpCollapse'),
    progress: root.querySelector('#dpProgress'),
    clientVal: root.querySelector('#dpClientVal'),
    teamVal: root.querySelector('#dpTeamVal'),
    clientBar: root.querySelector('#dpClientBar'),
    teamBar: root.querySelector('#dpTeamBar'),
    agenda: root.querySelector('#dpAgenda'),
    live: root.querySelector('#dpLive'),
    toggle: root.querySelector('#dpToggle'),
    footerLeft: root.querySelector('#dpFooterLeft'),
    footerRight: root.querySelector('#dpFooterRight'),
  };

  const totalMin = () => Math.max(1, number(day.durationMin, durationMin)) + TEARDOWN_MIN;
  const duration = () => Math.max(1, number(day.durationMin, durationMin));

  function stopTimer() {
    if (timer && win?.clearInterval) win.clearInterval(timer);
    timer = null;
  }

  function armTimer() {
    stopTimer();
    if (!running || destroyed || doc.hidden) return;
    if (!win || typeof win.setInterval !== 'function') return;
    timer = win.setInterval(tick, 1000);
  }

  function persist() {
    lastPersistedElapsed = elapsedMin;
    return writeSaved(storage, phaseId, day, elapsedMin, expired, elapsedMin >= totalMin());
  }

  function hasProgress() {
    return elapsedMin > 0
      || (Array.isArray(day.log) && day.log.length > 0)
      || expired.size > 0;
  }

  function setNotice(kind, text) {
    notice = { kind, text };
    if (noticeTimer && win?.clearTimeout) win.clearTimeout(noticeTimer);
    if (win && typeof win.setTimeout === 'function') {
      noticeTimer = win.setTimeout(() => {
        notice = null;
        noticeTimer = null;
        if (!destroyed) render();
      }, 7000);
    }
  }

  function nextDueEvent() {
    if (elapsedMin >= duration()) return null;
    const list = (Array.isArray(day.agenda) ? day.agenda : [])
      .filter((event) => event && event.status !== 'resolved' && !expired.has(event.id))
      .filter((event) => number(event.atMin, Infinity) <= elapsedMin)
      .sort((a, b) => number(a.atMin) - number(b.atMin) || String(a.id).localeCompare(String(b.id)));
    return list[0] || null;
  }

  // Só o acontecimento que está na tela consome prazo. Os que esperam na fila começam
  // a contar quando chegam à frente, para não nascerem já vencidos depois de um avanço.
  function expireOverdue() {
    for (let guard = 0; guard < 100; guard += 1) {
      const event = nextDueEvent();
      if (!event) return;
      if (!surfacedAt.has(event.id)) {
        surfacedAt.set(event.id, elapsedMin);
        return;
      }
      const deadline = Math.min(duration(), surfacedAt.get(event.id) + RESPONSE_WINDOW_MIN);
      if (elapsedMin + 1e-9 < deadline) return;
      expired.add(event.id);
      surfacedAt.delete(event.id);
      persist();
      setNotice('warn', `Prazo perdido: ${event.title}. O acontecimento ficou como pendência.`);
    }
  }

  function remainingFor(event) {
    const start = surfacedAt.has(event.id) ? surfacedAt.get(event.id) : elapsedMin;
    const deadline = Math.min(duration(), start + RESPONSE_WINDOW_MIN);
    return Math.max(0, deadline - elapsedMin);
  }

  function idleHtml(state) {
    if (state.eventEnded && !state.ended) {
      return '<div class="dp-idle"><b>Programa encerrado</b><span>Desmontagem em andamento. O resumo fecha ao fim da desmontagem.</span></div>';
    }
    if (state.ended) return '';
    const next = state.nextEvent;
    if (next) {
      return `<div class="dp-idle"><b>Próximo acontecimento</b><span>${escapeHtml(formatClock(EVENT_START_MIN + next.atMin))} · ${escapeHtml(next.title)}</span><span>Use 40x para chegar mais rápido; o prazo só corre enquanto o dia anda.</span></div>`;
    }
    return '<div class="dp-idle"><b>Sem acontecimentos previstos</b><span>A equipe segue o briefing até a desmontagem.</span></div>';
  }

  function renderLive(state) {
    const active = state.eventEnded ? null : nextDueEvent();
    if (active) expireOverdue();
    const current = state.eventEnded ? null : nextDueEvent();
    const ended = state.ended;
    const pendingCount = state.summary.pendingCount;

    const signature = ended
      ? `end:${state.summary.resolvedCount}:${state.summary.pendingCount}:${state.summary.satisfaction}:${state.summary.addons}:${notice?.text || ''}`
      : `live:${current?.id || 'idle'}:${notice?.text || ''}:${state.eventEnded ? 'teardown' : ''}`;

    if (signature !== lastLiveSignature) {
      lastLiveSignature = signature;
      const noticeHtml = notice ? `<div class="dp-notice ${notice.kind === 'warn' ? 'warn' : 'ok'}" role="status">${escapeHtml(notice.text)}</div>` : '';
      let main = '';
      if (ended) main = summaryCard(state.summary);
      else if (current) {
        main = eventCard(current, {
          remainingMin: remainingFor(current),
          windowMin: RESPONSE_WINDOW_MIN,
          clock: formatClock(EVENT_START_MIN + number(current.atMin)),
        });
      } else main = idleHtml(state);
      el.live.innerHTML = noticeHtml + main;
    }

    if (current) {
      const remaining = remainingFor(current);
      const pct = Math.round((remaining / RESPONSE_WINDOW_MIN) * 100);
      const sla = el.live.querySelector('[data-dp-sla]');
      if (sla) sla.textContent = formatClock(remaining);
      const bar = el.live.querySelector('[data-dp-sla-bar]');
      if (bar) bar.style.width = `${clamp(pct, 0, 100)}%`;
      const progress = el.live.querySelector('.dp-sla-bar');
      if (progress) progress.setAttribute('aria-valuenow', String(Math.round(remaining)));
    }
    return { active: current, pendingCount };
  }

  function render() {
    if (destroyed) return;
    const state = dayState(day, elapsedMin);
    const summary = state.summary;

    el.phase.textContent = phaseLabel;
    el.phase.title = phaseId;
    el.clock.textContent = state.clock;
    el.speedLabel.textContent = `${speed}x · ${running ? 'rodando' : state.ended ? 'encerrado' : 'pausado'}`;
    el.toggle.textContent = state.ended ? 'Encerrado' : running ? 'Pausar' : 'Iniciar';
    el.toggle.disabled = state.ended;
    el.collapse.setAttribute('aria-expanded', String(!collapsed));
    el.collapse.textContent = collapsed ? '+' : '−';
    root.dataset.collapsed = String(collapsed);
    root.dataset.running = String(running);

    const progress = el.progress;
    progress.style.width = `${Math.round(clamp(state.progress, 0, 1) * 100)}%`;
    progress.parentElement?.setAttribute('aria-valuenow', String(Math.round(clamp(state.progress, 0, 1) * 100)));

    el.clientVal.textContent = String(Math.round(number(summary.satisfaction)));
    el.teamVal.textContent = String(Math.round(number(summary.teamSatisfaction)));
    el.clientBar.style.width = `${clamp(number(summary.satisfaction), 0, 100)}%`;
    el.teamBar.style.width = `${clamp(number(summary.teamSatisfaction), 0, 100)}%`;

    const agendaSignature = state.agenda.map((block) => `${block.id}:${block.status}`).join('|');
    if (agendaSignature !== lastAgendaSignature) {
      lastAgendaSignature = agendaSignature;
      el.agenda.innerHTML = state.agenda.map((block) => `<li class="${block.status}" title="${escapeHtml(block.detail)}">
        <span class="dot" aria-hidden="true"></span>
        <span class="lbl">${escapeHtml(block.label)}</span>
        <span class="tm">${escapeHtml(block.startClock)}–${escapeHtml(block.endClock)}</span>
      </li>`).join('');
    }

    renderLive(state);
    const pending = Number(summary.pendingCount) || 0;
    el.footerLeft.textContent = state.ended
      ? `Dia encerrado · ${Math.round(summary.satisfaction)}/100 cliente`
      : running ? `Rodando a ${speed}x` : state.eventEnded ? 'Desmontagem' : 'Começa pausado';
    el.footerRight.textContent = `${Number(summary.resolvedCount) || 0}/${Number(summary.total) || 0} respondidos · ${pending} pendente${pending === 1 ? '' : 's'}`;

    root.querySelectorAll('[data-action="speed"]').forEach((button) => {
      button.classList.toggle('on', Number(button.getAttribute('data-speed')) === speed);
    });
  }

  function setElapsed(value) {
    const total = totalMin();
    elapsedMin = clamp(number(value, elapsedMin), 0, total);
    lastTick = Date.now();
    if (elapsedMin >= total && running) {
      running = false;
      stopTimer();
    }
    expireOverdue();
    if (Math.abs(elapsedMin - lastPersistedElapsed) >= 30 || elapsedMin >= total) persist();
    render();
  }

  function tick() {
    if (!running || destroyed) return;
    if (doc.hidden) return;
    const now = Date.now();
    const deltaRealMin = Math.max(0, (now - lastTick) / 60000);
    lastTick = now;
    if (deltaRealMin <= 0) return;
    // Um intervalo atrasado não deve engolir a agenda inteira. 2 min reais a 40x = 80 min
    // simulados; ainda dá para perder prazos, mas sem pular o dia por causa do notebook.
    const capped = Math.min(deltaRealMin, 2);
    setElapsed(elapsedMin + capped * speed);
  }

  function start() {
    if (destroyed || elapsedMin >= totalMin()) return false;
    if (running) return true;
    running = true;
    lastTick = Date.now();
    armTimer();
    render();
    return true;
  }

  function pause() {
    if (destroyed || !running) return false;
    running = false;
    stopTimer();
    persist();
    render();
    return true;
  }

  function setSpeed(value) {
    const next = SPEEDS.includes(Number(value)) ? Number(value) : DEFAULT_SPEED;
    speed = next;
    lastTick = Date.now();
    render();
    return speed;
  }

  function setCollapsed(value) {
    collapsed = Boolean(value);
    render();
  }

  function choose(eventId, choiceId) {
    if (destroyed) return false;
    const event = (Array.isArray(day.agenda) ? day.agenda : []).find((item) => item && item.id === eventId);
    if (!event || event.status === 'resolved' || expired.has(event.id)) return false;
    const choice = (Array.isArray(event.options) ? event.options : []).find((item) => item && item.id === choiceId);
    const result = resolveEvent(day, eventId, choiceId);
    if (!result.ok) {
      setNotice('warn', result.reason === 'already-resolved'
        ? 'Esse acontecimento já foi respondido.'
        : 'Escolha inválida. O dia não foi alterado.');
      render();
      return false;
    }
    day = result.day;
    expired.delete(event.id);
    surfacedAt.delete(event.id);
    persist();
    const delta = result.event?.effect?.satisfaction;
    const teamDelta = result.event?.effect?.teamSatisfaction;
    const deltaLabel = [
      number(delta) ? `${number(delta) > 0 ? '+' : ''}${Math.round(number(delta))} cliente` : '',
      number(teamDelta) ? `${number(teamDelta) > 0 ? '+' : ''}${Math.round(number(teamDelta))} equipe` : '',
    ].filter(Boolean).join(' · ');
    setNotice('ok', `${event.title}: ${choice?.label || 'respondido'}${deltaLabel ? ` (${deltaLabel})` : ''}.`);
    render();
    return true;
  }

  function onClick(event) {
    const target = event.target?.closest?.('[data-action]');
    if (!target || !root.contains(target)) return;
    const action = target.getAttribute('data-action');
    if (action === 'toggle') {
      if (running) pause(); else start();
    } else if (action === 'speed') {
      setSpeed(target.getAttribute('data-speed'));
    } else if (action === 'collapse') {
      setCollapsed(!collapsed);
    } else if (action === 'choice') {
      choose(target.getAttribute('data-event'), target.getAttribute('data-choice'));
    }
  }

  function onVisibility() {
    if (doc.hidden) {
      stopTimer();
    } else if (running) {
      lastTick = Date.now();
      armTimer();
    }
  }

  function onPageHide() {
    if (hasProgress()) persist();
  }

  root.addEventListener('click', onClick);
  doc.addEventListener('visibilitychange', onVisibility);
  win?.addEventListener?.('pagehide', onPageHide);

  expireOverdue();
  render();
  if (elapsedMin >= totalMin()) persist();

  const api = {
    phaseId,
    root,
    get destroyed() { return destroyed; },
    start,
    pause,
    open() { setCollapsed(false); },
    close() { setCollapsed(true); },
    setSpeed,
    advance(minutes) {
      if (!Number.isFinite(Number(minutes))) return elapsedMin;
      setElapsed(elapsedMin + Number(minutes));
      return elapsedMin;
    },
    state() {
      const state = dayState(day, elapsedMin);
      return {
        ...state,
        running,
        speed,
        phaseId,
        expired: [...expired],
        surfacedAt: Object.fromEntries(surfacedAt),
        ended: state.ended,
      };
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      // Um painel que só abriu e fechou não precisa sobrescrever o save de uma partida
      // anterior. Só grava se o dia já andou ou recebeu alguma decisão.
      if (hasProgress()) persist();
      running = false;
      stopTimer();
      if (noticeTimer && win?.clearTimeout) win.clearTimeout(noticeTimer);
      noticeTimer = null;
      root.removeEventListener('click', onClick);
      doc.removeEventListener('visibilitychange', onVisibility);
      win?.removeEventListener?.('pagehide', onPageHide);
      root.remove();
      if (ownsStyle && style?.parentNode) style.parentNode.removeChild(style);
      REGISTRY.delete(doc);
    },
  };

  REGISTRY.set(doc, api);
  return api;
}
