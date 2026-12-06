// Motor de sinal: funções puras, sem DOM. Testado em tests/engine.test.mjs.
// state = { devices: [{ uid, type, x, y }], cables: [{ id, from:{uid,port}, to:{uid,port}, type }] }
import { PORTS, PHYSICAL_CABLES, CONTROL, UTILITY, carriesProgram, carriesSignal } from '../data/ports.js';

export const def = (cat, state, uid) => defOf(cat, state.devices.find(d => d.uid === uid)?.type);
export const portOf = (cat, state, ref) => def(cat, state, ref.uid)?.ports.find(p => p.id === ref.port);
// Importações e saves malformados podem conter tipos inexistentes: o motor deve
// ignorá-los em vez de lançar TypeError (achado B06 da auditoria).
const defOf = (cat, type) => cat?.[type] || { ports: [], roles: [], price: 0, fixed: false };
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
    : state.devices.filter((d) => (defOf(cat, d.type)?.roles || []).includes(via) || d.type === via));
  return boxes.some((box) => active.get(box.uid) && channelMap(cat, state, box.uid).some((p) =>
    p.from === check.from && p.to === check.to &&
    (check.role == null || (def(cat, state, p.sourceUid)?.roles || []).includes(check.role)) &&
    active.get(p.sourceUid) && active.get(p.targetUid) &&
    (check.reach !== true || air.has(p.targetUid))));
}

// ---------------------------------------------------------------------------
// Roteamento interno por família. Tudo é opcional e puro: sem `state.routes` ou
// `state.selected` o motor continua com o contrato histórico (qualquer entrada
// ativa repassa para qualquer saída). Os índices das portas são os reais
// (`in-sdi-3` -> 3); nunca renumereamos nada.
// ---------------------------------------------------------------------------
const isState = (value) => Boolean(value) && typeof value === 'object' && Array.isArray(value.devices) && Array.isArray(value.cables);
const isCatalog = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value)
  && Object.values(value).some((e) => e && Array.isArray(e.ports));
const refOf = (value) => (value && typeof value === 'object' && !Array.isArray(value)
  && typeof value.uid === 'string' && typeof value.port === 'string'
  ? { uid: value.uid, port: value.port } : null);
const isNumber = (value) => typeof value === 'number' && Number.isFinite(value) && value > 0;

// Aceita (state, uid, cat?) e também (cat, state, uid) — a ordem usada pelas
// funções antigas do motor — para as APIs novas não tropeçarem em chamadas
// vindas de outra área do projeto.
function routeArgs(a, b, c) {
  if (isState(a)) return { state: a, uid: b, cat: isCatalog(c) ? c : null };
  if (isState(b)) return { state: b, uid: c, cat: isCatalog(a) ? a : null };
  return { state: null, uid: null, cat: null };
}

function activeUid(state, cat, active, uid) {
  if (active) {
    if (typeof active.get === 'function') return Boolean(active.get(uid));
    if (active instanceof Set) return active.has(uid);
    if (Array.isArray(active)) return active.includes(uid);
  }
  if (state?.active && state.active !== active) return activeUid(state, cat, state.active, uid);
  if (cat && isState(state)) return computeActive(cat, state).get(uid) === true;
  return true; // sem informação de energia, não inventamos desligamento.
}

const signalIn = (state, uid) => (state?.cables || [])
  .filter((c) => c.to.uid === uid && carriesSignal(c.type))
  .sort((a, b) => portIndex(a.to.port) - portIndex(b.to.port));
const signalOut = (state, uid) => (state?.cables || [])
  .filter((c) => c.from.uid === uid && carriesSignal(c.type))
  .sort((a, b) => portIndex(a.from.port) - portIndex(b.from.port));

const NETWORK_TYPES = new Set(['rj45', 'ndi', 'dante']);

// Switcher: PGM/PVW vêm de state.routes[uid] (refs de ponto de cabo). Aceitamos
// tanto a porta de origem ({ uid:'cam2', port:'out-sdi-1' }) quanto a entrada do
// switcher ({ uid:uid, port:'in-sdi-2' }). Sem rota, o fallback é determinístico:
// a primeira entrada de sinal alimentada por um equipamento ativo, por índice.
// O valor devolvido é sempre a PONTA DE ORIGEM (o que está no ar no barramento).
export function programOutput(state, uid, cat) { return busOutput(state, uid, cat, 'program'); }
export const previewOutput = (state, uid, cat) => busOutput(state, uid, cat, 'preview');

// Entradas de sinal do switcher, ordenadas pelo ÍNDICE REAL da porta. Serve para
// UI/checks mostrarem "entrada 1, 2, 3..." sem renumear portas do catálogo.
export function switcherInputs(state, uid, cat) {
  const args = routeArgs(state, uid, cat);
  if (!args.state || !args.uid) return [];
  const active = args.cat ? computeActive(args.cat, args.state) : args.state.active;
  return signalIn(args.state, args.uid).map((c) => ({
    index: portIndex(c.to.port), port: c.to.port,
    sourceUid: c.from.uid, sourcePort: c.from.port,
    active: activeUid(args.state, args.cat, active, c.from.uid),
  }));
}

// Uma rota declarada só é válida se apontar para uma ponta de cabo real.
const routeEndpoint = (state, ref) => Boolean(ref) && (state.cables || []).some((c) =>
  (c.from.uid === ref.uid && c.from.port === ref.port) ||
  (c.to.uid === ref.uid && c.to.port === ref.port));

function busOutput(state, uid, cat, bus) {
  const args = routeArgs(state, uid, cat);
  if (!args.state || !args.uid) return null;
  const declared = refOf(args.state.routes?.[args.uid]?.[bus]);
  if (declared && routeEndpoint(args.state, declared)) return declared;
  const active = args.cat ? computeActive(args.cat, args.state) : args.state.active;
  const first = signalIn(args.state, args.uid)
    .find((c) => activeUid(args.state, args.cat, active, c.from.uid)
      && matrixCableAllowed(args.state, c, args.cat, active));
  return first ? { uid: first.from.uid, port: first.from.port } : null;
}

