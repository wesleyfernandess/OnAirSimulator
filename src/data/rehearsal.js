// Ensaio de estabilidade (issue #4): analisa a bancada contra falhas reais e contingência.
// Puro: recebe catálogo/estado e devolve um relatório; não altera a bancada, a carreira ou estrelas.
import { computeActive } from '../engine/graph.js';

const role = (e, r) => (e.roles || []).includes(r);
const hasRole = (catalog, state, r) => state.devices.some((d) => role(catalog[d.type] || {}, r));
const activeOf = (catalog, state) => computeActive(catalog, state);
const deviceById = (state, uid) => state.devices.find((d) => d.uid === uid);
const cableTo = (state, uid, type) => state.cables.filter((c) => c.to.uid === uid && c.type === type);
const cableFrom = (state, uid, type) => state.cables.filter((c) => c.from.uid === uid && c.type === type);

const WIRELESS = ['mic-sf', 'tx-bodypack', 'mic-wireless'];
const NOTEBOOK_ROLES = ['slides', 'playback'];
const CONDENSER = ['mic-condensador-palco'];

export function rehearsalReport(catalog, state, { distanceM = 30, hiddenRatio = 0 } = {}) {
  if (!catalog || !state || !Array.isArray(state.devices)) {
    return { ok: false, events: [], score: 0, reason: 'invalid_state' };
  }
  const active = activeOf(catalog, state);
  const events = [];
  const push = (id, label, ok, detail, fix) => events.push({ id, label, ok, detail, fix });

  // 1) Pilha do sem fio: conta transmissores e pilhas reservas que NÃO estão ligadas.
  const tx = state.devices.filter((d) => WIRELESS.includes(d.type));
  const spares = state.devices.filter((d) => d.type === 'pilhas' && !state.cables.some((c) => c.from.uid === d.uid));
  const wirelessOk = tx.length === 0 || (tx.every((d) => active.get(d.uid)) && spares.length > 0);
  push('wireless', 'Pilha do microfone sem fio', wirelessOk,
    tx.length === 0 ? 'Não há transmissor sem fio na bancada.' : `${tx.length} transmissor(es), ${spares.length} pilha(s) reserva(s) fora do circuito.`,
    'Leve pilhas reserva e troque a tempo; pilha conectada não conta como reserva.');

  // 2) Notebook/PC de slides na bateria: precisa de AC para evento longo.
  const notebooks = state.devices.filter((d) => NOTEBOOK_ROLES.some((r) => role(catalog[d.type] || {}, r)));
  const noPower = notebooks.filter((d) => !cableTo(state, d.uid, 'ac').length);
  push('notebook-power', 'Notebook na energia', noPower.length === 0,
    noPower.length ? `${noPower.length} equipamento(s) de slides/playback sem AC.` : 'Todos os notebooks/PCs de conteúdo estão na tomada.',
    'Ligue o notebook na tomada; a bateria não segura um evento longo.');

  // 3) Cabo HDMI longo: acima de 10 m precisa de SDI/fibra/extensor.
  const longHdmi = state.cables.filter((c) => c.type === 'hdmi' && Number(c.lengthM ?? 0) > 10);
  // Sem metragem por cabo, usa a distância do briefing: acima de 10 m só passa com
  // conversor/extensor (ou caminho SDI/fibra), nunca com HDMI direto.
  const hdmiOk = distanceM <= 10 || hasRole(catalog, state, 'converter') || longHdmi.length === 0 && state.cables.some((c) => c.type === 'fiber' || c.type === 'sdi');
  push('hdmi-distance', `Cabo HDMI em ${distanceM} m`, hdmiOk,
    hdmiOk ? (distanceM <= 10 ? 'Distância curta para HDMI.' : 'Há conversor/alternativa para a distância.') : 'HDMI direto acima de 10 m é instável.',
    'Use SDI, fibra ou extensor HDMI para a câmera longe da house mix.');

  // 4) Internet do local: backup 4G/bonding ativo evita queda.
  const localNet = state.devices.filter((d) => d.type === 'local-internet');
  const backup = state.devices.some((d) => ['modem-4g', 'modem-bonding'].includes(d.type) && active.get(d.uid));
  const internetOk = localNet.length === 0 || backup || state.devices.some((d) => d.type === 'modem-4g' && active.get(d.uid));
  push('internet', 'Internet estável com backup', internetOk,
    localNet.length === 0 ? 'A fase não usa internet do local.' : backup ? 'Link reserva ativo.' : 'Só o link do local, sem reserva.',
    'Monte modem 4G/bonding e deixe o link reserva ativo para assumir na queda.');

  // 5) Phantom: condensador explícito precisa de phantom; microfones legados ficam fora do contrato.
  const condensers = state.devices.filter((d) => CONDENSER.includes(d.type));
  const phantomOk = condensers.every((d) => cableTo(state, d.uid, 'phantom').length > 0 && active.get(d.uid));
  push('phantom', 'Phantom power no condensador', phantomOk,
    condensers.length ? `${condensers.length} condensador(es) explícito(s); phantom ${phantomOk ? 'presente' : 'ausente'}.` : 'Não há condensador explícito na bancada.',
    'Ligue a saída phantom da mesa/interface na entrada phantom do microfone.');

  // 6) Sinal estável: todas as fontes de programa ativas e caminho até a internet.
  const onAir = state.devices.filter((d) => active.get(d.uid) && (role(catalog[d.type] || {}, 'camera') || role(catalog[d.type] || {}, 'mic')));
  push('signal', 'Sinal estável no ensaio', onAir.length > 0,
    `${onAir.length} fonte(s) de câmera/áudio ativas.`,
    'Resolva as fontes inativas antes de rodar o ensaio.');

  const passed = events.filter((e) => e.ok).length;
  const score = Math.round((passed / events.length) * 100);
  return {
    ok: events.every((e) => e.ok),
    score,
    events,
    hiddenRatio: Math.max(0, Math.min(1, Number(hiddenRatio) || 0)),
    summary: events.every((e) => e.ok) ? 'Ensaio limpo: contingência cobre as falhas previstas.' : 'Ensaio com falhas: corrija os itens vermelhos antes do ao vivo.',
  };
}

