// Semântica de Power over Ethernet — contrato puro, sem DOM e sem segundo motor.
// Usa APENAS o catálogo e o estado da bancada. Não simula watts: o "orçamento" é a
// quantidade de saídas PoE fisicamente disponíveis no switch/injetor (abstração
// pedagógica declarada, não especificação comercial).
import { CONTROL } from './ports.js';

// #41 já separa alimentação de programa; aqui o conjunto é local para que o
// contrato PoE funcione também sem essa contribuição instalada.
const POWER = new Set(['poe', 'phantom']);

export const POE_CONTRACT = 'onair.power.poe/1';
export const POE_DATA_TYPES = Object.freeze(['rj45', 'ndi', 'fiber']);
const T = (pt, en, es) => ({ pt, en, es });

const portsOf = (def) => (Array.isArray(def?.ports) ? def.ports : []);
const isSource = (def) => portsOf(def).some((p) => p.dir === 'out' && p.type === 'poe');
const isConsumer = (def) => portsOf(def).some((p) => p.dir === 'in' && p.type === 'poe');
const hasAc = (def) => portsOf(def).some((p) => p.dir === 'in' && p.type === 'ac');

export function poeSources(cat, state) {
  return (state.devices || [])
    .filter((d) => isSource(cat[d.type]))
    .map((d) => ({ uid: d.uid, type: d.type, ports: portsOf(cat[d.type]).filter((p) => p.dir === 'out' && p.type === 'poe').length }));
}

export function poeConsumers(cat, state) {
  return (state.devices || [])
    .filter((d) => isConsumer(cat[d.type]))
    .map((d) => ({ uid: d.uid, type: d.type, hasAc: hasAc(cat[d.type]) }));
}

function cableTo(state, uid, type) {
  return (state.cables || []).find((c) => c.to.uid === uid && c.to.port.startsWith(`in-${type}-`));
}
function cableFrom(state, uid, type) {
  return (state.cables || []).find((c) => c.from.uid === uid && c.from.port.startsWith(`out-${type}-`));
}

// Energia: uma saída PoE alimenta no máximo uma entrada PoE; o switch precisa
// ele próprio estar alimentado (AC ou outra fonte ativa repassada por active).
export function poePowerState(cat, state, active = null) {
  const used = new Set();
  const powered = new Map();
  for (const c of poeConsumers(cat, state)) {
    const cable = cableTo(state, c.uid, 'poe');
    const srcUid = cable?.from.uid;
    const src = poeSources(cat, state).find((s) => s.uid === srcUid);
    const srcActive = active ? active.get(srcUid) === true : true;
    const capacityOk = Boolean(src) && !used.has(srcUid);
    powered.set(c.uid, Boolean(cable && src && srcActive && capacityOk));
    if (powered.get(c.uid)) used.add(srcUid);
  }
  const bySource = Object.fromEntries(poeSources(cat, state).map((s) => [s.uid, 0]));
  for (const [uid, ok] of powered) {
    if (!ok) continue;
    const srcUid = cableTo(state, uid, 'poe')?.from.uid;
    if (srcUid && bySource[srcUid] !== undefined) bySource[srcUid] += 1;
  }
  return { powered, bySource };
}

// Dados trafegam em cabos próprios (rj45/ndi/fiber), independentes da alimentação PoE.
export function poeDataPaths(cat, state) {
  return (state.cables || []).filter((c) => POE_DATA_TYPES.includes(c.type));
}

// Dados e alimentação podem compartilhar o mesmo par de cobre, mas são caminhos
// distintos: PoE NÃO é programa e um cabo de rede sem energia não alimenta remotely.
export function poeAnalysis(cat, state, active = null) {
  const sources = poeSources(cat, state);
  const consumers = poeConsumers(cat, state);
  const capacity = sources.reduce((n, s) => n + s.ports, 0);
  const power = poePowerState(cat, state, active);
  const demand = consumers.filter((c) => !c.hasAc || cableTo(state, c.uid, 'poe')).length;
  const problems = [];
  if (!sources.length && consumers.some((c) => cableTo(state, c.uid, 'poe'))) {
    problems.push({ code: 'no-source', message: T('Nenhuma fonte PoE na bancada', 'No PoE source on the bench', 'No hay fuente PoE en la mesa') });
  }
  if (demand > capacity) {
    problems.push({ code: 'budget', message: T('Saídas PoE insuficientes', 'Not enough PoE ports', 'Salidas PoE insuficientes') });
  }
  for (const c of consumers) {
    const cable = cableTo(state, c.uid, 'poe');
    if (!cable) continue;
    if (!sources.some((s) => s.uid === cable.from.uid)) {
      problems.push({ code: 'wrong-source', message: T('A alimentação não vem de uma fonte PoE', 'Power does not come from a PoE source', 'La alimentación no viene de una fuente PoE') });
    }
    if (active && active.get(cable.from.uid) === false) {
      problems.push({ code: 'source-off', message: T('Switch PoE sem alimentação', 'PoE switch has no power', 'El switch PoE no tiene alimentación') });
    }
  }
  for (const [uid, count] of Object.entries(power.bySource)) {
    if (count > 1) problems.push({ code: 'overload', message: T('Mais de um dispositivo na mesma saída PoE', 'More than one device on the same PoE port', 'Más de un dispositivo en el mismo puerto PoE') });
  }
  return {
    contract: POE_CONTRACT, sources, consumers, capacity, demand,
    powered: [...power.powered].filter(([, v]) => v).map(([uid]) => uid),
    bySource: power.bySource, problems,
    ok: problems.length === 0,
  };
}

// Classificação: PoE é alimentação; NDI/rj45 são dados; ctrl/tally são controle.
export function poeClassify(type) {
  if (type === 'poe') return 'power';
  if (POWER.has(type) || type === 'ac' || type === 'pilha') return 'power';
  if (CONTROL.has(type)) return 'control';
  if (POE_DATA_TYPES.includes(type)) return 'data';
  return 'signal';
}