// Filtros aplicados por onAir() SÓ quando há rota declarada. `inputPort`
// restringe qual entrada do switcher pode repassar; `outputPort` restringe qual
// saída pode seguir adiante; `sourceUid/port` restringe a origem upstream.
function programFilters(state) {
  const filters = new Map();
  if (!isState(state) || !state.routes || typeof state.routes !== 'object') return filters;
  for (const uid of Object.keys(state.routes)) {
    const ref = refOf(state.routes[uid]?.program);
    // Rota que aponta para dispositivo/porta inexistente é ignorada: ela não
    // pode sequestrar o caminho real de programa (achado B04).
    if (!ref || !state.devices.some((d) => d.uid === uid)) continue;
    if (!routeEndpoint(state, ref)) continue;
    if (ref.uid === uid) {
      if (/^out-/.test(ref.port)) filters.set(uid, { outputPort: ref.port });
      else if (/^in-/.test(ref.port)) filters.set(uid, { inputPort: ref.port });
      else filters.set(uid, { sourceUid: uid, sourcePort: ref.port });
    } else filters.set(uid, { sourceUid: ref.uid, sourcePort: ref.port });
  }
  return filters;
}

// Matriz: crosspoint por índice real da porta. Sem declaração, o pareamento é
// determinístico i -> i. `state.routes[uid].matrix` (ou `state.crosspoints[uid]`)
// aceita [{ from, to }], com from/to podendo ser índice ou id de porta.
export function matrixRoute(state, uid, cat) {
  const args = routeArgs(state, uid, cat);
  if (!args.state || !args.uid) return [];
  const { state: s, uid: u } = args;
  const ins = signalIn(s, u), outs = signalOut(s, u);
  if (!ins.length || !outs.length) return [];
  const crosspointIndex = (x, keys) => {
    for (const key of keys) if (x?.[key] != null) return portIndex(x[key]);
    return null;
  };
  const declared = s.routes?.[u]?.matrix ?? s.crosspoints?.[u] ?? s.matrix?.[u];
  const wanted = [];
  if (Array.isArray(declared)) {
    for (const x of declared) {
      const from = crosspointIndex(x, ['from', 'input', 'in', 'source']);
      const to = crosspointIndex(x, ['to', 'output', 'out', 'target']);
      if (from != null && to != null) wanted.push([from, to]);
    }
  }
  if (!wanted.length) {
    const maxIndex = Math.max(1, ...ins.map((c) => portIndex(c.to.port)), ...outs.map((c) => portIndex(c.from.port)));
    for (let i = 1; i <= maxIndex; i++) wanted.push([i, i]);
  }
  const pairs = [];
  for (const [from, to] of wanted) {
    const inc = ins.find((c) => portIndex(c.to.port) === from);
    const outc = outs.find((c) => portIndex(c.from.port) === to);
    if (!inc || !outc) continue;
    pairs.push({ from, to, input: inc.to.port, output: outc.from.port, sourceUid: inc.from.uid, targetUid: outc.to.uid });
  }
  return pairs.sort((a, b) => a.from - b.from || a.to - b.to);
}

// Monitor: state.selected[uid] pode ser a origem ({ uid, port }), o id da
// entrada do monitor ('in-hdmi-2') ou só o uid da origem. Devolvemos a origem
// selecionada; `sourcesOf` usa esse filtro quando `showing` encontra a seleção.
export function selectedInput(state, uid, cat) {
  const args = routeArgs(state, uid, cat);
  if (!args.state || !args.uid) return null;
  const sel = args.state.selected?.[args.uid];
  if (sel == null) return null;
  const ins = signalIn(args.state, args.uid);
  const port = typeof sel === 'string' ? sel
    : typeof sel === 'object' && !Array.isArray(sel) ? (sel.port ?? sel.input) : null;
  if (port != null) {
    // Uma referência explícita à origem prevalece: duas câmeras podem ter a
    // mesma porta lógica (out-sdi-1) sem colidir no monitor (achado B01).
    const declared = refOf(sel);
    const candidates = declared?.uid ? ins.filter((c) => c.from.uid === declared.uid) : ins;
    const hit = candidates.find((c) => c.to.port === String(port)) || candidates.find((c) => c.from.port === String(port));
    if (hit) return { uid: hit.from.uid, port: hit.from.port };
  }
  if (typeof sel === 'string') {
    const hit = ins.find((c) => c.from.uid === sel);
    if (hit) return { uid: hit.from.uid, port: hit.from.port };
  }
  const ref = refOf(sel);
  if (ref && ref.uid !== args.uid) return ref;
  return null;
}

// Entrada do monitor correspondente à seleção (para UI/checks por índice).
export function selectedPort(state, uid, cat) {
  const ref = selectedInput(state, uid, cat);
  if (!ref) return null;
  const args = routeArgs(state, uid, cat);
  const hit = signalIn(args.state, args.uid).find((c) => c.from.uid === ref.uid && c.from.port === ref.port);
  return hit?.to.port ?? null;
}

// Encoder: programa (cabo que carrega sinal, vindo de equipamento ativo) na
// entrada; saída de rede no barramento. Controle/tally/intercom NÃO contam.
export function encoderOutput(state, uid, cat) {
  const args = routeArgs(state, uid, cat);
  if (!args.state || !args.uid) return null;
  const { state: s, uid: u } = args;
  const device = s.devices?.find((d) => d.uid === u);
  const def = args.cat?.[device?.type];
  const netCable = signalOut(s, u).find((c) => NETWORK_TYPES.has(c.type));
  const outPort = def?.ports?.find((p) => p.dir === 'out' && NETWORK_TYPES.has(p.type))?.id
    ?? netCable?.from.port ?? 'out-rj45-1';
  const active = args.cat ? computeActive(args.cat, s) : s.active;
  const fed = signalIn(s, u).some((c) => carriesSignal(c.type) && activeUid(s, args.cat, active, c.from.uid)
    && matrixCableAllowed(s, c, args.cat, active));
  return fed ? { uid: u, port: outPort } : null;
}

