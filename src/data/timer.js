// Cronômetro de montagem (#12).
// Tudo aqui é estado serializável: nenhum DOM, nenhum localStorage, nenhum relógio global.
// O chamador decide quando pausar (aba oculta, briefing, carreira) e passa `now` em cada operação.
//
// Semântica:
//  - `startTimer` começa uma nova contagem do zero.
//  - `pauseTimer` congela o tempo andado; `resumeTimer` continua de onde parou.
//  - `stopTimer` encerra e congela como `pauseTimer` (sem contar tempo oculto).
//  - `elapsed` nunca altera o estado e ignora o tempo em pausa.
//  - `hiddenMs` é o tempo que o relógio ficou parado em pausas marcadas como ocultas.
//    A pausa padrão conta como oculta (aba escondida); use `pauseTimer(timer, now, false)`
//    para uma pausa intencional (briefing/carreira) que não deve entrar nesse relatório.
//  - Persistir um cronômetro rodando guarda `startedAt` absoluto. Para o reload não somar o tempo
//    com a página fechada, pause antes de salvar ou use `snapshotTimer` (mantém rodando e move a âncora).
//
// Recordes ficam em um objeto separado da carreira:
//  { version: 1, phases: { [phaseId]: { bestMs, history: [maisRecentPrimeiro] } } }

export const TIMER_VERSION = 1;

// Histórico curto: serve para a UI mostrar as últimas tentativas, não para ranking.
export const TIME_HISTORY_LIMIT = 10;

// Bônus conservador de XP: no máximo 30 XP (menos que 1/3 de uma estrela, que vale 100 XP).
// A partir de 25% de tempo economizado em relação à referência o bônus já está cheio.
// O bônus nunca altera estrelas nem resultado oficial; é só um empurrão na carreira.
export const TIME_BONUS_MAX_XP = 30;
export const TIME_BONUS_FULL_SAVING = 0.25;

const duration = (value) => {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : null;
};

const ms = (value) => duration(value) ?? 0;
const stamp = (value) => duration(value) ?? 0;

// Estado seguro: save antigo/corrompido não vira NaN nem cronômetro "rodando" sem âncora.
function normalizeTimer(timer) {
  const source = timer && typeof timer === 'object' ? timer : {};
  const startedAt = duration(source.startedAt);
  const running = source.running === true && startedAt !== null;
  return {
    version: TIMER_VERSION,
    elapsedMs: ms(source.elapsedMs),
    running,
    startedAt: running ? startedAt : null,
    hiddenMs: ms(source.hiddenMs),
    finished: source.finished === true,
  };
}

// `now` existe para manter a mesma assinatura das outras operações, mas o cronômetro
// novo nasce parado: quem decide começar é `startTimer`.
export function newTimer(now = 0) {
  void now;
  return { version: TIMER_VERSION, elapsedMs: 0, running: false, startedAt: null, hiddenMs: 0, finished: false };
}

// Inicia uma contagem nova. Chamar de novo enquanto roda é inofensivo (não reinicia).
export function startTimer(timer, now = 0) {
  const base = normalizeTimer(timer);
  if (base.running) return base;
  // Contagem encerrada só recomeça do zero com resetTimer (nova tentativa).
  if (base.finished) return base;
  return { ...base, elapsedMs: 0, running: true, startedAt: stamp(now), hiddenMs: 0 };
}

// Pausa e soma o trecho andado. Por padrão a pausa é tratada como aba oculta para o relatório;
// `hidden = false` serve para pausas intencionais que não devem contar como tempo escondido.
export function pauseTimer(timer, now = 0, hidden = true) {
  const base = normalizeTimer(timer);
  if (!base.running) return base;
  const delta = Math.max(0, stamp(now) - base.startedAt);
  return {
    version: TIMER_VERSION,
    elapsedMs: base.elapsedMs + delta,
    running: false,
    startedAt: null,
    hiddenMs: base.hiddenMs + (hidden ? delta : 0),
  };
}

