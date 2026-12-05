// MOD-06 — monitoração visual de sinal com estado real da bancada.
// Módulo autocontido e puro na importação: nenhum DOM é tocado até mountSignalMonitor().
// O desenho é feito com DOM + um SVG leve (sem canvas, sem iframe, sem innerHTML).
// Toda informação vem do motor (src/engine/graph.js) e do estado recebido: o painel
// nunca altera a bancada, o catálogo, as estrelas ou a carreira.
//
// Uso na página (o CSS é carregado pelo documento, não importado por este módulo):
//   const handle = mountSignalMonitor({ doc: document, win: window, host,
//     catalog: CATALOG, getState: () => state, getPhase: () => phase });
//   handle.update(); // relê getState/getPhase e redesenha
//   handle.destroy();
//
// Execução de testes: node --test tests/signal-monitor.test.mjs

import { PORTS, carriesSignal } from '../data/ports.js';
import {
  computeActive, onAir, liveCables, findProblem, programOutput, previewOutput,
  powerBudget, missing
} from '../engine/graph.js';

export const SIGNAL_MONITOR_CONTRACT = 'onair.signal.monitor/1';
export const SIGNAL_STATUS = Object.freeze({
  EMPTY: 'empty', NO_POWER: 'no-power', NO_SIGNAL: 'no-signal', LIVE: 'live'
});

// Roles que realmente produzem programa. Equipamentos de infraestrutura
// (energia, suporte, internet, corte puro) não aparecem como "fonte".
export const SOURCE_ROLES = Object.freeze([
  'camera', 'camera-mirrorless', 'camera-cinema', 'camera-broadcast', 'camera-ptz', 'camera-pov',
  'mic', 'mic-wireless', 'mic-wired', 'mic-ambient', 'mic-lapel', 'mic-headset',
  'mic-shotgun', 'mic-podium', 'mic-bodypack',
  'slides', 'playback', 'projection', 'graphics', 'replay', 'recorder', 'prompter'
]);
const ROLE_LABELS = Object.freeze({
  camera: 'CÂMERA', 'camera-mirrorless': 'CÂMERA', 'camera-cinema': 'CÂMERA',
  'camera-broadcast': 'CÂMERA', 'camera-ptz': 'CÂMERA', 'camera-pov': 'CÂMERA',
  mic: 'MIC', 'mic-wireless': 'MIC SEM FIO', 'mic-wired': 'MIC COM FIO',
  'mic-ambient': 'MIC AMBIENTE', 'mic-lapel': 'MIC LAPELA', 'mic-headset': 'MIC HEADSET',
  'mic-shotgun': 'MIC SHOTGUN', 'mic-podium': 'MIC PÚLPITO', 'mic-bodypack': 'MIC BODY',
  slides: 'SLIDES', playback: 'PLAYBACK', projection: 'PROJEÇÃO',
  graphics: 'GC', replay: 'REPLAY', recorder: 'GRAVAÇÃO', prompter: 'TELEPROMTER'
});
const PROBLEM_LABELS = Object.freeze({
  inactive: 'SEM ENERGIA', signal: 'PONTO DE SINAL', missing: 'FALTA EQUIPAMENTO', budget: 'VERBA'
});
const BADGES = Object.freeze({
  [SIGNAL_STATUS.EMPTY]: 'BANCADA VAZIA',
  [SIGNAL_STATUS.NO_POWER]: 'SEM ENERGIA',
  [SIGNAL_STATUS.NO_SIGNAL]: 'SEM SINAL',
  [SIGNAL_STATUS.LIVE]: 'NO AR'
});
const SVG_NS = 'http://www.w3.org/2000/svg';
const MAX_SVG_NODES = 8;

const textOf = (value, fallback = '') => {
  const text = String(value ?? '').trim();
  return text || fallback;
};
const asCatalog = (value) => (value && typeof value === 'object' && !Array.isArray(value) ? value : {});
const asState = (value) => (value && typeof value === 'object'
  && Array.isArray(value.devices) && Array.isArray(value.cables)
  ? value : { devices: [], cables: [] });