// ---------------------------------------------------------------------------
// C01 — crosspoint REAL de matriz.
// `matrixRoute` descreve o pareamento; aqui ele passa a FILTRAR o grafo. Só uma
// declaração explícita (`state.routes[uid].matrix`, `state.crosspoints[uid]` ou
// `state.matrix[uid]`) cria restrição: sem declaração, vale o contrato histórico
// (toda entrada ativa repassa para toda saída). Um crosspoint só é válido se
// apontar para uma entrada e uma saída com cabo real e a entrada estiver viva.
// Rota inválida NÃO cria sinal: ela simplesmente não habilita nenhuma saída.
// ---------------------------------------------------------------------------
const matrixDeclaration = (s, u) => s?.routes?.[u]?.matrix ?? s?.crosspoints?.[u] ?? s?.matrix?.[u];

// Plano normalizado: índices reais das portas (in-sdi-3 -> 3), nunca renumeração.
// `null` significa "sem declaração" (não restringir); um plano com conjuntos
// vazios significa "declaração inválida" (bloquear tudo).
export function matrixPlan(state, uid, cat, active, cache) {
  const args = routeArgs(state, uid, cat);
  if (!args.state || !args.uid) return null;
  const key = args.uid;
  if (cache?.has(key)) return cache.get(key);
  const s = args.state, u = args.uid;
  const declared = matrixDeclaration(s, u);
  if (declared == null) { cache?.set(key, null); return null; }
  const ins = signalIn(s, u), outs = signalOut(s, u);
  const inBy = new Map(ins.map((c) => [portIndex(c.to.port), c]));
  const outBy = new Map(outs.map((c) => [portIndex(c.from.port), c]));
  const inIds = new Set(ins.map((c) => c.to.port)), outIds = new Set(outs.map((c) => c.from.port));
  // Um uid fantasma ("cam-fantasma") não tem dígitos e NÃO pode virar índice 1.
  const resolveIndex = (value, known) => {
    if (typeof value === 'number') return Number.isInteger(value) ? value : null;
    if (typeof value !== 'string') return null;
    if (known.has(value)) return portIndex(value);
    return /^\d+$/.test(value) ? Number(value) : null;
  };
  const power = args.cat ? computeActive(args.cat, s) : s.active;
  const live = (c) => activeUid(s, args.cat, active || power, c.from.uid);
  const pairs = [];
  if (Array.isArray(declared)) {
    for (const x of declared) {
      if (!x || typeof x !== 'object') continue;
      let from = null, to = null;
      for (const k of ['from', 'input', 'in', 'source']) if (x[k] != null) { from = resolveIndex(x[k], inIds); break; }
      for (const k of ['to', 'output', 'out', 'target']) if (x[k] != null) { to = resolveIndex(x[k], outIds); break; }
      if (!Number.isInteger(from) || !Number.isInteger(to)) continue;
      const inc = inBy.get(from), outc = outBy.get(to);
      if (!inc || !outc || !live(inc)) continue;
      pairs.push({ from, to, input: inc.to.port, output: outc.from.port, sourceUid: inc.from.uid, targetUid: outc.to.uid });
    }
  }
  const inputs = new Set(pairs.map((p) => p.from));
  const outputs = new Map();
  for (const p of pairs) {
    if (!outputs.has(p.to)) outputs.set(p.to, new Set());
    outputs.get(p.to).add(p.from);
  }
  const plan = { uid: u, declared, pairs, inputs, outputs };
  cache?.set(key, plan);
  return plan;
}

// Um cabo só participa do grafo se as duas pontas permitirem: na saída da
// matriz, o índice precisa estar habilitado por algum crosspoint válido; na
// entrada, o índice precisa ser usado por algum crosspoint válido.
export function matrixCableAllowed(state, cable, cat, active, cache) {
  if (!cable?.from || !cable?.to) return false;
  const from = matrixPlan(state, cable.from.uid, cat, active, cache);
  if (from && !from.outputs.has(portIndex(cable.from.port))) return false;
  const to = matrixPlan(state, cable.to.uid, cat, active, cache);
  if (to && !to.inputs.has(portIndex(cable.to.port))) return false;
  return true;
}

// ---------------------------------------------------------------------------
// C02 — redundância de internet com estado de link observável.
// `state.links[uid]` (ou `device.link`) é opcional. Sem declaração, o motor
// mantém o comportamento histórico: qualquer role `internet` ativo é caminho.
// Com declaração: 'up' = caminho atual, 'standby' = reserva pronta, 'down' =
// falha (o equipamento sai de computeActive). A troca é pura e registrada com
// failedAt/switchedAt/outages, permitindo medir o tempo de interrupção.
// ---------------------------------------------------------------------------
const BACKUP_LINK_TYPES = new Set(['modem-4g', 'modem-bonding']);
const LINK_STATUSES = new Set(['up', 'standby', 'down']);
const linkRef = (state, uid) => {
  if (!isState(state) || !uid) return null;
  const device = state.devices.find((d) => d.uid === uid);
  if (!device) return null;
  const raw = state.links?.[uid] ?? state.linkStates?.[uid] ?? device.link ?? null;
  return raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : null;
};

export function linkState(state, uid, cat) {
  if (!isState(state) || !uid) return null;
  const device = state.devices.find((d) => d.uid === uid);
  if (!device) return null;
  const raw = linkRef(state, uid);
  const isBackup = BACKUP_LINK_TYPES.has(device.type) || raw?.role === 'backup';
  const role = raw?.role === 'primary' || raw?.role === 'backup' ? raw.role : (isBackup ? 'backup' : 'primary');
  const status = LINK_STATUSES.has(raw?.status) ? raw.status
    : raw?.failed === true ? 'down' : raw?.active === false ? 'standby' : 'up';
  return {
    uid, role, status, declared: Boolean(raw), active: status === 'up', failed: status === 'down',
    failedAt: Number.isFinite(raw?.failedAt) ? raw.failedAt : null,
    switchedAt: Number.isFinite(raw?.switchedAt) ? raw.switchedAt : null,
    outages: Array.isArray(raw?.outages) ? raw.outages.map((o) => ({ ...o })) : [],
  };
}

// Sem declaração, nada muda. 'standby' é reserva pronta: não entra no ar até
// virar 'up' pela comutação; 'down' desliga o equipamento.
export const linkUsable = (state, uid, cat) => {
  const link = linkState(state, uid, cat);
  return !link || link.status === 'up';
};

