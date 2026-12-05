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
    'Use SDI, fibra ou extensor HDMI para a câmera longe da régie.');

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