const asPhase = (value) => ({
  ...(value && typeof value === 'object' && !Array.isArray(value) ? value : {}),
  requirements: Array.isArray(value?.requirements) ? value.requirements : []
});
const safe = (fn, fallback) => { try { return fn(); } catch { return fallback; } };
const rolesOf = (def) => (Array.isArray(def?.roles) ? def.roles : []);
const portsOf = (def) => (Array.isArray(def?.ports) ? def.ports : []);
const defOf = (cat, device) => (device && cat[device.type]) || {};
const nameOf = (cat, uid, type) => textOf(cat[type]?.name, textOf(type, uid));
const hasRole = (def, role) => rolesOf(def).includes(role);
const refOf = (value) => (value && typeof value === 'object' && !Array.isArray(value)
  && typeof value.uid === 'string' && typeof value.port === 'string' ? value : null);
const nodeId = (c) => textOf(c?.id, `${c?.from?.uid ?? '?'}→${c?.to?.uid ?? '?'}`);

// Octetos do viewmodel: puramente derivados. Nenhuma função aqui escreve nos
// objetos recebidos — o mesmo estado devolve sempre o mesmo desenho.
export function buildSignalViewModel(catalog, state, phase, options = {}) {
  const cat = asCatalog(catalog);
  const s = asState(state);
  const p = asPhase(phase);
  const active = safe(() => computeActive(cat, s), new Map(s.devices.map((d) => [d.uid, false])));
  const air = safe(() => onAir(cat, s, active), new Set());
  const liveIds = safe(() => new Set(liveCables(s, air).map((c) => c.id)), new Set());
  const budget = safe(() => powerBudget(s, cat), {
    consumption: 0, capacity: null, overloaded: false, unknown: []
  });

  const internetUids = new Set(s.devices.filter((d) => hasRole(defOf(cat, d), 'internet')).map((d) => d.uid));
  const outgoing = new Set(s.cables.filter((c) => c?.from && carriesSignal(c.type)).map((c) => c.from.uid));
  const sourceDevices = s.devices.filter((d) => SOURCE_ROLES.some((r) => hasRole(defOf(cat, d), r)));
  const fallbackSources = sourceDevices.length ? sourceDevices
    : s.devices.filter((d) => !internetUids.has(d.uid) && outgoing.has(d.uid));
  const sources = fallbackSources.map((d) => {
    const def = defOf(cat, d);
    const role = SOURCE_ROLES.find((r) => hasRole(def, r)) || rolesOf(def)[0] || 'FONTE';
    return {
      uid: d.uid,
      name: nameOf(cat, d.uid, d.type),
      role: ROLE_LABELS[role] || String(role).toUpperCase(),
      active: Boolean(active.get(d.uid)),
      live: air.has(d.uid),
      hasSignal: outgoing.has(d.uid)
    };
  });

  const cables = s.cables.map((c) => {
    const signal = Boolean(c && carriesSignal(c.type));
    return {
      id: nodeId(c),
      type: textOf(c?.type, '?'),
      label: PORTS[c?.type]?.label || textOf(c?.type, '?'),
      from: { uid: c?.from?.uid ?? '?', port: c?.from?.port ?? '?' },
      to: { uid: c?.to?.uid ?? '?', port: c?.to?.port ?? '?' },
      signal,
      energized: signal && Boolean(active.get(c?.from?.uid) && active.get(c?.to?.uid)),
      live: signal && liveIds.has(nodeId(c))
    };
  });

  const mixers = s.devices.filter((d) => hasRole(defOf(cat, d), 'mixer'));
  const mixerUid = mixers[0]?.uid ?? null;
  const buses = ['program', 'preview'].map((bus) => {
    const route = mixerUid ? s.routes?.[mixerUid]?.[bus] : null;
    const declared = Boolean(refOf(route));
    const read = bus === 'program' ? programOutput : previewOutput;
    const ref = safe(() => read(s, mixerUid, cat), null);
    return {
      bus,
      name: bus === 'program' ? 'PGM' : 'PVW',
      declared,
      ref: ref ? { uid: ref.uid, port: ref.port } : null,
      label: ref ? nameOf(cat, ref.uid, s.devices.find((d) => d.uid === ref.uid)?.type) : null,
      active: Boolean(ref && active.get(ref.uid)),
      live: Boolean(ref && air.has(ref.uid))
    };
  });

  const unmet = [];
  for (const d of s.devices) {
    if (active.get(d.uid)) continue;
    for (const reason of safe(() => missing(cat, s, d.uid, active), [])) unmet.push(textOf(reason));
  }
  const powerMissing = unmet.filter((msg) => /energia|pilha|poe|phantom|lente/i.test(msg));
  const activeCount = s.devices.filter((d) => active.get(d.uid)).length;
  const liveSources = sources.filter((source) => source.active && source.live);
  const liveSignalCables = cables.filter((c) => c.live);

  let status = SIGNAL_STATUS.LIVE;
  if (!s.devices.length) status = SIGNAL_STATUS.EMPTY;
  // Alguns itens não precisam de energia (tripé, microfone com fio, operador) e
  // ficam ativos mesmo com a tomada desligada. O estado SEM ENERGIA vale quando
  // nenhuma fonte chega ao ar e há equipamentos parados por falta de alimentação.
  else if (!liveSources.length && powerMissing.length) status = SIGNAL_STATUS.NO_POWER;
  else if (!liveSources.length) status = SIGNAL_STATUS.NO_SIGNAL;

  const powerLabel = !s.devices.length ? 'AGUARDANDO BANCADA'
    : budget.overloaded ? 'SOBRECARGA'
      : powerMissing.length ? 'SEM ENERGIA'
        : `ENERGIA OK · ${activeCount}/${s.devices.length}`;
  const power = {
    active: activeCount,
    total: s.devices.length,
    missing: powerMissing.length,
    reasons: [...new Set(powerMissing)].slice(0, 3),
    overloaded: Boolean(budget.overloaded),
    capacity: budget.capacity ?? null,
    consumption: budget.consumption,
    label: powerLabel
  };

  const summary = status === SIGNAL_STATUS.EMPTY
    ? 'Monte a bancada para acompanhar o sinal.'
    : status === SIGNAL_STATUS.NO_POWER
      ? `${power.missing} equipamento(s) sem energia. Feche as tomadas antes de conferir o sinal.`
      : status === SIGNAL_STATUS.NO_SIGNAL
        ? 'Equipamentos ligados, mas o sinal ainda não chega na internet.'
        : `${liveSources.length} fonte(s) no ar · ${liveSignalCables.length} cabo(s) com sinal até a internet.`;

  const found = safe(() => findProblem(cat, s, p), null);
  const problem = found && typeof found === 'object' ? {
    kind: textOf(found.kind, 'signal'),
    label: PROBLEM_LABELS[found.kind] || 'PONTO DE SINAL',
    msg: textOf(found.msg),
    uid: found.uid ?? null
  } : null;

  const legend = Object.freeze([
    { key: 'live', label: 'No ar (verde)' },
    { key: 'energized', label: 'Sinal no cabo (âmbar)' },
    { key: 'off', label: 'Desligado (vermelho)' },
    { key: 'idle', label: 'Sem sinal (cinza)' }
  ]).map((item) => ({ ...item }));

  return {
    contract: SIGNAL_MONITOR_CONTRACT,
    status,
    badge: BADGES[status],
    title: 'Monitor de sinal',
    summary,
    compact: Boolean(options.compact),
    counts: {
      devices: s.devices.length,
      sources: sources.length,
      sourcesOn: sources.filter((x) => x.active).length,
      sourcesLive: liveSources.length,
      cables: cables.length,
      cablesLive: liveSignalCables.length
    },
    sources,
    cables,
    buses,
    power,
    problem,
    legend
  };
}