// API pura: nunca muta a bancada recebida.
// switchLink(state, { failedUid, backupUid, at, interruptionMs }) -> falha + comuta.
// switchLink(state, { restoreUid, at }) -> recuperação do link.
// switchLink(state, uid, 'down'|'standby'|'up'|'restore', at) -> forma curta.
export function switchLink(state, input, status, at = 0) {
  if (!isState(state)) return state;
  const o = typeof input === 'string'
    ? (status === 'restore' || status === 'up' ? { restoreUid: input, at } : { failedUid: input, at, status })
    : (input && typeof input === 'object' ? input : {});
  const instant = Number.isFinite(o.at) ? o.at : 0;
  const gap = Math.max(0, Number(o.interruptionMs) || 0);
  const next = {
    ...state,
    devices: state.devices.map((d) => ({ ...d })),
    cables: [...state.cables],
    links: { ...(state.links || {}) },
  };
  const patch = (uid, values) => {
    const device = next.devices.find((d) => d.uid === uid);
    if (!device) return;
    const prev = linkState(next, uid, null);
    next.links[uid] = {
      ...(next.links[uid] || {}),
      role: values.role ?? prev?.role ?? (BACKUP_LINK_TYPES.has(device.type) ? 'backup' : 'primary'),
      status: values.status,
      ...(values.failedAt !== undefined ? { failedAt: values.failedAt } : {}),
      ...(values.switchedAt !== undefined ? { switchedAt: values.switchedAt } : {}),
      ...(values.outages !== undefined ? { outages: values.outages } : {}),
    };
    // Um link declarado no próprio device é espelhado para não contradizer a leitura.
    if (device.link && typeof device.link === 'object') device.link = { ...device.link, ...next.links[uid] };
  };
  if (o.restoreUid) {
    patch(o.restoreUid, { status: 'up', switchedAt: instant });
    for (const d of next.devices) {
      if (d.uid !== o.restoreUid && linkState(next, d.uid, o.cat || null)?.declared) {
        patch(d.uid, { status: 'standby' });
      }
    }
    return next;
  }
  if (o.failedUid) {
    patch(o.failedUid, { status: o.status && LINK_STATUSES.has(o.status) ? o.status : 'down', failedAt: instant });
    const backupUid = o.backupUid || next.devices.find((d) => d.uid !== o.failedUid
      && linkState(next, d.uid, null)?.role === 'backup')?.uid
      || next.devices.find((d) => d.uid !== o.failedUid
        && (defOf(null, d.type).roles || []).includes('internet'))?.uid;
    if (backupUid) {
      const prev = linkState(next, backupUid, null);
      const outage = { failedUid: o.failedUid, backupUid, startedAt: instant, endedAt: instant + gap, ms: gap };
      patch(backupUid, {
        status: 'up', switchedAt: instant,
        outages: [...(prev?.outages || []), outage],
      });
    }
    return next;
  }
  return next;
}

// Relatório puro de saúde do link. `declared:false` => 'redundância não declarada':
// bancadas antigas continuam valendo pelo role, mas o relatório não afirma
// redundância que não foi declarada.
export function internetHealth(cat, state, options = {}) {
  const base = {
    declared: false, status: 'undeclared', warning: 'redundância não declarada',
    primary: null, backup: null, activeUid: null, interruptionMs: 0, outageCount: 0,
    outages: [], healthy: false, resilient: false, internetUids: [],
  };
  if (!isState(state)) return base;
  const net = state.devices.filter((d) => (defOf(cat, d.type).roles || []).includes('internet'));
  const active = computeActive(cat, state);
  const links = net.map((d) => linkState(state, d.uid, cat));
  const declared = links.some((l) => l.declared);
  const primary = links.find((l) => l.role === 'primary') || null;
  const backup = links.find((l) => l.role === 'backup') || null;
  const current = links.find((l) => l.status === 'up' && active.get(l.uid)) || null;
  const outages = links.flatMap((l) => l.outages || []);
  const activeUid = current?.uid || (options.activeUid ?? null);
  return {
    ...base,
    declared,
    status: !declared ? 'undeclared' : !current ? 'down'
      : backup && current.uid === backup.uid ? 'switched' : 'healthy',
    warning: declared ? null : 'redundância não declarada',
    primary, backup, activeUid,
    interruptionMs: outages.reduce((sum, o) => sum + Math.max(0, Number(o.ms) || 0), 0),
    outageCount: outages.length,
    outages,
    healthy: Boolean(current),
    resilient: declared && Boolean(backup) && (backup.status === 'up' || backup.status === 'standby'),
    internetUids: net.map((d) => d.uid),
  };
}

// Ponte com o ensaio (src/data/rehearsal.js não é editável aqui): basta repassar
// este mapa como `contingencies` de injectFailure. simulateRehearsal ainda não
// aceita contingências externas para `internet-oscila`.
export function linkContingencies(cat, state) {
  const h = internetHealth(cat, state);
  return { 'internet-oscila': h.healthy && h.resilient };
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
      // C02: link explicitamente em falha desenergiza o equipamento. Sem
      // declaração, nada muda (modem 4G antigo continua contando por role).
      const link = linkState(state, d.uid, cat);
      if (link?.declared && link.status === 'down') continue;
      const def = defOf(cat, d.type);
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
  const def = defOf(cat, d.type);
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
    rev.get(c.to.uid).push(c);
  }
  // Rotas declaradas filtram o caminho de programa; sem elas, nada muda.
  const filters = programFilters(state);
  const matrixCache = new Map();
  const allowedFrom = (c) => {
    if (!matrixCableAllowed(state, c, cat, active, matrixCache)) return false;
    const f = filters.get(c.from.uid);
    if (f?.outputPort && c.from.port !== f.outputPort) return false;
    // Encoder só gera saída de rede se houver PROGRAMA chegando na entrada:
    // controle/tally/intercom não viram transmissão.
    const device = state.devices.find((d) => d.uid === c.from.uid);
    if (cat[device?.type]?.roles?.includes('encoder')) {
      return signalIn(state, c.from.uid).some((x) => carriesSignal(x.type)
        && activeUid(state, cat, active, x.from.uid));
    }
    return true;
  };
  const allowedInto = (c) => {
    if (!matrixCableAllowed(state, c, cat, active, matrixCache)) return false;
    const f = filters.get(c.to.uid);
    if (!f) return true;
    if (f.inputPort) return c.to.port === f.inputPort;
    if (f.sourceUid) return c.from.uid === f.sourceUid && (!f.sourcePort || c.from.port === f.sourcePort);
    return true;
  };
  const air = new Set(), queue = state.devices.filter(d => defOf(cat, d.type).roles.includes('internet') && active.get(d.uid) && linkUsable(state, d.uid, cat)).map(d => d.uid);
  queue.forEach(u => air.add(u));
  while (queue.length) {
    const u = queue.shift();
    for (const c of rev.get(u) || []) {
      const up = c.from.uid;
      if (!air.has(up) && active.get(up) && allowedFrom(c) && allowedInto(c)) { air.add(up); queue.push(up); }
    }
  }
  return air;
}

