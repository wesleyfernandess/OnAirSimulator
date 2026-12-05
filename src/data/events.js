// Dia do evento (#17): agenda, pedidos, incidentes e satisfação.
// Módulo puro: recebe e devolve estado serializável. Nada de DOM, localStorage ou relógio global.
// O chamador decide quando um evento aparece e quando o jogador escolhe uma opção.
//
// Estado do dia:
//  {
//    version: 1,
//    phaseId: 'f1-forum',
//    durationMin: 600,       // janela do evento em minutos
//    seed: 1,                // mesma seed = mesma agenda
//    satisfaction: 80,       // cliente, 0..100
//    teamSatisfaction: 80,   // equipe, 0..100
//    addons: 0,              // receita de aditivos contratuais
//    cashDelta: 0,           // custos/ganhos das escolhas
//    extraMinutes: 0,        // tempo extra acumulado
//    needsEquipment: [],     // equipamentos extras exigidos pelas escolhas (ex.: tv-extra, nobreak)
//    agenda: [evento...],    // eventos agendados
//    log: [registro...],     // decisões e aditivos, em ordem cronológica
//  }
//
// Evento:
//  { id, templateId, type, title, prompt, atMin, options, status, choiceId, effect, resolvedAtMin }
//
// `resolveEvent` devolve `{ day, ok, event?, reason? }` sem mutar o dia recebido.
// Motivos de falha: 'not-found', 'already-resolved' e 'invalid-choice'.

export const EVENTS_VERSION = 1;
export const DEFAULT_DURATION_MIN = 600;
// 80 é um começo neutro-positivo: sobra margem para errar e ainda dá para recuperar com boas escolhas.
export const INITIAL_SATISFACTION = 80;
export const INITIAL_TEAM_SATISFACTION = 80;
export const SATISFACTION_MIN = 0;
export const SATISFACTION_MAX = 100;

// Intervalo mínimo entre dois acontecimentos. Uma janela de 10 h cabe a agenda inteira;
// uma janela de 1 h não recebe 12 interrupções seguidas.
export const MIN_EVENT_SPACING_MIN = 20;

const number = (value) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const positive = (value) => Math.max(0, number(value));

const normalizeSeed = (seed) => {
  const n = Number(seed);
  if (!Number.isFinite(n)) return 1;
  return Math.floor(Math.abs(n)) >>> 0;
};

const normalizeDuration = (value) => Math.max(0, Math.round(positive(value) || DEFAULT_DURATION_MIN));

// Efeito sempre com o mesmo formato, mesmo quando a opção não mexe em algum campo.
function effectOf(raw) {
  const source = raw && typeof raw === 'object' ? raw : {};
  const needs = [].concat(source.needsEquipment || []).filter((item) => typeof item === 'string' && item !== '');
  return {
    satisfaction: number(source.satisfaction),
    teamSatisfaction: number(source.teamSatisfaction),
    cashDelta: number(source.cashDelta),
    extraMinutes: positive(source.extraMinutes),
    addon: positive(source.addon),
    needsEquipment: [...new Set(needs)],
  };
}

const opt = (id, label, hint, effect) => ({ id, label, hint, effect: effectOf(effect) });
const event = (id, type, title, prompt, options) => ({ id, type, title, prompt, options });

