// Motor de sinal: funções puras, sem DOM. Testado em tests/engine.test.mjs.
// state = { devices: [{ uid, type, x, y }], cables: [{ id, from:{uid,port}, to:{uid,port}, type }] }
import { PORTS, PHYSICAL_CABLES, carriesProgram, carriesAudio } from '../data/ports.js';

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
    if (pt.type === 'fone') msg += ' Fone não liga em saída de linha. Use a saída de fones (Phones) da mesa, da interface, do PC, do switcher ou de um amplificador de fones.';
    if (pf.type === 'fone') msg += ' Saída de fone é amplificada e vai direto num fone de ouvido; não entra em linha XLR/P10.';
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
      const fed = (portId) => {
        const c = state.cables.find(c => c.to.uid === d.uid && c.to.port === portId);
        return Boolean(c && active.get(c.from.uid));
      };
      const def = cat[d.type];
      const altGroups = Array.isArray(def.altReq) ? def.altReq : [];
      const altPorts = new Set(altGroups.flat());
      const plain = def.ports.filter(p => p.dir === 'in' && p.req && !altPorts.has(p.id));
      const ok = plain.every(p => fed(p.id)) && altGroups.every(group => group.some(fed));
      if (ok) { active.set(d.uid, true); changed = true; }
    }
  }
  return active;
}

// O que falta para um equipamento funcionar (para mostrar no card).
export function missing(cat, state, uid, active) {
  const d = state.devices.find(d => d.uid === uid);
  const def = cat[d.type];
  const altGroups = Array.isArray(def.altReq) ? def.altReq : [];
  const altPorts = new Set(altGroups.flat());
  const missingPorts = def.ports.filter(p => p.dir === 'in' && p.req && !altPorts.has(p.id)).filter(p => {
    const c = state.cables.find(c => c.to.uid === uid && c.to.port === p.id);
    return !c || !active.get(c.from.uid);
  });
  for (const group of altGroups) {
    const ok = group.some(id => {
      const c = state.cables.find(c => c.to.uid === uid && c.to.port === id);
      return Boolean(c && active.get(c.from.uid));
    });
    if (!ok) missingPorts.push({ type: String(group[0]).replace(/^(in|out)-/, '').replace(/-\d+$/, ''), id: group[0] });
  }
  return missingPorts.map(p => ({ ac: 'Sem energia', pilha: 'Sem pilhas', lente: 'Sem lente' }[p.type] || `Falta ${PORTS[p.type]?.label || p.id}`));
}