// Retoma sem zerar o que já foi andado. Chamar enquanto roda é inofensivo.
export function resumeTimer(timer, now = 0) {
  const base = normalizeTimer(timer);
  if (base.running) return base;
  return { ...base, running: true, startedAt: stamp(now) };
}

// Prepara um cronômetro rodando para ser salvo sem parar o relógio:
// consolida o trecho andado em `elapsedMs` e move a âncora para `now`.
// Sem isso, atualizar `elapsedMs` por fora e manter `startedAt` antigo soma o trecho duas vezes.
export function snapshotTimer(timer, now = 0) {
  const base = normalizeTimer(timer);
  if (!base.running) return base;
  return { ...base, elapsedMs: elapsed(base, now), startedAt: stamp(now) };
}

// Fim da montagem: mesmo congelamento da pausa, sem contar como tempo oculto.
export function stopTimer(timer, now = 0) {
  // `finished` marca a tentativa como encerrada: startTimer não reinicia sem resetTimer.
  return { ...pauseTimer(timer, now, false), finished: true };
}

export function resetTimer() {
  return newTimer(0);
}

// Tempo efetivo no instante `now`, sem contar pausas. Não muta o cronômetro.
export function elapsed(timer, now = 0) {
  const base = normalizeTimer(timer);
  if (!base.running) return base.elapsedMs;
  return base.elapsedMs + Math.max(0, stamp(now) - base.startedAt);
}

// "MM:SS" até 59:59; a partir de 1 hora, "HH:MM:SS". Frações de segundo são truncadas.
export function formatDuration(value) {
  const totalSeconds = Math.floor(ms(value) / 1000);
  const seconds = totalSeconds % 60;
  const minutes = Math.floor(totalSeconds / 60) % 60;
  const hours = Math.floor(totalSeconds / 3600);
  const pad = (n) => String(n).padStart(2, '0');
  return hours > 0 ? `${pad(hours)}:${pad(minutes)}:${pad(seconds)}` : `${pad(minutes)}:${pad(seconds)}`;
}

// Melhor tempo da fase, ou null quando a fase ainda não tem recorde.
export function bestTime(record, phaseId) {
  if (typeof phaseId !== 'string' || phaseId === '') return null;
  const entry = record?.phases?.[phaseId] ?? record?.[phaseId];
  return duration(entry?.bestMs);
}

// Registra uma tentativa sem mutar o recorde recebido.
// O melhor tempo só melhora; o histórico guarda as últimas TIME_HISTORY_LIMIT tentativas.
export function recordTime(record, phaseId, value) {
  const base = record && typeof record === 'object' ? record : {};
  if (typeof phaseId !== 'string' || phaseId === '') return base;

  const time = duration(value);
  if (time === null) return base;

  const phases = base.phases && typeof base.phases === 'object' ? base.phases : {};
  const entry = phases[phaseId] || base[phaseId] || {};
  const previousBest = duration(entry.bestMs);
  const bestMs = previousBest === null ? time : Math.min(previousBest, time);
  const previousHistory = Array.isArray(entry.history)
    ? entry.history.map(duration).filter((item) => item !== null)
    : [];
  const history = [time, ...previousHistory].slice(0, TIME_HISTORY_LIMIT);

  return {
    ...base,
    version: TIMER_VERSION,
    phases: {
      ...phases,
      [phaseId]: { ...entry, bestMs, history },
    },
  };
}

// XP por terminar antes da referência. Nunca negativo (terminar devagar não pune) e
// nunca altera estrelas: quem aplica o bônus decide se ele entra no resultado.
export function timeBonus(value, referenceMs) {
  const time = duration(value);
  const reference = duration(referenceMs);
  if (time === null || reference === null || reference <= 0 || time <= 0 || time >= reference) return 0;

  const savedRatio = (reference - time) / reference;
  const progress = Math.min(1, savedRatio / TIME_BONUS_FULL_SAVING);
  return Math.round(TIME_BONUS_MAX_XP * progress);
}