// Acontecimentos reais pedidos na issue #17. Os valores são deliberadamente conservadores:
// uma escolha boa move a satisfação em poucos pontos e um erro grave move mais.
export const EVENT_TEMPLATES = [
  event('almoco-equipe', 'question', 'Almoço da equipe',
    'A equipe monta desde as 7h e o cliente pergunta se pode liberar o almoço antes do ensaio.', [
      opt('liberar-agora', 'Liberar agora, em escala',
        'A equipe come com calma, mas a montagem perde 15 minutos.', {
          satisfaction: 2, teamSatisfaction: 8, extraMinutes: 15,
        }),
      opt('segurar-ensaio', 'Segurar até o ensaio terminar',
        'O cliente ganha tempo; a equipe come atrasada e reclama.', {
          satisfaction: 4, teamSatisfaction: -8,
        }),
      opt('lanche-local', 'Pedir lanches no local',
        'Custa $ 120, mas ninguém precisa sair do posto.', {
          satisfaction: 3, teamSatisfaction: 5, cashDelta: -120, extraMinutes: 5,
        }),
    ]),

  event('ensaio-horario', 'question', 'Horário do ensaio',
    'O cliente quer antecipar o ensaio em 30 minutos. A equipe ainda está passando os retornos.', [
      opt('antecipar', 'Antecipar o ensaio',
        'O cliente sai satisfeito; a equipe faz a passagem correndo.', {
          satisfaction: 6, teamSatisfaction: -6, extraMinutes: 10,
        }),
      opt('manter', 'Manter o horário combinado',
        'A equipe termina com calma; o cliente espera mais um pouco.', {
          satisfaction: -4, teamSatisfaction: 4,
        }),
      opt('negociar-15', 'Negociar 15 minutos',
        'Um meio-termo: ninguém fica totalmente satisfeito, mas o dia anda.', {
          satisfaction: 2, teamSatisfaction: 1, extraMinutes: 5,
        }),
    ]),

  event('tv-extra', 'request', 'TV extra no camarim',
    'O cliente pede uma TV a mais no camarim para os convidados acompanharem o programa.', [
      opt('tv-producao', 'Atender com a TV da produção',
        'A TV sai da reserva e o cliente paga a diária como aditivo.', {
          satisfaction: 8, cashDelta: -180, extraMinutes: 10, addon: 150, needsEquipment: ['tv-extra'],
        }),
      opt('alugar-tv', 'Alugar uma TV maior',
        'Custa mais, mas o camarim fica confortável e o aditivo cobre parte da locação.', {
          satisfaction: 10, cashDelta: -250, extraMinutes: 15, addon: 300, needsEquipment: ['tv-extra'],
        }),
      opt('recusar-tv', 'Recusar o pedido',
        'O cliente entende, mas parte da equipe perde tempo explicando a falta.', {
          satisfaction: -8, teamSatisfaction: 2,
        }),
    ]),

  event('convidado-extra', 'request', 'Convidado de última hora',
    'Um convidado chegou sem estar na pauta e quer participar do debate.', [
      opt('encaixar-convidado', 'Encaixar no próximo bloco',
        'O programa ganha uma voz nova; a equipe precisa abrir mais um microfone.', {
          satisfaction: 7, teamSatisfaction: -5, extraMinutes: 12, needsEquipment: ['mic-extra'],
        }),
      opt('entrevista-intervalo', 'Entrevistar no intervalo',
        'O convidado aparece, mas fora do bloco principal.', {
          satisfaction: 3, extraMinutes: 20,
        }),
      opt('recusar-convidado', 'Manter a pauta original',
        'O programa fica no tempo; o cliente fica frustrado.', {
          satisfaction: -7,
        }),
    ]),

  event('mic-extra', 'request', 'Microfone extra no palco',
    'O apresentador pede um microfone reserva ligado para o convidado que vai entrar no palco.', [
      opt('atender-mic', 'Atender e cobrar o extra',
        'O microfone reserva entra no ar e vira aditivo contratual.', {
          satisfaction: 6, cashDelta: -80, extraMinutes: 5, addon: 100, needsEquipment: ['mic-extra'],
        }),
      opt('compartilhar-mic', 'Compartilhar o microfone do apresentador',
        'Ninguém sai do ar, mas a disputa pelo microfone fica visível.', {
          satisfaction: -3, teamSatisfaction: -2,
        }),
      opt('recusar-mic', 'Recusar o microfone extra',
        'O convidado entra sem microfone e o cliente percebe.', {
          satisfaction: -6, teamSatisfaction: -1,
        }),
    ]),

  event('notebook-diferente', 'request', 'Notebook diferente no palco',
    'O palestrante quer usar o notebook dele, com saída USB-C, em vez do notebook da produção.', [
      opt('testar-notebook', 'Testar e usar o notebook dele',
        'A equipe perde 10 minutos com o adaptador, mas os slides ficam no formato do palestrante.', {
          satisfaction: 5, extraMinutes: 10, needsEquipment: ['adaptador-usb-c'],
        }),
      opt('manter-notebook', 'Manter o notebook da produção',
        'O arquivo é copiado e testado; o palestrante reclama do teclado diferente.', {
          satisfaction: -4, teamSatisfaction: 3,
        }),
      opt('usar-direto', 'Usar o notebook dele sem testar',
        'Entra rápido, mas a equipe fica sem reserva se o adaptador falhar.', {
          satisfaction: 2, extraMinutes: 8,
        }),
    ]),

  event('gravacao-adicional', 'request', 'Gravação adicional',
    'O cliente pede uma gravação em arquivo além da transmissão ao vivo.', [
      opt('gravar-arquivo', 'Gravar no equipamento da produção',
        'A gravação entra como aditivo; custa a mídia e alguns minutos de conferência.', {
          satisfaction: 8, cashDelta: -100, extraMinutes: 5, addon: 250, needsEquipment: ['gravador'],
        }),
      opt('gravar-paralelo', 'Gravar em paralelo no computador',
        'Sem custo de locação, mas divide a atenção do operador.', {
          satisfaction: 4, teamSatisfaction: -4, extraMinutes: 10,
        }),
      opt('recusar-gravacao', 'Explicar que o pacote é só a live',
        'O contrato é respeitado; o cliente fica sem o arquivo que esperava.', {
          satisfaction: -5,
        }),
    ]),

  event('internet-oscilando', 'incident', 'Internet oscilando',
    'A internet do local cai por 30 segundos e o encoder perde o sinal no meio do bloco.', [
      opt('ativar-4g', 'Ativar o modem 4G de reserva',
        'A live volta rápido; o modem custa a diária de contingência.', {
          satisfaction: 6, cashDelta: -120, extraMinutes: 5, needsEquipment: ['modem-4g'],
        }),
      opt('baixar-bitrate', 'Baixar o bitrate e segurar',
        'A imagem fica mais leve e a live se mantém, com menos qualidade.', {
          satisfaction: 3, extraMinutes: 3,
        }),
      opt('seguir-internet', 'Seguir e esperar a rede voltar',
        'A tela fica preta por mais tempo e o cliente vê o problema.', {
          satisfaction: -10, teamSatisfaction: -4, extraMinutes: 10,
        }),
    ]),

  event('bateria-camera', 'incident', 'Bateria de câmera',
    'A bateria da câmera 2 acaba no meio do bloco e o enquadramento fica preto.', [
      opt('trocar-bateria', 'Trocar a bateria na hora',
        'Dois minutos de ajuste e a câmera volta ao ar.', {
          satisfaction: 4, teamSatisfaction: 2, extraMinutes: 2,
        }),
      opt('camera-reserva', 'Colocar a câmera reserva',
        'A imagem volta em outro enquadramento; a locação da reserva entra no custo.', {
          satisfaction: 5, cashDelta: -150, extraMinutes: 5, needsEquipment: ['camera-reserva'],
        }),
      opt('seguir-sem-camera', 'Seguir com uma câmera a menos',
        'O corte perde o plano de detalhe pelo resto do bloco.', {
          satisfaction: -8, teamSatisfaction: -3,
        }),
    ]),

  event('retorno-operador', 'incident', 'Retorno do operador',
    'O operador avisa que o retorno de vídeo do switcher está com atraso e ele não consegue cortar no tempo.', [
      opt('reiniciar-retorno', 'Reiniciar o retorno de vídeo',
        'A imagem volta ao normal depois de alguns minutos.', {
          satisfaction: 3, extraMinutes: 5,
        }),
      opt('trocar-cabo', 'Trocar o cabo do retorno',
        'O cabo reserva resolve; a compra entra como custo extra.', {
          satisfaction: 4, cashDelta: -60, extraMinutes: 8, needsEquipment: ['cabo-extra'],
        }),
      opt('ignorar-retorno', 'Pedir para o operador seguir assim',
        'Os cortes atrasam e o programa perde ritmo.', {
          satisfaction: -6, teamSatisfaction: -5,
        }),
    ]),

  event('energia', 'incident', 'Tomada da house mix desarmou',
    'Uma tomada da house mix desarma e derruba o monitor e o encoder no meio do programa.', [
      opt('ligar-nobreak', 'Ligar o encoder no nobreak',
        'O nobreak segura a transmissão; a compra pesa no caixa.', {
          satisfaction: 6, cashDelta: -200, extraMinutes: 4, needsEquipment: ['nobreak'],
        }),
      opt('dividir-carga', 'Dividir a carga com outra tomada',
        'A house mix volta, mas a equipe perde tempo passando extensão.', {
          satisfaction: 3, extraMinutes: 8,
        }),
      opt('seguir-sem-monitor', 'Seguir sem o monitor',
        'A live continua, mas o operador fica sem multiview.', {
          satisfaction: -7, teamSatisfaction: -4,
        }),
    ]),

  event('palestrante-atrasado', 'incident', 'Palestrante atrasado',
    'O palestrante está preso no trânsito e só chega 20 minutos depois do horário.', [
      opt('abrir-com-video', 'Abrir com o vídeo institucional',
        'O público espera com conteúdo; o cronograma estica um pouco.', {
          satisfaction: 4, extraMinutes: 10,
        }),
      opt('atrasar-inicio', 'Atrasar o início do evento',
        'O palestrante chega a tempo; a plateia espera em silêncio.', {
          satisfaction: -4, teamSatisfaction: 2, extraMinutes: 20,
        }),
      opt('encurtar-palestra', 'Encurtar a palestra',
        'O horário é preservado, mas o cliente perde parte do conteúdo.', {
          satisfaction: -2, extraMinutes: 5,
        }),
    ]),
];