function appendEl(doc, parent, tag, className, value) {
  const node = doc.createElement(tag);
  if (className) node.className = className;
  if (value !== undefined && value !== null) node.textContent = String(value);
  if (parent && typeof parent.appendChild === 'function') parent.appendChild(node);
  return node;
}

function appendSvg(doc, parent, tag, attrs, value) {
  const node = doc.createElementNS ? doc.createElementNS(SVG_NS, tag) : doc.createElement(tag);
  for (const [key, val] of Object.entries(attrs || {})) node.setAttribute(key, String(val));
  if (value !== undefined && value !== null) node.textContent = String(value);
  if (parent && typeof parent.appendChild === 'function') parent.appendChild(node);
  return node;
}

function clearHost(host) {
  if (typeof host.replaceChildren === 'function') { host.replaceChildren(); return; }
  if (Array.isArray(host.children)) { host.children.length = 0; return; }
  while (host.firstChild) host.removeChild(host.firstChild);
}

const clip = (value, max) => {
  const text = String(value ?? '');
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
};

// Mapa de sinal: fontes à esquerda, destino de rede à direita. A cor do traço
// é o estado real calculado pelo motor — nunca um adorno decorativo.
function appendGraph(doc, parent, view) {
  const wrap = appendEl(doc, parent, 'div', 'sm-monitor__graph');
  const nodes = view.sources.slice(0, MAX_SVG_NODES);
  const height = Math.max(116, nodes.length * 42 + 34);
  const svg = appendSvg(doc, wrap, 'svg', {
    class: 'sm-monitor__svg',
    viewBox: `0 0 720 ${height}`,
    preserveAspectRatio: 'xMidYMid meet',
    role: 'img',
    'aria-label': `Mapa de sinal: ${view.badge}. ${view.counts.sourcesLive} de ${view.counts.sources} fontes no ar.`
  });
  if (!nodes.length) {
    appendSvg(doc, svg, 'text', { x: 20, y: 34, class: 'sm-monitor__svg-empty' },
      'Sem fontes na bancada — adicione câmeras ou microfones.');
    return wrap;
  }
  const targetY = height / 2;
  nodes.forEach((source, index) => {
    const y = 24 + index * 42;
    const state = source.live ? 'live' : source.active ? 'energized' : 'off';
    const d = `M164 ${y} C340 ${y}, 440 ${targetY}, 620 ${targetY}`;
    appendSvg(doc, svg, 'path', { class: `sm-monitor__link--${state}`, d, 'aria-hidden': 'true' });
    appendSvg(doc, svg, 'circle', { class: `sm-monitor__node--${state}`, cx: 32, cy: y, r: 10, 'aria-hidden': 'true' });
    appendSvg(doc, svg, 'text', { class: 'sm-monitor__svg-label', x: 50, y: y + 4 }, clip(source.name, 22));
  });
  appendSvg(doc, svg, 'rect', {
    class: 'sm-monitor__terminal', x: 620, y: targetY - 20, width: 84, height: 40, rx: 8, 'aria-hidden': 'true'
  });
  appendSvg(doc, svg, 'text', { class: 'sm-monitor__svg-terminal', x: 662, y: targetY + 4, 'text-anchor': 'middle' }, 'INTERNET');
  if (view.sources.length > nodes.length) {
    appendSvg(doc, svg, 'text', { class: 'sm-monitor__svg-empty', x: 20, y: height - 8 },
      `+ ${view.sources.length - nodes.length} fonte(s) fora do mapa`);
  }
  return wrap;
}

