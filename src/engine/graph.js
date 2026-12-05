// Motor de sinal: funções puras, sem DOM. Testado em tests/engine.test.mjs.
// state = { devices: [{ uid, type, x, y }], cables: [{ id, from:{uid,port}, to:{uid,port}, type }] }
import { PORTS, PHYSICAL_CABLES, carriesSignal } from '../data/ports.js';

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
    if (pf.type === 'poe' || pt.type === 'poe') msg += ' PoE alimenta o equipamento; não é um cabo de programa.';
    if (pf.type === 'ctrl' || pt.type === 'ctrl') msg += ' Controle PTZ vai em porta de controle, separada do vídeo.';
    if (pt.type === 'fone') msg += ' Fone só liga na saída de um amplificador de fones. Mande uma saída XLR da mesa de som para o amplificador.';
    if (pf.type === 'fone') msg += ' A saída de fone vai direto num fone de ouvido.';
    return { ok: false, reason: 'type', msg };
  }
  if (used(state, from) || used(state, to)) return { ok: false, reason: 'busy', msg: 'Essa porta já está ocupada.' };
  return { ok: true, cable: { id: `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, from, to, type: pf.type } };
}

// Roteamento por canal do stagebox (issue #28). CONTRATO:
//   channelMap(cat, state, boxUid) -> [{ from, to, input, output, sourceUid, targetUid }]
//   `from`/`to` são os ÍNDICES REAIS das portas (in-xlr-3 -> from:3, out-xlr-2 -> to:2);
//   `input`/`output` guardam os ids das portas e `sourceUid`/`targetUid` as pontas dos cabos.
// O motor não tem memória de crosspoint interno: todo equipamento ativo repassa qualquer
// entrada para qualquer saída. O mapa registra, portanto, a correspondência FÍSICA observável
// nos cabos — toda entrada com cabo de sinal ligada a toda saída com cabo de sinal — sem
// renumear portas e sem inventar canais que não estão cabo a cabo. Trocar um cabo de porta
// muda o mapa; tirar o stagebox (ou passar uid inexistente) devolve [].
// Check de fase (sem exigir mudança no catálogo):
//   { type:'channel', role:'mic', via:'stagebox', from:3, to:2 }
// O check passa quando existe esse par num stagebox ativo, a origem em `from` tem o `role`
// pedido, está ativa, e o destino da saída `to` está ativo (com `reach:true`, até a internet).
const portIndex = (id) => {
  const match = String(id ?? '').match(/(\d+)$/);
  return match ? Number(match[1]) : 1;
};

export function channelMap(cat, state, boxUid) {
  if (!boxUid || !state || !Array.isArray(state.devices) || !Array.isArray(state.cables)) return [];
  const box = state.devices.find((d) => d.uid === boxUid);
  const boxDef = box && cat[box.type];
  if (!boxDef || !(boxDef.roles || []).includes('stagebox')) return [];
  const inputs = new Map(boxDef.ports.filter((p) => p.dir === 'in' && carriesSignal(p.type)).map((p) => [p.id, p]));
  const outputs = new Map(boxDef.ports.filter((p) => p.dir === 'out' && carriesSignal(p.type)).map((p) => [p.id, p]));
  if (!inputs.size || !outputs.size) return [];
  const inCables = state.cables.filter((c) => carriesSignal(c.type) && c.to.uid === boxUid && inputs.has(c.to.port) && c.type === inputs.get(c.to.port).type);
  const outCables = state.cables.filter((c) => carriesSignal(c.type) && c.from.uid === boxUid && outputs.has(c.from.port) && c.type === outputs.get(c.from.port).type);
  const pairs = [];
  for (const inc of inCables) {
    for (const outc of outCables) {
      pairs.push({
        from: portIndex(inc.to.port), to: portIndex(outc.from.port),
        input: inc.to.port, output: outc.from.port,
        sourceUid: inc.from.uid, targetUid: outc.to.uid,
      });
    }
  }
  return pairs.sort((a, b) => a.from - b.from || a.to - b.to);
}

// Mesmo contrato usado por evaluate() e findProblem(); `active`/`air` são opcionais.
export function channelOk(cat, state, check, active = computeActive(cat, state), air = onAir(cat, state, active)) {
  if (!check || !Number.isFinite(check.from) || !Number.isFinite(check.to)) return false;
  const via = check.via ?? 'stagebox';
  const boxes = (check.boxUid
    ? state.devices.filter((d) => d.uid === check.boxUid)
    : state.devices.filter((d) => (cat[d.type]?.roles || []).includes(via) || d.type === via));
  return boxes.some((box) => active.get(box.uid) && channelMap(cat, state, box.uid).some((p) =>
    p.from === check.from && p.to === check.to &&
    (check.role == null || (def(cat, state, p.sourceUid)?.roles || []).includes(check.role)) &&
    active.get(p.sourceUid) && active.get(p.targetUid) &&
    (check.reach !== true || air.has(p.targetUid))));
}

// Entrada alimentada por cabo vindo de um equipamento ativo.
const powered = (state, active, uid, port) => {
  const c = state.cables.find(c => c.to.uid === uid && c.to.port === port);
  return Boolean(c && active.get(c.from.uid));
};

// Quais equipamentos estão funcionando: toda entrada obrigatória (energia, pilha, lente)
// precisa de cabo vindo de um equipamento que também funciona. Ponto fixo iterativo.
// `altReq` declara grupos de fontes alternativas: para cada grupo, PELO MENOS UMA entrada
// listada precisa estar alimentada. Ex.: câmera PTZ aceita AC ou PoE (`[['in-ac-1','in-poe-1']]`).
export function computeActive(cat, state) {
  const active = new Map(state.devices.map(d => [d.uid, false]));
  let changed = true;
  while (changed) {
    changed = false;
    for (const d of state.devices) {
      if (active.get(d.uid)) continue;
      const def = cat[d.type];
      const reqOk = def.ports.filter(p => p.dir === 'in' && p.req)
        .every(p => powered(state, active, d.uid, p.id));
      const altOk = (def.altReq || []).every(group =>
        !Array.isArray(group) || group.length === 0 || group.some(port => powered(state, active, d.uid, port)));
      if (reqOk && altOk) { active.set(d.uid, true); changed = true; }
    }
  }
  return active;
}

const missingPort = (p) => ({ ac: 'Sem energia', pilha: 'Sem pilhas', lente: 'Sem lente', poe: 'Sem PoE', phantom: 'Sem phantom power' }[p.type] || `Falta ${PORTS[p.type].label}`);
const missingGroup = (def, group) => {
  const ports = group.map(id => def.ports.find(p => p.id === id)).filter(Boolean);
  const types = new Set(ports.map(p => p.type));
  if (types.size === 1) return missingPort(ports[0]);
  if (types.has('ac') && types.has('poe')) return 'Sem energia (AC ou PoE)';
  return `Falta ${[...types].map(t => PORTS[t]?.label ?? t).join(' ou ')}`;
};

// O que falta para um equipamento funcionar (para mostrar no card).
export function missing(cat, state, uid, active) {
  const d = state.devices.find(d => d.uid === uid);
  const def = cat[d.type];
  const faltando = def.ports.filter(p => p.dir === 'in' && p.req)
    .filter(p => !powered(state, active, uid, p.id))
    .map(missingPort);
  for (const group of def.altReq || []) {
    if (!Array.isArray(group) || group.length === 0) continue;
    if (!group.some(port => powered(state, active, uid, port))) faltando.push(missingGroup(def, group));
  }
  return faltando;
}

// Conjunto de equipamentos cujo sinal chega na internet passando só por equipamentos funcionando.
export function onAir(cat, state, active = computeActive(cat, state)) {
  const rev = new Map();
  for (const c of state.cables) {
    if (!carriesSignal(c.type)) continue;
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

// Conjunto de equipamentos ativos que recebem sinal (cabos de programa, só por equipamentos ativos)
// vindo de equipamentos com um dos roles de origem. Usado no check 'fed' (ex.: retorno de fone).
// `fedFromMics` mantém o contrato antigo (origem role 'mic'); `fedFromRoles` permite validar
// outras origens de áudio, como um instrumento P10 que entra na DI.
export function fedFromRoles(cat, state, roles, active = computeActive(cat, state)) {
  const fwd = new Map();
  for (const c of state.cables) {
    if (!carriesSignal(c.type)) continue;
    if (!fwd.has(c.from.uid)) fwd.set(c.from.uid, []);
    fwd.get(c.from.uid).push(c.to.uid);
  }
  const list = Array.isArray(roles) ? roles : [roles];
  const sources = state.devices.filter(d => list.some(r => cat[d.type].roles.includes(r)) && active.get(d.uid)).map(d => d.uid);
  const seen = new Set(sources), fed = new Set(), queue = [...sources];
  while (queue.length) {
    const u = queue.shift();
    for (const down of fwd.get(u) || []) if (!seen.has(down) && active.get(down)) { seen.add(down); fed.add(down); queue.push(down); }
  }
  return fed;
}

export const fedFromMics = (cat, state, active = computeActive(cat, state)) =>
  fedFromRoles(cat, state, ['mic'], active);

// Equipamentos com o role dado, ativos, cujo sinal chega na internet passando por pelo menos um cabo do tipo
// `cable` (ex.: câmera HDMI -> conversor -> cabo SDI -> captura conta para 'sdi'). Busca no grafo de sinal
// (cabos não utilitários, só equipamentos ativos) com estado (equipamento, já passou pelo cabo?).
export function reachedVia(cat, state, role, cable, active = computeActive(cat, state)) {
  const fwd = new Map();
  for (const c of state.cables) {
    if (!carriesSignal(c.type)) continue;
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
// sem roles (distribuidor) ou com roles transparentes (conversor, captura), que precisam estar
// ativos para repassar o sinal. Ex.: TV ← distribuidor ← PC de projeção mostra 'projection';
// monitor ← conversor ← câmera continua mostrando 'camera'. TV ← PC de corte mostra 'mixer'.
const TRANSPARENT_ROLES = new Set(['converter', 'capture', 'distributor']);
const isTransparent = (def) => (def.roles || []).every((r) => TRANSPARENT_ROLES.has(r));
export function sourcesOf(cat, state, uid, active = computeActive(cat, state)) {
  const found = new Set(), seen = new Set([uid]), queue = [uid];
  while (queue.length) {
    const u = queue.shift();
    for (const c of state.cables) {
      if (c.to.uid !== u || !carriesSignal(c.type) || seen.has(c.from.uid)) continue;
      const up = c.from.uid; seen.add(up);
      if (!active.get(up)) continue;
      const upDef = def(cat, state, up);
      if (upDef?.roles.length && !isTransparent(upDef)) found.add(up); else queue.push(up);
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
// `options.owned` (Set/array de uids ou ids de equipamentos próprios) é repassado ao bill no
// check de verba; sem ele, o custo é 100% locado como sempre.
export function evaluate(cat, state, briefing, options = {}) {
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
    else if (k.type === 'channel') { ok = channelOk(cat, state, k, active, air); detail = ok ? `${k.from}→${k.to}` : 'sem rota de canal'; }
    else if (k.type === 'allActive') { const off = state.devices.filter(d => !active.get(d.uid)); ok = state.devices.length > 2 && off.length === 0; detail = off.length ? `${off.length} desligado(s)` : ''; }
    else if (k.type === 'monitor') {
      // role opcional (padrão 'monitor'): ex. 'screen' para o telão fixo do local (sem energia = já ativo).
      ok = withRole(cat, state, k.role ?? 'monitor').some(m => active.get(m.uid) && state.cables.some(c => c.to.uid === m.uid && carriesSignal(c.type) && air.has(c.from.uid) && def(cat, state, c.from.uid).roles.includes('mixer')));
    }
    else if (k.type === 'budget') {
      const cost = bill(cat, state, options).total;
      if (briefing.budget == null) { ok = true; detail = `${cost}`; }
      else { ok = state.devices.some(d => !cat[d.type].fixed) && cost <= briefing.budget; detail = `${cost}/${briefing.budget}`; }
    }
    return { ...r, ok, detail };
  });
  return { reqs, allOk: reqs.every(r => r.ok), active, air };
}

// Cabos que carregam sinal até o ar (para a animação do teste).
export const liveCables = (state, air) => state.cables.filter(c => carriesSignal(c.type) && air.has(c.from.uid) && air.has(c.to.uid));

// Lista de cabos para levar e custo total (issue #16).
// `options.owned` aceita Set ou array de uids e/ou ids do catálogo. Equipamento próprio NÃO
// paga diária: paga desgaste de 10% do preço (arredondado a centavos); locado paga o preço
// cheio. `gear` permanece a soma dos itens locados, `wear` o desgaste e `ownedSavings` a
// economia frente à locação; `total = gear + wear + cableCost`. Sem `owned`, o resultado é
// byte a byte o de antes (mesmas chaves, mesmos números): nenhuma fase/career muda.
export function bill(cat, state, options = {}) {
  const cables = {};
  for (const c of state.cables) if (PHYSICAL_CABLES.includes(c.type)) cables[c.type] = (cables[c.type] || 0) + 1;
  const rawOwned = options && options.owned;
  const owned = rawOwned == null ? null
    : new Set(rawOwned instanceof Set ? rawOwned : (Array.isArray(rawOwned) ? rawOwned : [rawOwned]));
  let gear = 0, wear = 0, ownedSavings = 0;
  const ownedItems = [];
  for (const d of state.devices) {
    const price = cat[d.type].price;
    if (owned && (owned.has(d.uid) || owned.has(d.type))) {
      const cost = Math.round(price * 10) / 100; // 10% do preço, sem erro de ponto flutuante.
      wear += cost;
      ownedSavings += price - cost;
      ownedItems.push(d.uid);
    } else gear += price;
  }
  const cableCost = Object.entries(cables).reduce((s, [t, n]) => s + PORTS[t].cost * n, 0);
  const items = state.devices.filter(d => !cat[d.type].fixed).length;
  const result = { cables, gear, cableCost, total: gear + wear + cableCost, items };
  if (!owned) return result;
  return { ...result, wear: Math.round(wear * 100) / 100, ownedSavings: Math.round(ownedSavings * 100) / 100, owned: ownedItems };
}

// Dificuldade reutilizável: devolve uma cópia do briefing com verba e critério de estrelas ajustados.
// Recebe um item de DIFFICULTIES (src/data/briefings.js). Nunca muta o briefing original: o catálogo e os
// testes continuam jogando a fase na dificuldade normal, e a UI aplica o modificador da fase escolhida.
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

// Bancada salva antes das dificuldades ({ state, seen }) não tem `difficulty`: continua na Normal.
// Um valor desconhecido também cai na Normal (save de versão futura não quebra a fase).
// O id padrão mora em src/data/briefings.js (DEFAULT_DIFFICULTY); aqui é só o formato do save.
export function savedDifficulty(raw, ids = [], fallback = 'normal') {
  const id = raw && typeof raw === 'object' ? raw.difficulty : undefined;
  return ids.includes(id) ? id : fallback;
}

// Nota da montagem (0 a 3 estrelas). Devolve { stars, onAir, withinBudget, efficient, cost, budget, profit }.
// onAir: todos os requisitos menos o de verba passam. 1 estrela: no ar. 2: no ar e dentro da verba.
// 3: também eficiente (custo <= refCost * briefing.stars.efficiency e erros de conexão <= briefing.stars.mistakes,
// tolerância padrão 0). Sem budget no briefing: withinBudget = true e profit = -cost.
export function stars(cat, state, briefing, { refCost, mistakes = 0, owned } = {}) {
  const { reqs } = evaluate(cat, state, briefing, { owned });
  const onAir = reqs.filter(r => r.check.type !== 'budget').every(r => r.ok);
  const cost = bill(cat, state, { owned }).total;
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
//  3. { kind:'missing', role, msg }        falta equipamento (count, perRole, ou nenhum/poucos itens da role)
//  4. { kind:'budget', msg }               só a verba falhando
// Valor na moeda do jogo, no mesmo formato da UI: "$ 1.234".
const money = (n) => (n < 0 ? '- ' : '') + '$ ' + Math.abs(n).toLocaleString('pt-BR');
const SIGNAL_CHECKS =new Set(['reach', 'via', 'through', 'fed', 'shows', 'monitor', 'channel']);
export function findProblem(cat, state, briefing, options = {}) {
  const ev = evaluate(cat, state, briefing, options);
  if (ev.allOk) return null;
  const { active, air } = ev;

  for (const d of state.devices) {
    if (active.get(d.uid)) continue;
    const def = cat[d.type];
    const reqPort = def.ports.find(p => p.dir === 'in' && p.req && !powered(state, active, d.uid, p.id));
    const altPort = (def.altReq || [])
      .filter(group => Array.isArray(group) && group.length)
      .find(group => !group.some(id => powered(state, active, d.uid, id)))?.[0];
    const msg = missing(cat, state, d.uid, active)[0] || 'Equipamento desligado';
    return { kind: 'inactive', uid: d.uid, port: reqPort?.id || altPort, msg };
  }

  const failing = ev.reqs.filter(r => !r.ok);
  const freePort = (uid) => {
    const sig = cat[state.devices.find(d => d.uid === uid).type].ports.filter(p => carriesSignal(p.type) && !used(state, { uid, port: p.id }));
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
    const outs = (u) => state.cables.filter(c => c.from.uid === u && carriesSignal(c.type));
    if (!outs(uid).length) return null;
    const passes = (u) => def(cat, state, u)?.ports.some(p => p.dir === 'out' && carriesSignal(p.type));
    const seen = new Set([uid]), queue = [uid];
    let last = uid;
    while (queue.length) {
      const u = queue.shift();
      if (passes(u)) last = u;
      for (const c of outs(u)) if (!seen.has(c.to.uid) && active.get(c.to.uid)) { seen.add(c.to.uid); queue.push(c.to.uid); }
    }
    if (last === uid) return null;
    const sent = new Set(outs(last).map(c => c.type));
    const free = def(cat, state, last).ports.filter(p => p.dir === 'out' && carriesSignal(p.type) && !sent.has(p.type) && !used(state, { uid: last, port: p.id }));
    const port = (free.find(p => netTypes.has(p.type)) || free[0])?.id;
    const name = def(cat, state, last).name ?? state.devices.find(d => d.uid === last).type;
    const msg = `${label}: o sinal chega até aqui (${name}), mas não segue para a internet.`;
    return port ? { kind: 'signal', uid: last, port, msg } : { kind: 'signal', uid: last, msg };
  };
  const missingOut = [];  // [índice do requisito, problema], para manter a ordem do briefing
  for (const r of failing) {
    const k = r.check, label = r.label ?? r.id, i = failing.indexOf(r);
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
    else if (k.type === 'shows') {
      if (!withRole(cat, state, k.source).length) { missingOut.push([i, { kind: 'missing', role: k.source, msg: `${label}: falta a fonte que esta tela deve mostrar.` }]); continue; }
      const ok = showing(cat, state, role, k.source, active); hit = items.find(d => !ok.has(d.uid)); msg = `${label}: esta tela não mostra a fonte certa.`;
    }
    else if (k.type === 'monitor') { hit = items[0]; msg = `${label}: esta tela não recebe a saída do corte no ar.`; }
    else if (k.type === 'channel') {
      hit = (k.role ? withRole(cat, state, k.role) : withRole(cat, state, k.via ?? 'stagebox'))[0];
      msg = `${label}: o canal ${k.from}→${k.to} do stagebox não está roteado.`;
    }
    // reach/via/through com o item fora do ar: o problema é "não chega"; aponta onde o sinal para.
    if (hit && ['reach', 'via', 'through'].includes(k.type) && !air.has(hit.uid)) { const p = stuck(hit.uid, label); if (p) return p; }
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
    const cost = bill(cat, state, options).total;
    const msg = briefing.budget != null && cost > briefing.budget
      ? `${b.label ?? b.id}: custo ${money(cost)} acima da verba de ${money(briefing.budget)}. Procure um caminho mais barato.`
      : `${b.label ?? b.id}: monte o setup para calcular o custo.`;
    return { kind: 'budget', msg };
  }
  return null;
}
