// Motor do dia do evento (issue #17): estado puro do banco de mensagens e da satisfação.
//
// Regras deste módulo:
// - não lê localStorage nem desenha nada: a UI guarda o estado na bancada da fase
//   (`onair-bancada-<id>`, campo `event`) e o banco vem de src/data/eventos.js;
// - nunca muta a entrada: cada resposta devolve um estado novo;
// - a satisfação NÃO é gravada: é derivada das respostas (soma dos efeitos, 0 a 100).
//   Save antigo abre com o dia zerado e save adulterado não consegue gravar nota fora
//   das regras do banco;
// - sem relógio, aleatoriedade ou efeito externo: o mesmo estado dá sempre o mesmo resultado.

export const EVENT_STATE_VERSION = 1;
export const SATISFACTION_START = 50;
export const SATISFACTION_MAX = 100;

const isObj = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const clamp = (value, lo, hi) => Math.min(hi, Math.max(lo, value));
const bankOf = (bank) => (Array.isArray(bank) ? bank.filter((m) => isObj(m) && typeof m.id === 'string') : []);
const optionOf = (message, optionId) => (Array.isArray(message?.options)
  ? message.options.find((o) => o && o.id === optionId) || null
  : null);

/** Estado inicial do dia: nenhuma resposta e satisfação neutra. */
export function createEventDayState() {
  return { version: EVENT_STATE_VERSION, answers: {}, last: null };
}

/**
 * Lê o estado salvo na bancada. Save antigo (sem `event`), nulo ou corrompido cai no
 * inicial; respostas de mensagens/opções que não existem mais no banco são descartadas.
 */
export function migrateEventDayState(raw, bank = []) {
  const state = createEventDayState();
  if (!isObj(raw)) return state;
  const messages = bankOf(bank);
  const answers = isObj(raw.answers) ? raw.answers : {};
  for (const [messageId, optionId] of Object.entries(answers)) {
    const message = messages.find((m) => m.id === messageId);
    if (message && optionOf(message, optionId)) state.answers[messageId] = optionId;
  }
  if (typeof raw.last === 'string' && state.answers[raw.last]) state.last = raw.last;
  return state;
}

/** Progresso no banco: quantas mensagens já foram respondidas e se o dia acabou. */
export function progressOf(state, bank = []) {
  const messages = bankOf(bank);
  const answered = messages.filter((m) => Boolean(state?.answers?.[m.id])).length;
  return { answered, total: messages.length, done: messages.length > 0 && answered === messages.length };
}

/** Próxima mensagem sem resposta (na ordem do banco), ou null quando o dia acabou. */
export function currentMessage(state, bank = []) {
  return bankOf(bank).find((m) => !state?.answers?.[m.id]) || null;
}

/** Satisfação derivada das respostas: cliente e equipe, de 0 a 100. */
export function satisfactionOf(state, bank = []) {
  let client = SATISFACTION_START;
  let crew = SATISFACTION_START;
  for (const message of bankOf(bank)) {
    const option = optionOf(message, state?.answers?.[message.id]);
    if (!option) continue;
    client = clamp(client + Number(option.effect?.client || 0), 0, SATISFACTION_MAX);
    crew = clamp(crew + Number(option.effect?.crew || 0), 0, SATISFACTION_MAX);
  }
  const average = Math.round((client + crew) / 2);
  const level = average >= 70 ? 'high' : average >= 45 ? 'mid' : 'low';
  return { client, crew, average, level };
}

/**
 * Responde a mensagem atual. Devolve { ok, code, state, message, option }:
 * ok=false com code 'DAY_DONE' (dia encerrado) ou 'OPTION_INVALID' (opção fora do banco),
 * sempre com o estado original intacto.
 */
export function answerMessage(state, optionId, bank = []) {
  const message = currentMessage(state, bank);
  if (!message) return { ok: false, code: 'DAY_DONE', state, message: null, option: null };
  const option = optionOf(message, optionId);
  if (!option) return { ok: false, code: 'OPTION_INVALID', state, message, option: null };
  const next = {
    version: EVENT_STATE_VERSION,
    answers: { ...(state?.answers || {}), [message.id]: option.id },
    last: message.id
  };
  return { ok: true, code: null, state: next, message, option };
}

/** Última decisão tomada (para explicar no painel o que aconteceu), ou null. */
export function lastOutcome(state, bank = []) {
  const message = bankOf(bank).find((m) => m.id === state?.last);
  const option = optionOf(message, state?.answers?.[state?.last]);
  return message && option ? { message, option } : null;
}

/**
 * Nota do dia (0 a 3) pela satisfação média, usada na nota final:
 * 3 a partir de 80, 2 a partir de 60, 1 a partir de 40, 0 abaixo.
 */
export function dayScore(state, bank = []) {
  const { average } = satisfactionOf(state, bank);
  return { average, stars: average >= 80 ? 3 : average >= 60 ? 2 : average >= 40 ? 1 : 0 };
}

export default {
  EVENT_STATE_VERSION,
  SATISFACTION_START,
  SATISFACTION_MAX,
  createEventDayState,
  migrateEventDayState,
  progressOf,
  currentMessage,
  satisfactionOf,
  answerMessage,
  lastOutcome,
  dayScore
};