// Renderização sem innerHTML: aceita document real no navegador e um documento
// falso nos testes. O conteúdo é substituído por completo a cada chamada.
export function renderSignalMonitor(host, view, { document: doc = globalThis.document } = {}) {
  if (!host || !doc || typeof doc.createElement !== 'function' || !view) return null;
  clearHost(host);

  const root = appendEl(doc, host, 'section', `sm-monitor${view.compact ? ' sm-monitor--compact' : ''}`);
  root.setAttribute('data-contract', view.contract || SIGNAL_MONITOR_CONTRACT);
  root.setAttribute('data-status', view.status);
  root.setAttribute('role', 'group');
  root.setAttribute('aria-label', `Monitor de sinal: ${view.badge}. ${view.summary}`);

  const head = appendEl(doc, root, 'header', 'sm-monitor__head');
  appendEl(doc, head, 'span', `sm-monitor__badge sm-monitor__badge--${view.status}`, view.badge);
  appendEl(doc, head, 'h2', 'sm-monitor__title', view.title);
  appendEl(doc, head, 'p', 'sm-monitor__summary', view.summary);

  const declared = (view.buses || []).filter((bus) => bus.declared);
  if (declared.length) {
    const buses = appendEl(doc, root, 'div', 'sm-monitor__buses');
    buses.setAttribute('role', 'group');
    buses.setAttribute('aria-label', 'Barramentos PGM e PVW declarados');
    for (const bus of declared) {
      const chip = appendEl(doc, buses, 'span',
        `sm-monitor__bus sm-monitor__bus--${bus.bus}${bus.live ? ' is-live' : ''}`);
      chip.setAttribute('aria-label',
        `${bus.name} declarado: ${bus.label || 'sem fonte'}${bus.live ? ', no ar' : ', sem sinal'}`);
      appendEl(doc, chip, 'b', 'sm-monitor__bus-name', bus.name);
      appendEl(doc, chip, 'span', 'sm-monitor__bus-source', bus.label || 'sem fonte');
    }
  }

  appendGraph(doc, root, view);

  const sources = appendEl(doc, root, 'ul', 'sm-monitor__sources');
  sources.setAttribute('aria-label', 'Fontes de sinal');
  for (const source of view.sources) {
    const state = source.live ? 'live' : source.active ? 'on' : 'off';
    const description = source.live ? 'no ar' : source.active ? 'ligada, sem sinal até a internet' : 'desligada';
    const li = appendEl(doc, sources, 'li', `sm-monitor__source sm-monitor__source--${state}`);
    li.setAttribute('aria-label', `${source.name}: ${description}`);
    appendEl(doc, li, 'i', `sm-monitor__dot sm-monitor__dot--${state}`);
    appendEl(doc, li, 'b', 'sm-monitor__source-name', source.name);
    appendEl(doc, li, 'small', 'sm-monitor__source-role',
      `${source.role} · ${source.live ? 'NO AR' : source.active ? 'LIGADA' : 'DESLIGADA'}`);
  }

  if (!view.compact) {
    const cables = appendEl(doc, root, 'ul', 'sm-monitor__cables');
    cables.setAttribute('aria-label', 'Cabos de sinal');
    for (const cable of view.cables.filter((c) => c.signal).slice(0, 12)) {
      const state = cable.live ? 'live' : cable.energized ? 'energized' : 'idle';
      const li = appendEl(doc, cables, 'li', `sm-monitor__cable sm-monitor__cable--${state}`);
      li.setAttribute('aria-label', `${cable.label}: ${cable.from.uid} para ${cable.to.uid}. ${state === 'live' ? 'no ar' : state === 'energized' ? 'com sinal' : 'sem sinal'}`);
      appendEl(doc, li, 'i', `sm-monitor__dot sm-monitor__dot--${state}`);
      appendEl(doc, li, 'span', 'sm-monitor__cable-label', `${cable.label} · ${clip(cable.from.uid, 16)} → ${clip(cable.to.uid, 16)}`);
    }
  }

  const power = appendEl(doc, root, 'p',
    `sm-monitor__power${view.power?.overloaded ? ' is-alert' : ''}`, `Energia: ${view.power?.label || '—'}`);
  power.setAttribute('aria-label', `Energia: ${view.power?.label || '—'}`);
  if (view.power?.reasons?.length) appendEl(doc, power, 'span', 'sm-monitor__power-reason', view.power.reasons.join(' · '));

  if (view.problem) {
    const problem = appendEl(doc, root, 'p',
      `sm-monitor__problem sm-monitor__problem--${view.problem.kind}`,
      `${view.problem.label}: ${view.problem.msg}`);
    problem.setAttribute('role', 'status');
    problem.setAttribute('aria-live', 'polite');
    problem.setAttribute('data-problem-kind', view.problem.kind);
  }

  if (!view.compact) {
    const legend = appendEl(doc, root, 'ul', 'sm-monitor__legend');
    legend.setAttribute('aria-label', 'Legenda do monitor de sinal');
    for (const item of view.legend) {
      const li = appendEl(doc, legend, 'li', 'sm-monitor__legend-item');
      appendEl(doc, li, 'i', `sm-monitor__dot sm-monitor__dot--${item.key}`);
      appendEl(doc, li, 'span', null, item.label);
    }
    appendEl(doc, root, 'p', 'sm-monitor__note',
      'Estado lido da bancada. Este painel não altera cabos, equipamentos nem pontuação.');
  }
  return root;
}

