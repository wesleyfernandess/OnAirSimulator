// Motor de sinal: funções puras, sem DOM. Testado em tests/engine.test.mjs.
// state = { devices: [{ uid, type, x, y }], cables: [{ id, from:{uid,port}, to:{uid,port}, type }] }
import { PORTS, UTILITY, PHYSICAL_CABLES } from '../data/ports.js';

export const def = (cat, state, uid) => cat[state.devices.find(d => d.uid === uid)?.type];
export const portOf = (cat, state, ref) => def(cat, state, ref.uid)?.ports.find(p => p.id === ref.port);
const used = (state, ref) => state.cables.some(c => (c.from.uid === ref.uid && c.from.port === ref.port) || (c.to.uid === ref.uid && c.to.port === ref.port));

// Valida um cabo entre duas portas (em qualquer ordem). Devolve { ok, msg, cable } ou { ok:false, reason, msg }.
// reason: 'type' (tipo errado) e 'dir' (saída com saída) são erros de lógica; 'busy', 'self' e 'missing' são enganos de clique.
export function canConnect(cat, state, a, b) {
  if (a.uid === b.uid) return { ok: false, reason: 'self', msg: 'Não dá para ligar um equipamento nele mesmo.' };
  const pa = portOf(cat, state, a), pb = portOf(cat, state, b);
  if (!pa || !pb) return { ok: false, reason: 'missing', msg: 'Porta não encontrada.' };
  if (pa.dir === pb.dir) return { ok: false, reason: 'dir', msg: pa.dir === 'out' ? 'As duas portas são saídas. Ligue uma saída numa entrada.' : 'As duas portas são entradas. Ligue uma saída numa entrada.' };
  const [from, to, pf, pt] = pa.dir === 'out' ? [a, b, pa, pb] : [b, a, pb, pa];
  if (pf.type !== pt.type) {
    let msg = `Não encaixa: ${PORTS[pf.type].label} não liga em ${PORTS[pt.type].label}.`;
    if (pf.type === 'hdmi' && pt.type === 'sdi') msg += ' Use um conversor HDMI → SDI.';
    if (pf.type === 'hdmi' && pt.type === 'usb') msg += ' Use uma captura HDMI → USB entre os dois.';
    if (pf.type === 'sdi' && pt.type === 'hdmi') msg += ' Use um conversor SDI → HDMI.';
    if (pt.type === 'fone') msg += ' Fone só liga na saída de um amplificador de fones. Mande uma saída XLR da mesa de som para o amplificador.';
    if (pf.type === 'fone') msg += ' A saída de fone vai direto num fone de ouvido.';
    return { ok: false, reason: 'type', msg };
  }
  if (used(state, from) || used(state, to)) return { ok: false, reason: 'busy', msg: 'Essa porta já está ocupada.' };
  return { ok: true, cable: { id: `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, from, to, type: pf.type } };
}

// Quais equipamentos estão funcionando: toda entrada obrigatória (energia, pilha, lente)
// precisa de cabo vindo de um equipamento que também funciona. Ponto fixo iterativo.
export function computeActive(cat, state) {
  const active = new Map(state.devices.map(d => [d.uid, false]));
  let changed = true;
  while (changed) {
    changed = false;
    for (const d of state.devices) {
      if (active.get(d.uid)) continue;
      const ok = cat[d.type].ports.filter(p => p.dir === 'in' && p.req).every(p => {
        const c = state.cables.find(c => c.to.uid === d.uid && c.to.port === p.id);
        return c && active.get(c.from.uid);
      });
      if (ok) { active.set(d.uid, true); changed = true; }
    }
  }
  return active;
}

// O que falta para um equipamento funcionar (para mostrar no card).
export function missing(cat, state, uid, active) {
  const d = state.devices.find(d => d.uid === uid);
  return cat[d.type].ports.filter(p => p.dir === 'in' && p.req).filter(p => {
    const c = state.cables.find(c => c.to.uid === uid && c.to.port === p.id);
    return !c || !active.get(c.from.uid);
  }).map(p => ({ ac: 'Sem energia', pilha: 'Sem pilhas', lente: 'Sem lente' }[p.type] || `Falta ${PORTS[p.type].label}`));
}

// Conjunto de equipamentos cujo sinal chega na internet passando só por equipamentos funcionando.
export function onAir(cat, state, active = computeActive(cat, state)) {
  const rev = new Map();
  for (const c of state.cables) {
    if (UTILITY.has(c.type)) continue;
    if (!rev.has(c.to.uid)) rev.set(c.to.uid, []);
    rev.get(c.to.uid).push(c.from.uid);
  }
  const air = new Set(), queue = state.devices.filter(d => cat[d.type].roles.includes('internet') && active.get(d.uid)).map(d => d.uid);
  queue.forEach(u => air.add(u));
  while (queue.length) {
    const u = queue.shift();
    for (const up of rev.get(u) || []) if (!air.has(up) && active.get(up)) { air.add(up); queue.push(up); }
  }
  return air;
}

const withRole = (cat, state, role) => state.devices.filter(d => cat[d.type].roles.includes(role));

// Conjunto de equipamentos ativos que recebem sinal (cabos não utilitários, só por equipamentos ativos)
// vindo de algum microfone ativo (role 'mic'). Usado no check 'fed' (ex.: retorno de fone).
export function fedFromMics(cat, state, active = computeActive(cat, state)) {
  const fwd = new Map();
  for (const c of state.cables) {
    if (UTILITY.has(c.type)) continue;
    if (!fwd.has(c.from.uid)) fwd.set(c.from.uid, []);
    fwd.get(c.from.uid).push(c.to.uid);
  }
  const mics = withRole(cat, state, 'mic').filter(d => active.get(d.uid)).map(d => d.uid);
  const seen = new Set(mics), fed = new Set(), queue = [...mics];
  while (queue.length) {
    const u = queue.shift();
    for (const down of fwd.get(u) || []) if (!seen.has(down) && active.get(down)) { seen.add(down); fed.add(down); queue.push(down); }
  }
  return fed;
}

// Equipamentos com o role dado, ativos, cujo sinal chega na internet passando por pelo menos um cabo do tipo
// `cable` (ex.: câmera HDMI -> conversor -> cabo SDI -> captura conta para 'sdi'). Busca no grafo de sinal
// (cabos não utilitários, só equipamentos ativos) com estado (equipamento, já passou pelo cabo?).
export function reachedVia(cat, state, role, cable, active = computeActive(cat, state)) {
  const fwd = new Map();
  for (const c of state.cables) {
    if (UTILITY.has(c.type)) continue;
    if (!fwd.has(c.from.uid)) fwd.set(c.from.uid, []);
    fwd.get(c.from.uid).push(c);
  }
  const isNet = (u) => def(cat, state, u)?.roles.includes('internet');
  const hit = new Set();
  for (const d of withRole(cat, state, role)) {
    if (!active.get(d.uid)) continue;
    const seen = new Set([`${d.uid}|0`]), queue = [[d.uid, false]];
    while (queue.length) {
      const [u, via] = queue.shift();
      if (via && isNet(u)) { hit.add(d.uid); break; }
      for (const c of fwd.get(u) || []) {
        const v = c.to.uid, nv = via || c.type === cable, key = `${v}|${nv ? 1 : 0}`;
        if (!active.get(v) || seen.has(key)) continue;
        seen.add(key); queue.push([v, nv]);
      }
    }
  }
  return hit;
}

// Telas (role `role`, ativas) cuja fonte tem o role `source` e está ativa. A fonte de uma tela é o primeiro
// equipamento com roles subindo pelo cabo de sinal (não utilitário) que entra nela, atravessando equipamentos
// sem roles (distribuidor, conversor, captura), que precisam estar ativos para repassar o sinal.
// Ex.: TV ← distribuidor ← PC de projeção mostra 'projection'; TV ← PC de corte mostra 'mixer'.
export function sourcesOf(cat, state, uid, active = computeActive(cat, state)) {
  const found = new Set(), seen = new Set([uid]), queue = [uid];
  while (queue.length) {
    const u = queue.shift();
    for (const c of state.cables) {
      if (c.to.uid !== u || UTILITY.has(c.type) || seen.has(c.from.uid)) continue;
      const up = c.from.uid; seen.add(up);
      if (!active.get(up)) continue;
      if (def(cat, state, up)?.roles.length) found.add(up); else queue.push(up);
    }
  }
  return found;
}

export function showing(cat, state, role, source, active = computeActive(cat, state)) {
  return new Set(withRole(cat, state, role).filter(d => active.get(d.uid) &&
    [...sourcesOf(cat, state, d.uid, active)].some(u => def(cat, state, u).roles.includes(source))).map(d => d.uid));
}

// Equipamentos com role `role` cujo sinal chega na internet e deixa de chegar se tirarmos do grafo os
// equipamentos com role `via` (ex.: corte → encoder → internet conta; corte → internet direto não conta).
export function reachedThrough(cat, state, role, via, active = computeActive(cat, state), air = onAir(cat, state, active)) {
  const without = new Map(active);
  for (const d of withRole(cat, state, via)) without.set(d.uid, false);
  const airWithout = onAir(cat, state, without);
  return new Set(withRole(cat, state, role).filter(d => air.has(d.uid) && !airWithout.has(d.uid)).map(d => d.uid));
}

// Avalia os requisitos de um briefing. Devolve { reqs:[{...req, ok, detail}], allOk, active, air }.
export function evaluate(cat, state, briefing) {
  const active = computeActive(cat, state), air = onAir(cat, state, active);
  let fed = null;
  const reqs = briefing.requirements.map(r => {
    const k = r.check;
    let ok = false, detail = '';
    if (k.type === 'reach') { const n = withRole(cat, state, k.role).filter(d => air.has(d.uid)).length; ok = n >= k.min; detail = `${Math.min(n, k.min)}/${k.min}`; }
    else if (k.type === 'count') { const n = withRole(cat, state, k.role).length; ok = n >= k.min; detail = `${Math.min(n, k.min)}/${k.min}`; }
    else if (k.type === 'perRole') { const n = withRole(cat, state, k.role).length, need = withRole(cat, state, k.per).length; ok = need > 0 && n >= need; detail = `${n}/${need}`; }
    else if (k.type === 'fed') { fed ??= fedFromMics(cat, state, active); const n = withRole(cat, state, k.role).filter(d => fed.has(d.uid)).length; ok = n >= k.min; detail = `${Math.min(n, k.min)}/${k.min}`; }
    else if (k.type === 'via') { const n = reachedVia(cat, state, k.role, k.cable, active).size; ok = n >= k.min; detail = `${Math.min(n, k.min)}/${k.min}`; }
    else if (k.type === 'shows') { const n = showing(cat, state, k.role, k.source, active).size; ok = n >= k.min; detail = `${Math.min(n, k.min)}/${k.min}`; }
    else if (k.type === 'through') { const n = reachedThrough(cat, state, k.role, k.via, active, air).size; ok = n >= k.min; detail = `${Math.min(n, k.min)}/${k.min}`; }
    else if (k.type === 'allActive') { const off = state.devices.filter(d => !active.get(d.uid)); ok = state.devices.length > 2 && off.length === 0; detail = off.length ? `${off.length} desligado(s)` : ''; }
    else if (k.type === 'monitor') {
      // role opcional (padrão 'monitor'): ex. 'screen' para o telão fixo do local (sem energia = já ativo).
      ok = withRole(cat, state, k.role ?? 'monitor').some(m => active.get(m.uid) && state.cables.some(c => c.to.uid === m.uid && !UTILITY.has(c.type) && air.has(c.from.uid) && def(cat, state, c.from.uid).roles.includes('mixer')));
    }
    else if (k.type === 'budget') {
      const cost = bill(cat, state).total;
      if (briefing.budget == null) { ok = true; detail = `${cost}`; }
      else { ok = state.devices.some(d => !cat[d.type].fixed) && cost <= briefing.budget; detail = `${cost}/${briefing.budget}`; }
    }
    return { ...r, ok, detail };
  });
  return { reqs, allOk: reqs.every(r => r.ok), active, air };
}

// Cabos que carregam sinal até o ar (para a animação do teste).
export const liveCables = (state, air) => state.cables.filter(c => !UTILITY.has(c.type) && air.has(c.from.uid) && air.has(c.to.uid));

// Lista de cabos para levar e custo total.
export function bill(cat, state) {
  const cables = {};
  for (const c of state.cables) if (PHYSICAL_CABLES.includes(c.type)) cables[c.type] = (cables[c.type] || 0) + 1;
  const gear = state.devices.reduce((s, d) => s + cat[d.type].price, 0);
  const cableCost = Object.entries(cables).reduce((s, [t, n]) => s + PORTS[t].cost * n, 0);
  const items = state.devices.filter(d => !cat[d.type].fixed).length;
  return { cables, gear, cableCost, total: gear + cableCost, items };
}

// Nota da montagem (0 a 3 estrelas). Devolve { stars, onAir, withinBudget, efficient, cost, budget, profit }.
// onAir: todos os requisitos menos o de verba passam. 1 estrela: no ar. 2: no ar e dentro da verba.
// 3: também eficiente (custo <= refCost * briefing.stars.efficiency e nenhum erro de conexão).
// Sem budget no briefing: withinBudget = true e profit = -cost.
export function stars(cat, state, briefing, { refCost, mistakes = 0 } = {}) {
  const { reqs } = evaluate(cat, state, briefing);
  const onAir = reqs.filter(r => r.check.type !== 'budget').every(r => r.ok);
  const cost = bill(cat, state).total;
  const budget = briefing.budget ?? null;
  const withinBudget = budget == null || cost <= budget;
  const factor = briefing.stars?.efficiency ?? 1.05;
  const efficient = refCost != null && cost <= refCost * factor && mistakes === 0;
  const n = !onAir ? 0 : !withinBudget ? 1 : !efficient ? 2 : 3;
  return { stars: n, onAir, withinBudget, efficient, cost, budget, profit: (budget ?? 0) - cost };
}

// Nível da carreira: 250 XP por nível, nível 1 começa em 0 XP.
export const XP_PER_LEVEL = 250;
export function levelFor(xp = 0) {
  const x = Math.max(0, Math.floor(xp));
  return { level: Math.floor(x / XP_PER_LEVEL) + 1, xpInLevel: x % XP_PER_LEVEL, xpForNext: XP_PER_LEVEL };
}

// Aplica o resultado de uma fase na carreira sem mutar a entrada.
// Só ganha o que melhorou: XP por estrela nova (100 cada) e dinheiro pelo lucro acima do melhor anterior (se no ar).
export function applyResult(career, phaseId, result) {
  const base = career && typeof career === 'object' ? career : {};
  const prev = base.phases?.[phaseId] || { bestStars: 0, bestProfit: 0, plays: 0 };
  const xp = Math.max(0, (result.stars || 0) - prev.bestStars) * 100;
  const money = result.onAir ? Math.max(0, result.profit - prev.bestProfit) : 0;
  const phase = {
    bestStars: Math.max(prev.bestStars, result.stars || 0),
    bestProfit: result.onAir ? Math.max(prev.bestProfit, result.profit) : prev.bestProfit,
    plays: (prev.plays || 0) + 1,
  };
  return {
    career: { version: 1, ...base, xp: (base.xp || 0) + xp, money: (base.money || 0) + money, phases: { ...(base.phases || {}), [phaseId]: phase } },
    gained: { xp, money },
  };
}