const withRole = (cat, state, role) => state.devices.filter(d => defOf(cat, d.type).roles.includes(role));

// Conjunto de equipamentos ativos que recebem sinal (cabos de programa, só por equipamentos ativos)
// vindo de equipamentos com um dos roles de origem. Usado no check 'fed' (ex.: retorno de fone).
// `fedFromMics` mantém o contrato antigo (origem role 'mic'); `fedFromRoles` permite validar
// outras origens de áudio, como um instrumento P10 que entra na DI.
export function fedFromRoles(cat, state, roles, active = computeActive(cat, state)) {
  const fwd = new Map();
  const matrixCache = new Map();
  for (const c of state.cables) {
    if (!carriesSignal(c.type) || !matrixCableAllowed(state, c, cat, active, matrixCache)) continue;
    if (!fwd.has(c.from.uid)) fwd.set(c.from.uid, []);
    fwd.get(c.from.uid).push(c.to.uid);
  }
  const list = Array.isArray(roles) ? roles : [roles];
  const sources = state.devices.filter(d => list.some(r => defOf(cat, d.type).roles.includes(r)) && active.get(d.uid)).map(d => d.uid);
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
  const matrixCache = new Map();
  for (const c of state.cables) {
    if (!carriesSignal(c.type) || !matrixCableAllowed(state, c, cat, active, matrixCache)) continue;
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
export function sourcesOf(cat, state, uid, active = computeActive(cat, state), options = {}) {
  const rawOnly = options.onlySource ?? options.only;
  const only = refOf(rawOnly) ?? (typeof rawOnly === 'string' ? { uid: rawOnly, port: null } : null);
  const found = new Set(), seen = new Set([uid]), queue = [uid];
  const matrixCache = new Map();
  while (queue.length) {
    const u = queue.shift();
    for (const c of state.cables) {
      if (c.to.uid !== u || !carriesSignal(c.type) || seen.has(c.from.uid)) continue;
      // C01: um crosspoint declarado restringe o que a matriz repassa.
      if (!matrixCableAllowed(state, c, cat, active, matrixCache)) continue;
      if (only && u === uid && (c.from.uid !== only.uid || (only.port && c.from.port !== only.port))) continue;
      const up = c.from.uid; seen.add(up);
      if (!active.get(up)) continue;
      const upDef = def(cat, state, up);
      if (upDef?.roles.length && !isTransparent(upDef)) found.add(up); else queue.push(up);
    }
  }
  return found;
}

export function showing(cat, state, role, source, active = computeActive(cat, state)) {
  return new Set(withRole(cat, state, role).filter(d => {
    if (!active.get(d.uid)) return false;
    const selected = selectedInput(state, d.uid, cat);
    const options = selected ? { onlySource: selected } : {};
    return [...sourcesOf(cat, state, d.uid, active, options)]
      .some(u => def(cat, state, u)?.roles.includes(source));
  }).map(d => d.uid));
}

// Equipamentos com role `role` cujo sinal chega na internet e deixa de chegar se tirarmos do grafo os
// equipamentos com role `via` (ex.: corte → encoder → internet conta; corte → internet direto não conta).
export function reachedThrough(cat, state, role, via, active = computeActive(cat, state), air = onAir(cat, state, active)) {
  const without = new Map(active);
  for (const d of withRole(cat, state, via)) without.set(d.uid, false);
  const airWithout = onAir(cat, state, without);
  return new Set(withRole(cat, state, role).filter(d => air.has(d.uid) && !airWithout.has(d.uid)).map(d => d.uid));
}

// ---------------------------------------------------------------------------
// C03 — comprimento de cabo a partir de posições, com limites DO CENÁRIO.
// `options.venue` traz placements em metros (planta); sem planta, usamos x/y do
// device multiplicados por `scale` (padrão 1 — quem chama deve converter os
// pixels do editor). `options.limits`/`phase.cableLimits` sobrepõem o perfil
// didático universal. Nenhum limite é inventado quando a fase não declara.
// ---------------------------------------------------------------------------
export function cableLengthCheck(cat, state, options = {}) {
  if (!isState(state)) return [];
  const venue = options.venue;
  const byUid = new Map((venue?.placements || []).map((p) => [p.uid, p]));
  const limits = options.limits || {};
  const scale = Number.isFinite(options.scale) ? options.scale : 1;
  const bonus = Number.isFinite(options.bonus) ? options.bonus
    : (Number.isFinite(venue?.visit?.cableLengthBonus) ? venue.visit.cableLengthBonus : 0);
  const limitFor = (type) => {
    if (Number.isFinite(limits[type])) return limits[type];
    const m = venue?.measurements || {};
    if (type === 'hdmi' && Number.isFinite(m.hdmiMax)) return m.hdmiMax;
    if (type === 'hdmi' && Number.isFinite(venue?.visit?.minSdiDistance)) return venue.visit.minSdiDistance;
    return cableLimit(type);
  };
  const pointOf = (uid) => {
    const p = byUid.get(uid);
    if (p && Number.isFinite(Number(p.x)) && Number.isFinite(Number(p.y))) {
      return { x: Number(p.x), y: Number(p.y), fromVenue: true };
    }
    const d = state.devices.find((x) => x.uid === uid);
    if (d && Number.isFinite(Number(d.x)) && Number.isFinite(Number(d.y))) {
      return { x: Number(d.x) * scale, y: Number(d.y) * scale, fromVenue: false };
    }
    return null;
  };
  const problems = [];
  for (const c of state.cables) {
    const a = pointOf(c.from?.uid), b = pointOf(c.to?.uid);
    let length = null;
    if (a && b) length = Math.round((Math.hypot(b.x - a.x, b.y - a.y) + (a.fromVenue && b.fromVenue ? bonus : 0)) * 100) / 100;
    else if (isNumber(c.length)) length = c.length;
    else if (isNumber(c.lengthM)) length = c.lengthM;
    const limit = limitFor(c.type);
    if (length == null || limit == null || length <= limit) continue;
    problems.push({
      kind: 'length', id: c.id ?? null, type: c.type, from: c.from?.uid ?? null, to: c.to?.uid ?? null,
      length, limit, msg: `Cabo ${PORTS[c.type]?.label ?? c.type} com ${length} m passa do limite do cenário (${limit} m).`,
    });
  }
  return problems;
}

// ---------------------------------------------------------------------------
// C04–C07 — perfis SIMPLIFICADOS e verificáveis. Não há fabricante, modelo nem
// especificação inventada: o que não foi declarado fica `null`/`false`. Estes
// perfis organizam o catálogo existente; não substituem o contrato de portas.
// ---------------------------------------------------------------------------
export const VIDEO_FAMILY = Object.freeze({
  hdmi: 'baseband', sdi: 'baseband', fiber: 'baseband',
  ndi: 'ip', usb: 'capture', usbc: 'capture', thunderbolt: 'capture',
});
export const conversionNeeded = (a, b) => Boolean(a && b && VIDEO_FAMILY[a] !== VIDEO_FAMILY[b]);

export function videoProfile(def) {
  const d = def && typeof def === 'object' ? def : {};
  const families = [...new Set((d.ports || []).map((p) => VIDEO_FAMILY[p.type]).filter(Boolean))];
  return {
    families,
    resolution: d.resolution ?? d.video?.resolution ?? null,
    frameRate: d.frameRate ?? d.video?.frameRate ?? null,
    conversionNeeded: families.length > 1,
    note: 'Perfil didático: resolução/frame rate só quando declarados; conversão por família de transporte.',
  };
}

export function audioProfile(def) {
  const d = def && typeof def === 'object' ? def : {};
  const ports = d.ports || [];
  const roles = d.roles || [];
  const level = d.level ?? d.audio?.level ?? (roles.some((r) => String(r).startsWith('mic')) ? 'mic' : null);
  return {
    level,
    phantom: Boolean(d.phantom ?? d.audio?.phantom ?? ports.some((p) => p.dir === 'out' && p.type === 'phantom')),
    gainDb: d.gainDb ?? d.audio?.gainDb ?? null,
    clipping: d.clipping ?? d.audio?.clipping ?? null,
    fader: Boolean(d.fader ?? d.audio?.fader ?? ports.some((p) => /fader/i.test(p.id || ''))),
    aux: d.aux ?? d.audio?.aux ?? (ports.filter((p) => p.dir === 'out' && /aux/i.test(`${p.id || ''} ${p.label || ''}`)).length || 0),
    note: 'Perfil didático: mic/line, phantom, ganho, clipping, fader e aux derivados de declaração/portas reais.',
  };
}

export function powerProfile(def) {
  const d = def && typeof def === 'object' ? def : {};
  const ports = d.ports || [];
  const label = `${d.id ?? d.type ?? ''} ${d.name ?? ''}`;
  const source = ports.some((p) => p.dir === 'out' && p.type === 'ac') || Number.isFinite(d.capacityVa);
  return {
    consumptionVa: Number.isFinite(d.consumption) ? d.consumption : Number.isFinite(d.power) ? d.power : null,
    capacityVa: Number.isFinite(d.capacityVa) ? d.capacityVa : null,
    battery: Boolean(d.battery || /nobreak|gerador|pilha/i.test(label)),
    poe: ports.some((p) => p.type === 'poe'),
    nobreak: /nobreak/i.test(label),
    source,
    note: 'Estimativas didáticas em VA; sem valor declarado não há consumo inventado.',
  };
}

// Separação rígida: programa ≠ controle/tally/sincronismo ≠ alimentação.
export function transportClass(type) {
  if (type === 'genlock' || type === 'timecode') return 'sync';
  if (CONTROL.has(type)) return type === 'tally' ? 'tally' : 'control';
  if (type === 'poe' || type === 'phantom' || UTILITY.has(type)) return 'power';
  if (type === 'dante') return 'audio-network';
  if (type === 'ndi') return 'video-network';
  if (type === 'fiber') return 'fiber';
  if (type === 'rj45') return 'data';
  return carriesProgram(type) ? 'program' : null;
}

export function separationWarnings(state, cat) {
  const warnings = [];
  if (!isState(state)) return warnings;
  const refs = [];
  for (const [uid, route] of Object.entries(state.routes || {})) {
    for (const bus of ['program', 'preview', 'matrix']) {
      const list = Array.isArray(route?.[bus]) ? route[bus] : [route?.[bus]];
      for (const ref of list) { const r = refOf(ref); if (r) refs.push({ uid, bus, ref: r }); }
    }
  }
  for (const [uid, sel] of Object.entries(state.selected || {})) {
    const r = refOf(sel); if (r) refs.push({ uid, bus: 'monitor', ref: r });
  }
  for (const { uid, bus, ref } of refs) {
    const c = state.cables.find((x) =>
      (x.from.uid === ref.uid && x.from.port === ref.port) || (x.to.uid === ref.uid && x.to.port === ref.port));
    if (!c) continue;
    const cls = transportClass(c.type);
    if (cls !== 'program' && cls !== 'video-network' && cls !== 'audio-network' && cls !== 'fiber' && cls !== 'data') {
      warnings.push({ kind: 'separation', uid, bus, type: c.type, class: cls,
        msg: `${PORTS[c.type]?.label ?? c.type} é ${cls}, não transporta programa (${bus} de ${uid}).` });
    }
  }
  return warnings;
}

// Avalia os requisitos de um briefing. Devolve { reqs:[{...req, ok, detail}], allOk, active, air }.
// `options.owned` (Set/array de uids ou ids de equipamentos próprios) é repassado ao bill no
// check de verba; sem ele, o custo é 100% locado como sempre.
export function evaluate(cat, state, briefing, options = {}) {
  const active = computeActive(cat, state), air = onAir(cat, state, active);
  let fed = null, link = null;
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
    else if (k.type === 'cableLength' || k.type === 'length') {
      const bad = cableLengthCheck(cat, state, { ...options, limits: k.limits ?? options.limits })
        .filter((p) => (k.cable == null || p.type === k.cable) && (k.maxM == null || p.length > k.maxM));
      ok = bad.length === 0; detail = ok ? '0 acima do limite' : `${bad.length} acima do limite`;
    }
    else if (k.type === 'redundancy') {
      const h = link ?? (link = internetHealth(cat, state, options));
      ok = h.declared && h.healthy && h.resilient; detail = h.status;
    }
    else if (k.type === 'allActive') { const off = state.devices.filter(d => !active.get(d.uid)); ok = state.devices.length > 2 && off.length === 0; detail = off.length ? `${off.length} desligado(s)` : ''; }
    else if (k.type === 'monitor') {
      // role opcional (padrão 'monitor'): ex. 'screen' para o telão fixo do local (sem energia = já ativo).
      ok = withRole(cat, state, k.role ?? 'monitor').some(m => active.get(m.uid) && state.cables.some(c => c.to.uid === m.uid && carriesSignal(c.type) && air.has(c.from.uid) && def(cat, state, c.from.uid).roles.includes('mixer')));
    }
    else if (k.type === 'budget') {
      const cost = bill(cat, state, options).total;
      if (briefing.budget == null) { ok = true; detail = `${cost}`; }
      else { ok = state.devices.some(d => !defOf(cat, d.type).fixed) && cost <= briefing.budget; detail = `${cost}/${briefing.budget}`; }
    }
    return { ...r, ok, detail };
  });
  // Campos novos são informativos: nenhuma fase antiga declara estes checks,
  // logo `allOk`/reqs continuam byte a byte iguais aos da versão anterior.
  const length = options.venue || options.limits || options.useDeviceXY
    ? cableLengthCheck(cat, state, options) : [];
  return {
    reqs, allOk: reqs.every(r => r.ok), active, air,
    link: link ?? internetHealth(cat, state, options), length,
  };
}