function normalizeDay(day) {
  const source = day && typeof day === 'object' ? day : {};
  return {
    version: EVENTS_VERSION,
    phaseId: typeof source.phaseId === 'string' ? source.phaseId : '',
    durationMin: normalizeDuration(source.durationMin),
    seed: normalizeSeed(source.seed),
    satisfaction: clamp(number(source.satisfaction ?? INITIAL_SATISFACTION), SATISFACTION_MIN, SATISFACTION_MAX),
    teamSatisfaction: clamp(number(source.teamSatisfaction ?? INITIAL_TEAM_SATISFACTION), SATISFACTION_MIN, SATISFACTION_MAX),
    addons: positive(source.addons),
    cashDelta: number(source.cashDelta),
    extraMinutes: positive(source.extraMinutes),
    needsEquipment: Array.isArray(source.needsEquipment)
      ? [...new Set(source.needsEquipment.filter((item) => typeof item === 'string' && item !== ''))]
      : [],
    agenda: Array.isArray(source.agenda) ? source.agenda : [],
    log: Array.isArray(source.log) ? source.log : [],
  };
}

// PRNG pequeno e determinístico (mulberry32). Não usa Math.random para o save ser reproduzível.
function makeRandom(seed) {
  let state = normalizeSeed(seed);
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function copyOptions(options) {
  return (Array.isArray(options) ? options : [])
    .filter((choice) => choice && typeof choice.id === 'string')
    .map((choice) => ({
      id: choice.id,
      label: choice.label,
      hint: choice.hint,
      effect: effectOf(choice.effect),
    }));
}

// Redistribui os templates de forma determinística e ordena por horário.
// A agenda é substituída por completo: use em um dia novo (createDay já faz isso).
export function scheduleEvents(day, templates = EVENT_TEMPLATES) {
  const base = normalizeDay(day);
  const list = (Array.isArray(templates) ? templates : [])
    .filter((template) => template && typeof template.id === 'string' && Array.isArray(template.options))
    .sort((a, b) => a.id.localeCompare(b.id));

  if (list.length === 0) return { ...base, agenda: [] };

  // Quantos acontecimentos cabem na janela, respeitando o intervalo mínimo.
  const capacity = Math.max(1, Math.floor(base.durationMin / MIN_EVENT_SPACING_MIN));
  const count = Math.min(list.length, capacity);
  const random = makeRandom(base.seed);

  // Fisher-Yates com a seed: a ordem de escolha dos templates muda, mas é reproduzível.
  const pool = [...list];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const picked = pool.slice(0, count);

  // Cada evento cai em uma fatia da janela, com variação dentro da fatia.
  // A variação fica entre 15% e 85% da fatia para não grudar dois eventos no mesmo minuto.
  const slot = count > 0 ? base.durationMin / count : 0;
  const scheduled = picked.map((template, index) => {
    const variacao = 0.15 + random() * 0.7;
    const atMin = clamp(Math.round((index + variacao) * slot), 0, Math.max(0, base.durationMin - 1));
    return { template, atMin };
  }).sort((a, b) => a.atMin - b.atMin || a.template.id.localeCompare(b.template.id));

  const agenda = scheduled.map(({ template, atMin }, index) => ({
    id: `ev-${index + 1}`,
    templateId: template.id,
    type: template.type,
    title: template.title,
    prompt: template.prompt,
    atMin,
    options: copyOptions(template.options),
    status: 'pending',
    choiceId: null,
    effect: null,
    resolvedAtMin: null,
  }));

  return { ...base, agenda };
}

export function createDay(phaseId, durationMin = DEFAULT_DURATION_MIN, seed = 1) {
  const day = normalizeDay({
    version: EVENTS_VERSION,
    phaseId,
    durationMin,
    seed,
    satisfaction: INITIAL_SATISFACTION,
    teamSatisfaction: INITIAL_TEAM_SATISFACTION,
    addons: 0,
    cashDelta: 0,
    extraMinutes: 0,
    needsEquipment: [],
    agenda: [],
    log: [],
  });
  return scheduleEvents(day, EVENT_TEMPLATES);
}

// Aplica a escolha uma única vez. Devolve um dia novo; o dia recebido não é alterado.
export function resolveEvent(day, eventId, choiceId) {
  const base = normalizeDay(day);
  const event = base.agenda.find((item) => item && item.id === eventId);

  if (!event) return { day: base, ok: false, reason: 'not-found' };
  if (event.status === 'resolved') return { day: base, ok: false, reason: 'already-resolved', event };

  const choice = (Array.isArray(event.options) ? event.options : []).find((item) => item && item.id === choiceId);
  if (!choice) return { day: base, ok: false, reason: 'invalid-choice', event };

  const effect = effectOf(choice.effect);
  const satisfaction = clamp(base.satisfaction + effect.satisfaction, SATISFACTION_MIN, SATISFACTION_MAX);
  const teamSatisfaction = clamp(base.teamSatisfaction + effect.teamSatisfaction, SATISFACTION_MIN, SATISFACTION_MAX);
  const addons = positive(base.addons + effect.addon);
  const cashDelta = base.cashDelta + effect.cashDelta;
  const extraMinutes = positive(base.extraMinutes + effect.extraMinutes);
  const needsEquipment = [...new Set([...base.needsEquipment, ...effect.needsEquipment])];
  const resolvedEvent = {
    ...event,
    status: 'resolved',
    choiceId: choice.id,
    effect,
    resolvedAtMin: event.atMin,
  };
  const entry = {
    kind: 'event',
    eventId: event.id,
    templateId: event.templateId,
    choiceId: choice.id,
    label: choice.label,
    atMin: event.atMin,
    effect,
    satisfaction,
    teamSatisfaction,
    addons,
    cashDelta,
    extraMinutes,
  };

  return {
    ok: true,
    event: resolvedEvent,
    day: {
      ...base,
      satisfaction,
      teamSatisfaction,
      addons,
      cashDelta,
      extraMinutes,
      needsEquipment,
      agenda: base.agenda.map((item) => (item && item.id === event.id ? resolvedEvent : item)),
      log: [...base.log, entry],
    },
  };
}

// Aditivo contratual fora da agenda (ex.: cliente fechou uma TV extra depois do briefing).
export function addExtra(day, amount) {
  const base = normalizeDay(day);
  const value = positive(amount);
  if (value <= 0) return base;
  return {
    ...base,
    addons: positive(base.addons + value),
    log: [...base.log, { kind: 'addon', amount: value }],
  };
}

// Resumo pronto para a tela de resultado. `resolved` e `pending` trazem os eventos;
// os contadores e os totais ficam no mesmo objeto para evitar recomputar na UI.
export function daySummary(day) {
  const base = normalizeDay(day);
  const events = base.agenda.filter((event) => event && typeof event === 'object');
  const resolved = events.filter((event) => event.status === 'resolved');
  const pending = events.filter((event) => event.status !== 'resolved');

  return {
    phaseId: base.phaseId,
    durationMin: base.durationMin,
    total: events.length,
    resolvedCount: resolved.length,
    pendingCount: pending.length,
    satisfaction: base.satisfaction,
    teamSatisfaction: base.teamSatisfaction,
    addons: base.addons,
    cashDelta: base.cashDelta,
    extraMinutes: base.extraMinutes,
    needsEquipment: [...base.needsEquipment],
    complete: pending.length === 0,
    resolved: resolved.map((event) => ({
      id: event.id,
      templateId: event.templateId,
      type: event.type,
      title: event.title,
      atMin: event.atMin,
      choiceId: event.choiceId,
      label: event.options?.find((choice) => choice && choice.id === event.choiceId)?.label ?? '',
      effect: effectOf(event.effect),
      resolvedAtMin: event.resolvedAtMin,
    })),
    pending: pending.map((event) => ({
      id: event.id,
      templateId: event.templateId,
      type: event.type,
      title: event.title,
      prompt: event.prompt,
      atMin: event.atMin,
    })),
  };
}