export function rehearsalTimeline(seconds = 20, steps = 10) {
  const total = Math.max(1, Number(seconds) || 20);
  const n = Math.max(2, Number(steps) || 10);
  return Array.from({ length: n + 1 }, (_, i) => ({
    at: (total / n) * i,
    pct: Math.round((i / n) * 100),
    label: i === 0 ? 'Início' : i === n ? 'Sinal estável' : `Verificação ${i}`,
  }));
}

// --- Injeção de falhas no ensaio (issue #4) ---
// Cada falha reaproveita o evento do rehearsalReport que mede a CONTINGÊNCIA correta:
//   bateria         -> pilha reserva fora do circuito (evento 'wireless')
//   hdmi-longo      -> conversor HDMI→SDI / caminho SDI ou fibra (evento 'hdmi-distance')
//   notebook-sem-ac -> notebook/PC de conteúdo na tomada (evento 'notebook-power')
//   internet-oscila -> modem 4G/bonding ativo (evento 'internet')
//   phantom         -> phantom no condensador explícito (evento 'phantom')
//   camera-sem-foco -> câmera ativa com operador (cinegrafista/operador/técnico de vídeo)
// A falha só é dada como mitigada se a contingência existir de fato; reserva desligada,
// cabo sem metragem e equipamento sem energia não contam. Nada muta o relatório recebido.
const FAILURES = {
  bateria: {
    label: 'Pilha do sem fio acabou',
    detail: 'Transmissor sem pilha reserva pronta para troca.',
    mitigated: 'Pilha reserva fora do circuito pronta para a troca.',
    fix: 'Leve um par reserva por transmissor; pilha já conectada não é reserva.',
    event: 'wireless',
  },
  'hdmi-longo': {
    label: 'HDMI longo perdeu sinal',
    detail: 'HDMI direto acima de 10 m oscila e pode cair no meio do evento.',
    mitigated: 'Conversor/SDI/fibra cobre a distância longa.',
    fix: 'Use SDI, fibra ou extensor HDMI para a câmera longe da house mix.',
    event: 'hdmi-distance',
  },
  'notebook-sem-ac': {
    label: 'Notebook caiu na bateria',
    detail: 'Notebook de slides/playback sem AC não segura um evento longo.',
    mitigated: 'Notebook/PC de conteúdo está na tomada.',
    fix: 'Ligue o notebook na tomada; a bateria não segura um evento longo.',
    event: 'notebook-power',
  },
  'internet-oscila': {
    label: 'Internet do local oscilou',
    detail: 'Sem link reserva ativo, a queda do local derruba a transmissão.',
    mitigated: 'Modem 4G/bonding ativo assume a queda do link do local.',
    fix: 'Monte modem 4G/bonding e deixe o link reserva ativo.',
    event: 'internet',
  },
  phantom: {
    label: 'Phantom caiu',
    detail: 'Condensador explícito sem phantom 48 V fica mudo.',
    mitigated: 'Phantom 48 V presente no condensador.',
    fix: 'Ligue a saída phantom da mesa/interface na entrada phantom do microfone.',
    event: 'phantom',
  },
  'camera-sem-foco': {
    label: 'Câmera perdeu o foco',
    detail: 'Sem operador acompanhando, a câmera não reenquadra nem refaz o foco.',
    mitigated: 'Câmera ativa com operador acompanhando o enquadramento.',
    fix: 'Coloque cinegrafista/operador de câmera e mantenha a câmera ligada.',
    event: 'signal',
  },
};
const FOCUS_OPERATOR_ROLES = ['camera-operator', 'operator', 'video-tech'];
const TIMELINE_SECONDS = 20;
const own = (object, key) => Object.prototype.hasOwnProperty.call(object, key);