// Cabos que carregam sinal até o ar (para a animação do teste).
export const liveCables = (state, air) => state.cables.filter(c => carriesSignal(c.type) && air.has(c.from.uid) && air.has(c.to.uid));

// ---------------------------------------------------------------------------
// Rede/protocolos. Funções puras e didáticas: NDI e Dante coexistem (são
// protocolos diferentes na mesma rede); PoE é alimentação e NUNCA barramento
// de programa. Não há "conflito NDI + Dante" por padrão.
// ---------------------------------------------------------------------------
export const PROTOCOLS = Object.freeze({
  ndi: 'NDI', dante: 'Dante', poe: 'PoE', rj45: 'RJ45', sdi: 'SDI', hdmi: 'HDMI',
  fiber: 'Fiber', xlr: 'XLR', usb: 'USB', p10: 'P10', speakon: 'Speakon', fone: 'Fone',
  ctrl: 'Controle', tally: 'Tally', intercom: 'Intercom', genlock: 'Genlock',
  timecode: 'Timecode', dmx: 'DMX', thunderbolt: 'Thunderbolt', usbc: 'USB-C',
  ac: 'Energia', pilha: 'Pilha', lente: 'Lente', phantom: 'Phantom',
});
export const protocolOf = (type) => PROTOCOLS[type] ?? null;