// Conjunto de equipamentos cujo sinal chega na internet passando só por equipamentos funcionando.
export function onAir(cat, state, active = computeActive(cat, state)) {
  const rev = new Map();
  for (const c of state.cables) {
    if (!carriesProgram(c.type)) continue;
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

// Conjunto de equipamentos ativos que recebem sinal (cabos de áudio/programa, só por equipamentos ativos)
// vindo de algum microfone ativo (role 'mic'). Usado no check 'fed' (ex.: retorno de fone) e na monitoração.
// Fone entra aqui porque leva áudio até o ouvido; não entra no `onAir`, porque não é programa.
export function fedFromMics(cat, state, active = computeActive(cat, state)) {
  const fwd = new Map();
  for (const c of state.cables) {
    if (!carriesAudio(c.type)) continue;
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

// Monitoração de fone: fone é destino, nunca fonte de áudio, distribuição ou transmissão.
// Devolve o estado de um equipamento com role `headphone`:
//   kind: 'cable' (fone com cabo), 'wireless' (receptor IEM/IFB) ou 'device' (sem entrada de áudio)
//   state: 'unplugged' (sem cabo), 'off' (ponta desligada), 'nosignal' (sem som de microfone na rota) ou 'live'
//   off: 'source' ou 'device' quando state é 'off' (qual ponta está desligada)
//   source: equipamento e porta que alimentam o fone (null sem cabo)
// Só há áudio se o cabo entra numa saída de fone, a origem está ativa e o `fedFromMics` alcança o fone.
export function monitorInfo(cat, state, uid, active = computeActive(cat, state), fed = fedFromMics(cat, state, active)) {
  const d = state.devices.find((x) => x.uid === uid);
  const e = d && cat[d.type];
  if (!e || !e.roles.includes('headphone')) return null;
  const jack = e.ports.find((p) => p.dir === 'in' && p.type === 'fone');
  const input = jack || e.ports.find((p) => p.dir === 'in' && p.type === 'rf') || e.ports.find((p) => p.dir === 'in');
  const base = { kind: jack ? 'cable' : input?.type === 'rf' ? 'wireless' : 'device', port: input ?? null, device: e.name, source: null };
  if (!input) return { ...base, state: 'unplugged' };
  const cable = state.cables.find((c) => c.to.uid === uid && c.to.port === input.id && c.type === input.type);
  if (!cable) return { ...base, state: 'unplugged' };
  const src = state.devices.find((x) => x.uid === cable.from.uid);
  const srcPort = src && cat[src.type].ports.find((p) => p.id === cable.from.port);
  const source = src ? { uid: src.uid, type: src.type, name: cat[src.type].name, port: srcPort ?? null, cable } : null;
  if (!src || !active.get(src.uid)) return { ...base, state: 'off', off: 'source', source };
  if (!active.get(uid)) return { ...base, state: 'off', off: 'device', source };
  if (!fed.has(uid)) return { ...base, state: 'nosignal', source };
  return { ...base, state: 'live', source };
}

// Estado de todos os destinos de monitoração da bancada (cards da interface e testes).
export function monitorState(cat, state, active = computeActive(cat, state)) {
  const fed = fedFromMics(cat, state, active), out = new Map();
  for (const d of state.devices) {
    const m = monitorInfo(cat, state, d.uid, active, fed);
    if (m) out.set(d.uid, m);
  }
  return out;
}

// Cabos de fone com áudio chegando (animação do teste e destaque da porta).
export function monitorCables(cat, state, active = computeActive(cat, state), mon = monitorState(cat, state, active)) {
  return new Set(state.cables.filter((c) => c.type === 'fone' && mon.get(c.to.uid)?.state === 'live').map((c) => c.id));
}

// Equipamentos com o role dado, ativos, cujo sinal chega na internet passando por pelo menos um cabo do tipo
// `cable` (ex.: câmera HDMI -> conversor -> cabo SDI -> captura conta para 'sdi'). Busca no grafo de sinal
// (cabos não utilitários, só equipamentos ativos) com estado (equipamento, já passou pelo cabo?).
export function reachedVia(cat, state, role, cable, active = computeActive(cat, state)) {
  const fwd = new Map();
  for (const c of state.cables) {
    if (!carriesProgram(c.type)) continue;
    if (!fwd.has(c.from.uid)) fwd.set(c.from.uid, []);
    fwd.get(c.from.uid).push(c);
  }
  const isNet = (u) => def(cat, state, u)?.roles.includes('internet');
  // O cabo que sai do CORTE é o sinal já produzido pela mesa, não a conexão da fonte:
  // depois do primeiro mixer o tipo de cabo não conta mais para a fonte.
  const isMixer = (u) => def(cat, state, u)?.roles.includes('mixer');
  const hit = new Set();
  for (const d of withRole(cat, state, role)) {
    if (!active.get(d.uid)) continue;
    const seen = new Set([`${d.uid}|0|0`]), queue = [[d.uid, false, false]];
    while (queue.length) {
      const [u, via, cut] = queue.shift();
      if (via && isNet(u)) { hit.add(d.uid); break; }
      for (const c of fwd.get(u) || []) {
        const v = c.to.uid, nv = via || (!cut && c.type === cable), ncut = cut || isMixer(v);
        const key = `${v}|${nv ? 1 : 0}|${ncut ? 1 : 0}`;
        if (!active.get(v) || seen.has(key)) continue;
        seen.add(key); queue.push([v, nv, ncut]);
      }
    }
  }
  return hit;
}

// Telas (role `role`, ativas) cuja fonte tem o role `source` e está ativa. A fonte de uma tela é o primeiro
// equipamento com roles subindo pelo cabo de programa (carriesProgram) que entra nela, atravessando equipamentos
// sem roles ou só com roles de TRANSPARENT_ROLES (distribuidor, conversor, captura), que precisam estar ativos
// para repassar o sinal. Ex.: TV ← distribuidor ← PC de projeção mostra 'projection';
// monitor ← conversor ← câmera continua mostrando 'camera'; TV ← PC de corte mostra 'mixer'.
export const TRANSPARENT_ROLES = new Set(['converter', 'capture', 'distributor']);
const isTransparent = (d) => (d?.roles ?? []).every(r => TRANSPARENT_ROLES.has(r));
export function sourcesOf(cat, state, uid, active = computeActive(cat, state)) {
  const found = new Set(), seen = new Set([uid]), queue = [uid];
  while (queue.length) {
    const u = queue.shift();
    for (const c of state.cables) {
      if (c.to.uid !== u || !carriesProgram(c.type) || seen.has(c.from.uid)) continue;
      const up = c.from.uid; seen.add(up);
      if (!active.get(up)) continue;
      if (isTransparent(def(cat, state, up))) queue.push(up); else found.add(up);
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

// Equipamentos com role `role` que continuam no ar quando os equipamentos com role `skip` são tratados como
// desligados (sentido contrário de reachedThrough). Ex.: câmera → corte direto conta; câmera só → replay → corte
// não conta (o corte perde a câmera enquanto o replay roda); câmera com saída direta e cópia para o replay conta.
export function reachedBypass(cat, state, role, skip, active = computeActive(cat, state)) {
  const without = new Map(active);
  for (const d of withRole(cat, state, skip)) without.set(d.uid, false);
  const airWithout = onAir(cat, state, without);
  return new Set(withRole(cat, state, role).filter(d => !cat[d.type].roles.includes(skip) && airWithout.has(d.uid)).map(d => d.uid));
}

// Posições de câmera operadas (check 'operated'). Cada equipamento ativo com role `camera-operator` vale 1.
// Sem `noPtz`: cada câmera `camera-ptz` ativa e controlada também vale 1. Controlada = ligada a um `ptz-controller`
// ativo por cabos rj45 (em qualquer sentido), direto ou atravessando switches de rede ativos. Switch de rede =
// equipamento sem roles cujas portas de sinal são todas rj45, com entrada e saída (switch-rede, roteador).
// Devolve { n, operators, ptz, controlled } (ptz = PTZ ativas na bancada; controlled = Set dos uids controlados).
const isNetSwitch = (e) => {
  if (!e || (e.roles ?? []).length) return false;
  const sig = e.ports.filter(p => carriesProgram(p.type));
  return sig.length > 1 && sig.every(p => p.type === 'rj45') && sig.some(p => p.dir === 'in') && sig.some(p => p.dir === 'out');
};
export function controlledPtz(cat, state, active = computeActive(cat, state)) {
  const adj = new Map();
  const link = (a, b) => { if (!adj.has(a)) adj.set(a, []); adj.get(a).push(b); };
  for (const c of state.cables) if (c.type === 'rj45') { link(c.from.uid, c.to.uid); link(c.to.uid, c.from.uid); }
  const hit = new Set();
  const ctrls = withRole(cat, state, 'ptz-controller').filter(d => active.get(d.uid)).map(d => d.uid);
  const seen = new Set(ctrls), queue = [...ctrls];
  while (queue.length) {
    const u = queue.shift();
    for (const v of adj.get(u) || []) {
      if (seen.has(v) || !active.get(v)) continue;
      seen.add(v);
      const e = def(cat, state, v);
      if (e.roles.includes('camera-ptz')) hit.add(v);
      if (isNetSwitch(e)) queue.push(v);
    }
  }
  return hit;
}
export function operatedCount(cat, state, { noPtz = false } = {}, active = computeActive(cat, state)) {
  const operators = withRole(cat, state, 'camera-operator').filter(d => active.get(d.uid)).length;
  const ptz = withRole(cat, state, 'camera-ptz').filter(d => active.get(d.uid));
  const controlled = noPtz ? new Set() : controlledPtz(cat, state, active);
  return { n: operators + ptz.filter(d => controlled.has(d.uid)).length, operators, ptz, controlled };
}

// Avalia os requisitos de um briefing. Devolve { reqs:[{...req, ok, detail}], allOk, active, air }.
export function evaluate(cat, state, briefing) {
  const active = computeActive(cat, state), air = onAir(cat, state, active);
  let fed = null;
  const reqs = briefing.requirements.map(r => {
    const k = r.check;
    let ok = false, detail = '';
    if (k.type === 'reach') {
      // Um equipamento de internet só conta como destino alcançado se o sinal de programa chega nele:
      // ficar ligado na tomada (ou ser o ponto fixo do local) não prova que a transmissão chega ali.
      const served = (d) => air.has(d.uid) && (!cat[d.type].roles.includes('internet')
        || state.cables.some(c => c.to.uid === d.uid && carriesProgram(c.type) && active.get(c.from.uid)));
      const n = withRole(cat, state, k.role).filter(served).length; ok = n >= k.min; detail = `${Math.min(n, k.min)}/${k.min}`;
    }
    else if (k.type === 'count') { const n = withRole(cat, state, k.role).length; ok = n >= k.min; detail = `${Math.min(n, k.min)}/${k.min}`; }
    else if (k.type === 'perRole') { const n = withRole(cat, state, k.role).length, need = withRole(cat, state, k.per).length; ok = need > 0 && n >= need; detail = `${n}/${need}`; }
    else if (k.type === 'fed') { fed ??= fedFromMics(cat, state, active); const n = withRole(cat, state, k.role).filter(d => fed.has(d.uid)).length; ok = n >= k.min; detail = `${Math.min(n, k.min)}/${k.min}`; }
    else if (k.type === 'via') { const n = reachedVia(cat, state, k.role, k.cable, active).size; ok = n >= k.min; detail = `${Math.min(n, k.min)}/${k.min}`; }
    else if (k.type === 'shows') { const n = showing(cat, state, k.role, k.source, active).size; ok = n >= k.min; detail = `${Math.min(n, k.min)}/${k.min}`; }
    else if (k.type === 'through') { const n = reachedThrough(cat, state, k.role, k.via, active, air).size; ok = n >= k.min; detail = `${Math.min(n, k.min)}/${k.min}`; }
    else if (k.type === 'bypass') { const n = reachedBypass(cat, state, k.role, k.skip, active).size; ok = n >= k.min; detail = `${Math.min(n, k.min)}/${k.min}`; }
    else if (k.type === 'operated') {
      // min e noPtz no check; sem eles, lidos de briefing.cameras ({ moving, noPtz }).
      const min = k.min ?? briefing.cameras?.moving ?? 1, noPtz = k.noPtz ?? briefing.cameras?.noPtz ?? false;
      const n = operatedCount(cat, state, { noPtz }, active).n; ok = n >= min; detail = `${Math.min(n, min)}/${min}`;
    }
    else if (k.type === 'allActive') {
    // "Tudo ligado" só vale com equipamento colocado pelo jogador: os fixos do local não montam a bancada.
    const off = state.devices.filter(d => !active.get(d.uid));
    const placed = state.devices.filter(d => !cat[d.type].fixed).length;
    ok = placed > 0 && off.length === 0;
    detail = off.length ? `${off.length} desligado(s)` : '';
  }
    else if (k.type === 'monitor') {
      // role opcional (padrão 'monitor'): ex. 'screen' para o telão fixo do local (sem energia = já ativo).
      // O monitor pode ser alimentado por distribuidor/conversor no meio: sobe pelo cabo até achar o corte.
      const fedByMixer = (uid) => {
        const seen = new Set([uid]), q = [uid];
        while (q.length) {
          const u = q.shift();
          for (const c of state.cables) {
            if (!carriesProgram(c.type)) continue;
            const other = c.to.uid === u ? c.from.uid : c.from.uid === u ? c.to.uid : null;
            if (!other || seen.has(other) || !active.get(other)) continue;
            const e = def(cat, state, other);
            if (!e) continue;
            if (e.roles.includes('mixer')) return air.has(other);
            if (isTransparent(e)) { seen.add(other); q.push(other); }
          }
        }
        return false;
      };
      ok = withRole(cat, state, k.role ?? 'monitor').some(m => active.get(m.uid) && fedByMixer(m.uid));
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
export const liveCables = (state, air) => state.cables.filter(c => carriesProgram(c.type) && air.has(c.from.uid) && air.has(c.to.uid));

// Lista de cabos para levar e custo total.
export function bill(cat, state) {
  const cables = {};
  for (const c of state.cables) if (PHYSICAL_CABLES.includes(c.type)) cables[c.type] = (cables[c.type] || 0) + 1;
  const gear = state.devices.reduce((s, d) => s + cat[d.type].price, 0);
  const cableCost = Object.entries(cables).reduce((s, [t, n]) => s + PORTS[t].cost * n, 0);
  const items = state.devices.filter(d => !cat[d.type].fixed).length;
  return { cables, gear, cableCost, total: gear + cableCost, items };
}

// Dificuldade reutilizável: devolve uma cópia do briefing com verba e critério de estrelas ajustados.
// `difficulty` = { id, name, summary, budgetFactor?, efficiencyDelta?, mistakesDelta?, zeroMistakes?, hints? }
// (perfis em DIFFICULTIES, src/data/briefings.js, quando o PR de dificuldades entrar). Nunca muta o briefing
// original: o catálogo e os testes continuam jogando a fase na Normal, e a UI aplica o perfil escolhido.
// Verba arredondada a $ 10; efficiency nunca abaixo de 0,5; mistakes nunca negativo (zeroMistakes força 0).
// Sem `difficulty`: devolve o próprio briefing. Fase sem verba continua sem verba.
export function applyDifficulty(briefing, difficulty) {
  if (!difficulty) return briefing;
  const budget = briefing.budget == null ? null
    : Math.max(0, Math.round((briefing.budget * (difficulty.budgetFactor ?? 1)) / 10) * 10);
  const stars0 = briefing.stars || {};
  const efficiency = Math.max(0.5, Math.round(((stars0.efficiency ?? 1.05) + (difficulty.efficiencyDelta ?? 0)) * 1000) / 1000);
  const mistakes = difficulty.zeroMistakes ? 0 : Math.max(0, (stars0.mistakes ?? 0) + (difficulty.mistakesDelta ?? 0));
  return {
    ...briefing,
    budget,
    stars: { ...stars0, efficiency, mistakes },
    difficulty: { id: difficulty.id, name: difficulty.name, summary: difficulty.summary, hints: difficulty.hints !== false },
  };
}

// Dificuldade salva na bancada (`onair-bancada-<id>`). Bancada salva antes das dificuldades ({ state, seen })
// não tem `difficulty`: cai no padrão. Um id fora de `ids` também cai no padrão (save de versão futura não
// quebra a fase). O id padrão mora nos dados (DEFAULT_DIFFICULTY); aqui é só a leitura do save.
export function savedDifficulty(raw, ids = [], fallback = 'normal') {
  const id = raw && typeof raw === 'object' ? raw.difficulty : undefined;
  return ids.includes(id) ? id : fallback;
}

// Nota da montagem (0 a 3 estrelas). Devolve { stars, onAir, withinBudget, efficient, cost, budget, profit }.
// onAir: todos os requisitos menos o de verba passam. 1 estrela: no ar. 2: no ar e dentro da verba.
// 3: também eficiente (custo <= refCost * briefing.stars.efficiency e erros de conexão <= briefing.stars.mistakes,
// tolerância padrão 0). Sem budget no briefing: withinBudget = true e profit = -cost.
export function stars(cat, state, briefing, { refCost, mistakes = 0 } = {}) {
  const { reqs } = evaluate(cat, state, briefing);
  const onAir = reqs.filter(r => r.check.type !== 'budget').every(r => r.ok);
  const cost = bill(cat, state).total;
  const budget = briefing.budget ?? null;
  const withinBudget = budget == null || cost <= budget;
  const factor = briefing.stars?.efficiency ?? 1.05;
  const tolerance = briefing.stars?.mistakes ?? 0;
  const efficient = refCost != null && cost <= refCost * factor && mistakes <= tolerance;
  const n = !onAir ? 0 : !withinBudget ? 1 : !efficient ? 2 : 3;
  return { stars: n, onAir, withinBudget, efficient, cost, budget, profit: (budget ?? 0) - cost };
}

// Nível da carreira: 250 XP por nível, nível 1 começa em 0 XP.
export const XP_PER_LEVEL = 250;
export function levelFor(xp = 0) {
  const x = Math.max(0, Math.floor(xp));
  return { level: Math.floor(x / XP_PER_LEVEL) + 1, xpInLevel: x % XP_PER_LEVEL, xpForNext: XP_PER_LEVEL };
}

// Cartas de ajuda: carreira nova ou antiga sem o campo começa com 1; nunca passa de MAX_CARDS.
export const MAX_CARDS = 3;
export function cardsOf(career) {
  const n = career && typeof career === 'object' ? career.cards : undefined;
  return Number.isFinite(n) ? Math.min(MAX_CARDS, Math.max(0, Math.floor(n))) : 1;
}

// Gasta 1 carta sem mutar a entrada. Sem cartas: { career (igual), ok: false }.
export function useCard(career) {
  const base = career && typeof career === 'object' ? career : {};
  const n = cardsOf(base);
  if (n <= 0) return { career: { ...base, cards: 0 }, ok: false };
  return { career: { ...base, cards: n - 1 }, ok: true };
}

// Aplica o resultado de uma fase na carreira sem mutar a entrada.
// Só ganha o que melhorou: XP por estrela nova (100 cada) e dinheiro pelo lucro acima do melhor anterior (se no ar).
// +1 carta de ajuda ao fechar a fase com 3 estrelas pela primeira vez (até MAX_CARDS).
export function applyResult(career, phaseId, result) {
  const base = career && typeof career === 'object' ? career : {};
  const prev = base.phases?.[phaseId] || { bestStars: 0, bestProfit: 0, plays: 0 };
  const xp = Math.max(0, (result.stars || 0) - prev.bestStars) * 100;
  const money = result.onAir ? Math.max(0, result.profit - prev.bestProfit) : 0;
  const had = cardsOf(base);
  const cards = (result.stars || 0) >= 3 && (prev.bestStars || 0) < 3 && had < MAX_CARDS ? 1 : 0;
  const phase = {
    bestStars: Math.max(prev.bestStars, result.stars || 0),
    bestProfit: result.onAir ? Math.max(prev.bestProfit, result.profit) : prev.bestProfit,
    plays: (prev.plays || 0) + 1,
  };
  return {
    career: { version: 1, ...base, xp: (base.xp || 0) + xp, money: (base.money || 0) + money, cards: had + cards, phases: { ...(base.phases || {}), [phaseId]: phase } },
    gained: { xp, money, cards },
  };
}

// Carta de ajuda: o primeiro problema da montagem, ou null se tudo passa. Ordem:
//  1. { kind:'inactive', uid, port, msg }  equipamento desligado (port = primeira entrada obrigatória sem fonte ativa)
//  2. { kind:'signal', uid, port?, msg }   requisito de sinal falhando com equipamento da role na bancada
//     (reach/via/fed: o item que não atende; shows/monitor: a tela; through: o corte; allActive já cai no 1)
//     port = primeira porta de sinal livre (saída; numa tela sem saída, entrada) se houver
//     reach/via/through com o item fora do ar e já mandando sinal por cabo: aponta o equipamento mais adiante
//     do caminho (ex.: o PC sem cabo para a internet), port = saída livre de um tipo que ele ainda não usa,
//     preferindo o tipo de entrada da internet (rj45); sem porta adequada, sem port
//     (fed segue apontando o item que não recebe som: o caminho dele vem dos microfones, não sai dele)
//     operated: PTZ ativa sem caminho rj45 até um controle ativo (havendo controle na bancada) aponta a PTZ,
//     port = entrada rj45 livre dela
//  3. { kind:'missing', role, msg }        falta equipamento (count, perRole, ou nenhum/poucos itens da role)
//     operated: role 'ptz-controller' se há PTZ sem controle e nenhum controle; senão 'camera-operator'
//  4. { kind:'budget', msg }               só a verba falhando
// Valor na moeda do jogo, no mesmo formato da UI: "$ 1.234".
const money = (n) => (n < 0 ? '- ' : '') + '$ ' + Math.abs(n).toLocaleString('pt-BR');
const SIGNAL_CHECKS = new Set(['reach', 'via', 'through', 'bypass', 'fed', 'shows', 'monitor']);
export function findProblem(cat, state, briefing) {
  const ev = evaluate(cat, state, briefing);
  if (ev.allOk) return null;
  const { active, air } = ev;

  for (const d of state.devices) {
    if (active.get(d.uid)) continue;
    const fedBy = (p) => state.cables.find(c => c.to.uid === d.uid && c.to.port === p.id);
    const port = cat[d.type].ports.find(p => p.dir === 'in' && p.req && !active.get(fedBy(p)?.from.uid));
    const msg = missing(cat, state, d.uid, active)[0] || 'Equipamento desligado';
    return { kind: 'inactive', uid: d.uid, port: port?.id, msg };
  }

  const failing = ev.reqs.filter(r => !r.ok);
  const freePort = (uid) => {
    const sig = cat[state.devices.find(d => d.uid === uid).type].ports.filter(p => carriesProgram(p.type) && !used(state, { uid, port: p.id }));
    return (sig.find(p => p.dir === 'out') || sig.find(p => p.dir === 'in'))?.id;
  };
  const signal = (uid, msg) => { const port = freePort(uid); return port ? { kind: 'signal', uid, port, msg } : { kind: 'signal', uid, msg }; };
  // Tipos de entrada da internet (na bancada; sem nenhuma, os do catálogo): a saída preferida para seguir adiante.
  const netDevs = withRole(cat, state, 'internet').map(d => cat[d.type]);
  const netTypes = new Set((netDevs.length ? netDevs : Object.values(cat).filter(e => e.roles?.includes('internet')))
    .flatMap(e => e.ports.filter(p => p.dir === 'in').map(p => p.type)));
  // Sinal que sai do item mas não chega na internet: segue os cabos de sinal para frente (só equipamentos ativos)
  // e aponta o equipamento mais adiante que ainda repassa sinal (tem saída de sinal; telas sem saída são ramos mortos).
  // port: saída de sinal livre, preferindo um tipo aceito pela internet e nunca um tipo que ele já manda por outro cabo.
  const stuck = (uid, label) => {
    const outs = (u) => state.cables.filter(c => c.from.uid === u && carriesProgram(c.type));
    if (!outs(uid).length) return null;
    const passes = (u) => def(cat, state, u)?.ports.some(p => p.dir === 'out' && carriesProgram(p.type));
    const seen = new Set([uid]), queue = [uid];
    let last = uid;
    while (queue.length) {
      const u = queue.shift();
      if (passes(u)) last = u;
      for (const c of outs(u)) if (!seen.has(c.to.uid) && active.get(c.to.uid)) { seen.add(c.to.uid); queue.push(c.to.uid); }
    }
    if (last === uid) return null;
    const sent = new Set(outs(last).map(c => c.type));
    const free = def(cat, state, last).ports.filter(p => p.dir === 'out' && carriesProgram(p.type) && !sent.has(p.type) && !used(state, { uid: last, port: p.id }));
    const port = (free.find(p => netTypes.has(p.type)) || free[0])?.id;
    const name = def(cat, state, last).name ?? state.devices.find(d => d.uid === last).type;
    const msg = `${label}: o sinal chega até aqui (${name}), mas não segue para a internet.`;
    return port ? { kind: 'signal', uid: last, port, msg } : { kind: 'signal', uid: last, msg };
  };
  const missingOut = [];  // [índice do requisito, problema], para manter a ordem do briefing
  for (const r of failing) {
    const k = r.check, label = r.label ?? r.id, i = failing.indexOf(r);
    if (k.type === 'operated') {
      const noPtz = k.noPtz ?? briefing.cameras?.noPtz ?? false;
      const { ptz, controlled } = operatedCount(cat, state, { noPtz }, active);
      const loose = noPtz ? null : ptz.find(d => !controlled.has(d.uid));
      if (loose && withRole(cat, state, 'ptz-controller').length) {
        const port = def(cat, state, loose.uid).ports.find(p => p.dir === 'in' && p.type === 'rj45' && !used(state, { uid: loose.uid, port: p.id }))?.id;
        const msg = `${label}: esta câmera PTZ não recebe o cabo de rede do controle de PTZ.`;
        return port ? { kind: 'signal', uid: loose.uid, port, msg } : { kind: 'signal', uid: loose.uid, msg };
      }
      if (loose) missingOut.push([i, { kind: 'missing', role: 'ptz-controller', msg: `${label}: as câmeras PTZ precisam de um controle de PTZ. Adicione do catálogo.` }]);
      else if (noPtz) missingOut.push([i, { kind: 'missing', role: 'camera-operator', msg: `${label}: o cliente não quer PTZ. Adicione um cinegrafista do catálogo.` }]);
      else missingOut.push([i, { kind: 'missing', role: 'camera-operator', msg: `${label}: falta alguém operando as câmeras. Adicione um cinegrafista ou use câmeras PTZ com controle.` }]);
      continue;
    }
    if (!SIGNAL_CHECKS.has(k.type)) continue;
    const role = k.type === 'monitor' ? (k.role ?? 'monitor') : k.role;
    const items = withRole(cat, state, role);
    let hit = null, msg = '';
    if (k.type === 'reach') { hit = items.find(d => !air.has(d.uid)); msg = `${label}: o sinal deste equipamento não chega na internet.`; }
    else if (k.type === 'via') { const ok = reachedVia(cat, state, role, k.cable, active); hit = items.find(d => !ok.has(d.uid)); msg = `${label}: o sinal deste equipamento não passa por cabo ${PORTS[k.cable]?.label ?? k.cable} até a internet.`; }
    else if (k.type === 'fed') { const ok = fedFromMics(cat, state, active); hit = items.find(d => !ok.has(d.uid)); msg = `${label}: não chega som de microfone aqui.`; }
    else if (k.type === 'through') {
      if (!withRole(cat, state, k.via).length) { missingOut.push([i, { kind: 'missing', role: k.via, msg: `${label}: falta um equipamento para o sinal passar.` }]); continue; }
      const ok = reachedThrough(cat, state, role, k.via, active, air); hit = items.find(d => !ok.has(d.uid)); msg = `${label}: o sinal deste equipamento não passa pelo caminho pedido antes da internet.`;
    }
    else if (k.type === 'bypass') {
      // Prefere o item que está no ar só pelo skip (o atalho); sem ele, o item fora do ar cai no "não chega".
      const ok = reachedBypass(cat, state, role, k.skip, active);
      hit = items.find(d => air.has(d.uid) && !ok.has(d.uid)) || items.find(d => !ok.has(d.uid));
      const name = hit && (def(cat, state, hit.uid)?.name ?? hit.type);
      const skipDev = withRole(cat, state, k.skip)[0], skipName = skipDev ? (cat[skipDev.type].name ?? skipDev.type) : k.skip;
      msg = `${label}: ${name} só chega no ar passando por ${skipName}. Ligue também um caminho direto.`;
    }
    else if (k.type === 'shows') {
      if (!withRole(cat, state, k.source).length) { missingOut.push([i, { kind: 'missing', role: k.source, msg: `${label}: falta a fonte que esta tela deve mostrar.` }]); continue; }
      const ok = showing(cat, state, role, k.source, active); hit = items.find(d => !ok.has(d.uid)); msg = `${label}: esta tela não mostra a fonte certa.`;
    }
    else if (k.type === 'monitor') { hit = items[0]; msg = `${label}: esta tela não recebe a saída do corte no ar.`; }
    // reach/via/through com o item fora do ar: o problema é "não chega"; aponta onde o sinal para.
    if (hit && ['reach', 'via', 'through', 'bypass'].includes(k.type) && !air.has(hit.uid)) { const p = stuck(hit.uid, label); if (p) return p; }
    if (hit) return signal(hit.uid, msg);
    missingOut.push([i, { kind: 'missing', role, msg: `${label}: falta equipamento. Adicione do catálogo.` }]);
  }

  failing.forEach((r, i) => {
    const k = r.check, label = r.label ?? r.id;
    if (k.type === 'count') missingOut.push([i, { kind: 'missing', role: k.role, msg: `${label}: falta equipamento. Adicione do catálogo.` }]);
    else if (k.type === 'perRole') {
      const none = !withRole(cat, state, k.per).length;
      missingOut.push([i, { kind: 'missing', role: none ? k.per : k.role, msg: `${label}: falta equipamento. Adicione do catálogo.` }]);
    }
    else if (k.type === 'allActive') missingOut.push([i, { kind: 'missing', role: null, msg: `${label}: a bancada ainda está vazia.` }]);
  });
  if (missingOut.length) return missingOut.sort((a, b) => a[0] - b[0])[0][1];

  const b = failing.find(r => r.check.type === 'budget');
  if (b) {
    const cost = bill(cat, state).total;
    const msg = briefing.budget != null && cost > briefing.budget
      ? `${b.label ?? b.id}: custo ${money(cost)} acima da verba de ${money(briefing.budget)}. Procure um caminho mais barato.`
      : `${b.label ?? b.id}: monte o setup para calcular o custo.`;
    return { kind: 'budget', msg };
  }
  return null;
}