function buildTimeline(ids, failures, stable, ticks = 10) {
  const steps = Math.max(2, Math.floor(Number(ticks) || 10));
  const point = (i) => ({ at: Math.round((TIMELINE_SECONDS * i / steps) * 100) / 100, pct: Math.round((i / steps) * 100) });
  const timeline = [];
  for (const id of ids) timeline.push({ ...point(0), type: 'inject', failureId: id, label: `Falha injetada: ${id}`, ok: false });
  failures.forEach((failure, i) => {
    timeline.push({
      ...point(Math.min(steps - 1, i + 1)),
      type: failure.ok ? 'mitigated' : 'failed',
      failureId: failure.id,
      label: failure.ok ? `${failure.label}: contingência cobriu` : `${failure.label}: sem contingência`,
      ok: failure.ok, detail: failure.detail, fix: failure.fix,
    });
  });
  timeline.push({ ...point(steps), type: 'stable', label: stable ? 'Sinal estável' : 'Ensaio com falhas', ok: stable });
  return timeline;
}

function finalizeReport(report, events, injected, failures) {
  const passed = events.filter((event) => event.ok).length;
  const stable = events.length > 0 && events.every((event) => event.ok);
  return {
    ...report,
    events, injected, failures,
    score: events.length ? Math.round((passed / events.length) * 100) : 0,
    ok: stable,
    stable,
    timeline: buildTimeline(injected, failures, stable),
    summary: stable
      ? 'Ensaio estável: a contingência cobriu as falhas injetadas.'
      : 'Ensaio com falhas: corrija a contingência antes do ao vivo.',
  };
}

// injectFailure(report, failureId, contingencies?) -> novo relatório, sem mutar o original.
// `contingencies` é um mapa opcional { [failureId]: boolean } para casos em que a decisão
// depende da bancada inteira (ex.: câmera ativa + operador), não de um único evento.
export function injectFailure(report, failureId, contingencies = {}) {
  const def = FAILURES[failureId];
  const events = Array.isArray(report?.events) ? report.events.map((event) => ({ ...event })) : [];
  const injected = Array.isArray(report?.injected) ? [...report.injected] : [];
  const failures = Array.isArray(report?.failures) ? [...report.failures] : [];
  if (!def) {
    const event = {
      id: `failure:${failureId}`, label: String(failureId), ok: false,
      detail: 'Falha não reconhecida pelo ensaio.',
      fix: 'Use: bateria, hdmi-longo, notebook-sem-ac, internet-oscila, phantom ou camera-sem-foco.',
      injected: true, unknown: true,
    };
    events.push(event);
    injected.push(failureId);
    failures.push({ id: failureId, label: String(failureId), ok: false, mitigated: false, event: event.id, detail: event.detail, fix: event.fix, unknown: true });
    return finalizeReport(report, events, injected, failures);
  }
  const repeated = events.findIndex((event) => event.failureId === failureId);
  const index = repeated >= 0 ? repeated : events.findIndex((event) => event.id === def.event);
  const ok = own(contingencies, failureId) ? Boolean(contingencies[failureId]) : Boolean(index >= 0 && events[index].ok);
  const event = {
    id: def.event, label: def.label, ok,
    detail: ok ? def.mitigated : def.detail,
    fix: def.fix, injected: true, failureId,
  };
  if (index >= 0) events[index] = event; else events.push(event);
  injected.push(failureId);
  failures.push({ id: failureId, label: def.label, ok, mitigated: ok, event: event.id, detail: event.detail, fix: event.fix });
  return finalizeReport(report, events, injected, failures);
}

// simulateRehearsal(catalog, state, { distanceM, failures = [], ticks = 10 }) -> relatório com
// events (± `injected`/`failureId`), failures[], timeline (inject -> mitigated/failed -> stable),
// score final e stable. A falha hdmi-longo é sempre avaliada em distância longa; a de foco
// exige câmera ativa E operador/vídeo-técnico ativo.
export function simulateRehearsal(catalog, state, { distanceM = 30, failures = [], ticks = 10 } = {}) {
  const base = rehearsalReport(catalog, state, { distanceM });
  const ids = [...new Set(Array.isArray(failures) ? failures.filter((id) => typeof id === 'string') : [])];
  const contingencies = {};
  if (ids.includes('hdmi-longo')) {
    const long = rehearsalReport(catalog, state, { distanceM: Math.max(Number(distanceM) || 30, 11) });
    contingencies['hdmi-longo'] = long.events.some((event) => event.id === 'hdmi-distance' && event.ok);
  }
  if (ids.includes('camera-sem-foco') && catalog && Array.isArray(state?.devices)) {
    const active = activeOf(catalog, state);
    const camera = state.devices.some((d) => active.get(d.uid) && role(catalog[d.type] || {}, 'camera'));
    const operator = state.devices.some((d) => active.get(d.uid) && FOCUS_OPERATOR_ROLES.some((r) => role(catalog[d.type] || {}, r)));
    contingencies['camera-sem-foco'] = camera && operator;
  }
  let report = { ...base, injected: [], failures: [] };
  for (const id of ids) report = injectFailure(report, id, contingencies);
  const steps = Math.max(2, Math.floor(Number(ticks) || 10));
  return { ...report, distanceM, ticks: steps, timeline: buildTimeline(report.injected, report.failures, report.stable, steps) };
}