export function networkWarnings(state) {
  const warnings = [];
  if (!isState(state)) return warnings;
  const live = (uid) => activeUid(state, null, state.active, uid);

  // PoE como programa: só se alguém declarou explicitamente uma rota/seleção
  // apontando para uma ponta de cabo PoE. O cabo PoE sozinho é alimentação.
  const refs = [];
  for (const [uid, route] of Object.entries(state.routes || {})) {
    if (!route || typeof route !== 'object') continue;
    for (const bus of ['program', 'preview']) {
      const ref = refOf(route[bus]);
      if (ref) refs.push({ uid, bus, ref });
    }
  }
  for (const [uid, sel] of Object.entries(state.selected || {})) {
    const ref = refOf(sel);
    if (ref) refs.push({ uid, bus: 'monitor', ref });
  }
  for (const { uid, bus, ref } of refs) {
    const isPoe = state.cables.some((c) => c.type === 'poe' &&
      ((c.from.uid === ref.uid && c.from.port === ref.port) || (c.to.uid === ref.uid && c.to.port === ref.port)));
    if (isPoe) warnings.push({ kind: 'poe-not-program', uid, bus, msg: `PoE alimenta o equipamento; não transporta programa (${bus} de ${uid}).` });
  }

  // Congestionamento: vários fluxos de rede ativos num switch sem capacidade
  // declarada. A presença simultânea de NDI e Dante NÃO é aviso de conflito.
  for (const d of state.devices) {
    const isSwitch = /^(switch|roteador)/.test(d.type) || (d.roles || []).includes('switch');
    if (!isSwitch) continue;
    const declaredCapacity = [d.capacityVa, d.capacity, d.capacityGbps, d.switchCapacity, d.bandwidth]
      .some((v) => Number.isFinite(v));
    if (declaredCapacity) continue;
    const streams = state.cables.filter((c) => NETWORK_TYPES.has(c.type) && carriesSignal(c.type)
      && (c.from.uid === d.uid || c.to.uid === d.uid) && live(c.from.uid) && live(c.to.uid));
    if (streams.length >= 2) {
      const protocols = [...new Set(streams.map((c) => protocolOf(c.type)))];
      warnings.push({
        kind: 'congestion', uid: d.uid, streams: streams.length, protocols,
        msg: `Switch ${d.uid} sem capacidade declarada com ${streams.length} fluxos ativos (${protocols.join(' + ')}). Confira a banda da rede.`,
      });
    }
  }
  return warnings;
}