// Ponto de montagem. `doc`/`win` são injetados para que o Node teste sem DOM e
// a página use os objetos reais. `getState`/`getPhase` são relidos a cada update().
export function mountSignalMonitor({
  doc = globalThis.document,
  win = globalThis.window,
  host = null,
  catalog = null,
  getState = () => null,
  getPhase = () => null,
  compact = false,
  autoCompact = false
} = {}) {
  if (!host || !doc || typeof doc.createElement !== 'function') return null;
  const small = Boolean(compact || host.dataset?.compact === 'true'
    || (autoCompact && win?.matchMedia?.('(max-width: 480px)').matches));
  const readState = typeof getState === 'function' ? getState : () => null;
  const readPhase = typeof getPhase === 'function' ? getPhase : () => null;
  let current = null;

  const draw = (view) => {
    current = view;
    renderSignalMonitor(host, view, { document: doc });
    return view;
  };
  const update = () => draw(buildSignalViewModel(catalog, readState(), readPhase(), { compact: small }));
  update();

  return {
    contract: SIGNAL_MONITOR_CONTRACT,
    get view() { return current; },
    get element() { return host.firstElementChild ?? host.children?.[0] ?? null; },
    update,
    render: draw,
    destroy: () => { clearHost(host); current = null; }
  };
}