// ---------------------------------------------------------------------------
// Energia. Valores de `power`/`consumption`/`capacityVa` são estimativas
// didáticas em VA declaradas no catálogo. Se o equipamento não declara consumo,
// ele entra em `unknown` com 0 — o motor NÃO inventa consumo nem dispara
// sobrecarga sem capacidade declarada na fonte (tomada/nobreak/gerador).
// ---------------------------------------------------------------------------
function acSourceFor(state, sourceSet, uid) {
  const rev = new Map();
  for (const c of state.cables) {
    if (c.type !== 'ac') continue;
    if (!rev.has(c.to.uid)) rev.set(c.to.uid, []);
    rev.get(c.to.uid).push(c.from.uid);
  }
  const seen = new Set([uid]), queue = [uid];
  while (queue.length) {
    const u = queue.shift();
    if (sourceSet.has(u)) return u;
    for (const up of rev.get(u) || []) if (!seen.has(up)) { seen.add(up); queue.push(up); }
  }
  return null;
}

export function powerBudget(state, catalog) {
  const s = isState(state) ? state : isState(catalog) ? catalog : null;
  const cat = isCatalog(catalog) ? catalog : isCatalog(state) ? state : null;
  if (!s) return { consumption: 0, capacity: null, overloaded: false, headroom: null, unknown: [], sources: [], consumers: [], bySource: [] };

  const consumers = [], sources = [], unknown = [];
  let consumption = 0, capacity = 0, hasCapacity = false;
  for (const d of s.devices) {
    const e = cat?.[d.type] || d; // permite defs inline nos próprios devices
    const ports = e.ports || [];
    const acOut = ports.some((p) => p.dir === 'out' && p.type === 'ac');
    const acIn = ports.some((p) => p.dir === 'in' && p.type === 'ac');
    let cap = isNumber(e.capacityVa) ? e.capacityVa
      : isNumber(e.capacityVA) ? e.capacityVA : null;
    const capIsPower = cap == null && acOut && !acIn;
    if (capIsPower) cap = isNumber(e.power) ? e.power : null;
    if (cap != null) {
      capacity += cap; hasCapacity = true;
      sources.push({ uid: d.uid, capacityVa: cap });
    }
    const use = isNumber(e.consumption) ? e.consumption : capIsPower ? null : isNumber(e.power) ? e.power : null;
    if (use != null) {
      consumption += use;
      consumers.push({ uid: d.uid, power: use });
    } else if (cap == null) unknown.push(d.uid);
  }
  const sourceSet = new Set(sources.map((x) => x.uid));
  const bySource = sources.map((src) => ({ ...src, load: 0, consumers: [], overloaded: false }));
  const byUid = new Map(bySource.map((b) => [b.uid, b]));
  for (const con of consumers) {
    const bucket = byUid.get(acSourceFor(s, sourceSet, con.uid));
    if (bucket) { bucket.load += con.power; bucket.consumers.push(con.uid); }
  }
  for (const b of bySource) b.overloaded = b.load > b.capacityVa;
  return {
    consumption,
    capacity: hasCapacity ? capacity : null,
    overloaded: hasCapacity && consumption > capacity,
    headroom: hasCapacity ? capacity - consumption : null,
    unknown, sources, consumers, bySource,
  };
}

// Distâncias didáticas (metros). Fora da lista, não há limite chancelado:
// lengthProblems não inventa valor. canConnect continua igual — comprimento é
// informação de planejamento, não regra de encaixe de conector.
export const CABLE_LIMITS = Object.freeze({ hdmi: 10, sdi: 100, fiber: 2000, rj45: 100, xlr: 100, p10: 30 });
export const cableLimit = (type) => (Object.prototype.hasOwnProperty.call(CABLE_LIMITS, type) ? CABLE_LIMITS[type] : null);

export function lengthProblems(cables) {
  if (!Array.isArray(cables)) return [];
  const problems = [];
  for (const c of cables) {
    const length = isNumber(c?.length) ? c.length : isNumber(c?.meters) ? c.meters : null;
    if (length == null) continue;
    const limit = cableLimit(c?.type);
    if (limit == null || length <= limit) continue;
    problems.push({
      kind: 'length', id: c.id ?? null, type: c.type, length, limit,
      msg: `Cabo ${PORTS[c.type]?.label ?? c.type} com ${length} m passa do recomendado (${limit} m).`,
    });
  }
  return problems;
}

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
    const price = defOf(cat, d.type).price;
    if (owned && (owned.has(d.uid) || owned.has(d.type))) {
      const cost = Math.round(price * 10) / 100; // 10% do preço, sem erro de ponto flutuante.
      wear += cost;
      ownedSavings += price - cost;
      ownedItems.push(d.uid);
    } else gear += price;
  }
  const cableCost = Object.entries(cables).reduce((s, [t, n]) => s + PORTS[t].cost * n, 0);
  const items = state.devices.filter(d => !defOf(cat, d.type).fixed).length;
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
// S-08: saves/resultados importados podem conter Infinity/NaN. Nenhum valor
// não finito pode entrar na carreira: ele viraria `null` ao serializar e
// quebraria a progressão. O comportamento para números válidos é idêntico.
const finiteNumber = (value, fallback = 0) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
};

export function applyResult(career, phaseId, result) {
  const base = career && typeof career === 'object' ? career : {};
  const prev = base.phases?.[phaseId] || { bestStars: 0, bestProfit: 0, plays: 0 };
  const stars = finiteNumber(result?.stars);
  const profit = finiteNumber(result?.profit);
  const prevStars = finiteNumber(prev.bestStars);
  const prevProfit = finiteNumber(prev.bestProfit);
  const xp = Math.max(0, stars - prevStars) * 100;
  const money = result?.onAir ? Math.max(0, profit - prevProfit) : 0;
  const had = cardsOf(base);
  const cards = stars >= 3 && prevStars < 3 && had < MAX_CARDS ? 1 : 0;
  const phase = {
    bestStars: Math.max(prevStars, stars),
    bestProfit: result?.onAir ? Math.max(prevProfit, profit) : prevProfit,
    plays: finiteNumber(prev.plays) + 1,
  };
  return {
    career: { version: 1, ...base,
      xp: finiteNumber(base.xp) + xp, money: finiteNumber(base.money) + money,
      cards: had + cards, phases: { ...(base.phases || {}), [phaseId]: phase } },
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
    const def = defOf(cat, d.type);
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
  const netDevs = withRole(cat, state, 'internet').map(d => defOf(cat, d.type));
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
