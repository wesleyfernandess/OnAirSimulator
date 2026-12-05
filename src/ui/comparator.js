// Comparador de soluções: métricas derivadas do motor + UI lado a lado.
// Regra editorial: NÃO elegemos "o mais barato" como melhor. Cada lado mostra
// vantagens e desvantagens; a recomendação depende da prioridade do evento.
import { CATALOG } from '../data/equipment.js';
import { PORTS } from '../data/ports.js';
import { bill, powerBudget, computeActive, onAir, evaluate } from '../engine/graph.js';
import { distanceBetween } from '../data/venues.js';

const CREW = new Set(['operator', 'operator-replay', 'operator-gc', 'streaming-operator',
  'vt-operator', 'camera-operator', 'ptz-operator', 'audio-tech', 'video-tech', 'coordinator']);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]));
const round = (n, d = 1) => Math.round((Number(n) || 0) * 10 ** d) / 10 ** d;
const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const money = (n) => `$\u00a0${Math.abs(round(n, 2)).toLocaleString('pt-BR')}`;

function normalizeSide(raw, letter) {
  if (!raw || typeof raw !== 'object') return { name: `Solução ${letter}`, state: { devices: [], cables: [] }, briefing: null };
  const state = raw.state || raw.bench || raw;
  return {
    name: String(raw.name || `Solução ${letter}`).slice(0, 60),
    state: {
      devices: Array.isArray(state.devices) ? state.devices : [],
      cables: Array.isArray(state.cables) ? state.cables : []
    },
    briefing: raw.briefing || null
  };
}

function freeInputs(state, catalog, active) {
  const used = new Set();
  for (const c of state.cables) {
    used.add(`${c.to?.uid}|${c.to?.port}`);
    used.add(`${c.from?.uid}|${c.from?.port}`);
  }
  const byType = {};
  let total = 0;
  for (const d of state.devices) {
    if (!active.get(d.uid)) continue;
    for (const p of (catalog[d.type]?.ports || [])) {
      if (p.dir !== 'in' || p.type === 'ac' || p.type === 'pilha' || p.type === 'lente') continue;
      if (used.has(`${d.uid}|${p.id}`)) continue;
      byType[p.type] = (byType[p.type] || 0) + 1;
      total += 1;
    }
  }
  return { total, byType };
}

function metricsFor(side, catalog, briefing) {
  const state = side.state;
  const active = computeActive(catalog, state);
  const air = onAir(catalog, state, active);
  const cost = bill(catalog, state);
  const power = powerBudget(state, catalog);
  const byUid = new Map(state.devices.map((d) => [d.uid, d]));
  let cableLength = 0;
  for (const c of state.cables) {
    const a = byUid.get(c.from?.uid), b = byUid.get(c.to?.uid);
    if (a && b) cableLength += distanceBetween(a, b);
  }
  const rolesOf = (d) => catalog[d.type]?.roles || [];
  const backupPower = state.devices.filter((d) => !catalog[d.type]?.fixed
    && Number(catalog[d.type]?.capacityVa) > 0).length;
  const internetLinks = state.devices.filter((d) => rolesOf(d).includes('internet')).length;
  const recorders = state.devices.filter((d) => rolesOf(d).some((r) => ['recorder', 'audio-recorder'].includes(r))).length;
  const converters = state.devices.filter((d) => rolesOf(d).includes('converter')).length;
  const crew = state.devices.filter((d) => rolesOf(d).some((r) => CREW.has(r))).length;
  const physicalCables = state.cables.filter((c) => PORTS[c.type]).length;
  const ev = briefing ? evaluate(catalog, state, briefing) : null;
  const complexity = round(state.devices.length + physicalCables * 0.5 + converters * 2
    + [...active.values()].filter(Boolean).length * 0.3);
  return {
    cost: round(cost.total, 2), gear: round(cost.gear, 2), cableCost: round(cost.cableCost, 2),
    items: cost.items, devices: state.devices.length, cables: state.cables.length, physicalCables,
    cableLength: round(cableLength, 2),
    capacity: power.capacity, headroom: power.headroom, overloaded: power.overloaded,
    consumption: power.consumption, unknownConsumption: power.unknown.length,
    active: [...active.values()].filter(Boolean).length, onAir: air.size,
    freeInputs: freeInputs(state, catalog, active),
    redundancy: {
      internetLinks, backupPower, recorders,
      score: internetLinks + backupPower + recorders
    },
    complexity, crew,
    requirements: ev ? { passed: ev.reqs.filter((r) => r.ok).length, total: ev.reqs.length, allOk: ev.allOk } : null
  };
}

const LABELS = Object.freeze({
  cost: 'Custo', items: 'Itens', cables: 'Cabos', capacity: 'Capacidade (VA)',
  freeInputs: 'Entradas livres', consumption: 'Consumo (VA declarado)',
  cableLength: 'Comprimento de cabos (m)', redundancy: 'Redundância',
  complexity: 'Complexidade', crew: 'Equipe', requirements: 'Requisitos'
});

function tradeoffs(A, B) {
  const a = [], b = [];
  const note = (m, lower, higher, unit = '') => {
    const av = A[m], bv = B[m];
    if (Math.abs(av - bv) < 0.05) return;
    const low = av < bv ? a : b, high = av < bv ? b : a;
    low.push(`${lower}: ${av}${unit} (menor/espera menor esforço).`);
    high.push(`${higher}: ${bv}${unit} (maior margem/mais recurso).`);
  };
  note('cost', 'Menor custo', 'Custo maior', ' $');
  note('items', 'Menos itens', 'Mais itens');
  note('cables', 'Menos cabos', 'Mais cabos');
  note('cableLength', 'Cabos mais curtos', 'Cabos mais longos', ' m');
  note('freeInputs', 'Menos entradas livres', 'Mais entradas livres');
  note('consumption', 'Menos consumo declarado', 'Mais consumo declarado', ' VA');
  if (A.redundancy.score !== B.redundancy.score) {
    const low = A.redundancy.score < B.redundancy.score ? a : b;
    const high = A.redundancy.score < B.redundancy.score ? b : a;
    low.push('Menos redundância (menos links/fontes/gravação).');
    high.push('Mais redundância (links, energia ou gravação de reserva).');
  }
  if (A.requirements && B.requirements) {
    if (A.requirements.allOk && !B.requirements.allOk) a.push('Atende todos os requisitos do briefing.');
    if (B.requirements.allOk && !A.requirements.allOk) b.push('Atende todos os requisitos do briefing.');
  }
  if (A.complexity < B.complexity) a.push('Montagem mais simples de executar.');
  else if (B.complexity < A.complexity) b.push('Montagem mais simples de executar.');
  if (!a.length) a.push('Mesmo custo e recursos da outra solução, com caminho próprio.');
  if (!b.length) b.push('Mesmo custo e recursos da outra solução, com caminho próprio.');
  return { a, b };
}

// a e b aceitam um state ou { name, state, briefing }. options.briefing vale para ambos.
export function compareSolutions(a, b, options = {}) {
  const catalog = options.catalog || CATALOG;
  const briefing = options.briefing || null;
  const A = normalizeSide(a, 'A'), B = normalizeSide(b, 'B');
  const ma = metricsFor(A, catalog, A.briefing || briefing);
  const mb = metricsFor(B, catalog, B.briefing || briefing);
  const delta = {};
  for (const key of ['cost', 'items', 'cables', 'cableLength', 'consumption', 'complexity', 'crew']) {
    delta[key] = round(ma[key] - mb[key], 2);
  }
  delta.redundancy = ma.redundancy.score - mb.redundancy.score;
  delta.freeInputs = ma.freeInputs.total - mb.freeInputs.total;
  const trade = tradeoffs(ma, mb);
  return {
    version: 1,
    a: { name: A.name, metrics: ma, strengths: trade.a },
    b: { name: B.name, metrics: mb, strengths: trade.b },
    delta,
    recommendation: 'Critério depende da prioridade: menor custo não é automaticamente a melhor solução. ' +
      'Compare redundância, entradas livres, consumo e requisitos antes de escolher.',
    labels: LABELS
  };
}

const metricRows = (result) => [
  ['cost', (m) => money(m.cost)],
  ['items', (m) => String(m.items)],
  ['cables', (m) => String(m.cables)],
  ['capacity', (m) => (m.capacity == null ? 'não declarada' : `${m.capacity} VA (folga ${m.headroom})`)],
  ['freeInputs', (m) => `${m.freeInputs.total} (${Object.entries(m.freeInputs.byType).map(([t, n]) => `${PORTS[t]?.label || t}: ${n}`).join(', ') || 'nenhuma'})`],
  ['consumption', (m) => `${m.consumption} VA${m.unknownConsumption ? ` + ${m.unknownConsumption} sem consumo declarado` : ''}`],
  ['cableLength', (m) => `${m.cableLength} m`],
  ['redundancy', (m) => `${m.redundancy.score} (links ${m.redundancy.internetLinks}, energia ${m.redundancy.backupPower}, gravação ${m.redundancy.recorders})`],
  ['complexity', (m) => String(m.complexity)],
  ['crew', (m) => String(m.crew)],
  ['requirements', (m) => (m.requirements ? `${m.requirements.passed}/${m.requirements.total}${m.requirements.allOk ? ' · todas' : ''}` : 'sem briefing')]
].map(([key, fmt]) => ({ key, label: LABELS[key], a: fmt(result.a.metrics), b: fmt(result.b.metrics) }));

const CSS = `
.onair-comparator{font-family:Barlow,system-ui,sans-serif;color:#e8eef6;background:#111820;border:1px solid #2c333c;border-radius:12px;padding:14px;margin:12px 0}
.onair-comparator h3{margin:0 0 6px;font-size:18px}
.onair-comparator p{color:#aeb9c7;font-size:13px;line-height:1.4}
.ocmp-cols{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.ocmp-col{background:#18212b;border:1px solid #2c333c;border-radius:10px;padding:10px;min-width:0}
.ocmp-col h4{margin:0 0 8px;font-size:16px;overflow-wrap:anywhere}
.ocmp-rows{margin:0;width:100%;border-collapse:collapse;font-size:13px}
.ocmp-rows th,.ocmp-rows td{padding:6px 7px;border-bottom:1px solid #2c333c;text-align:left;vertical-align:top;overflow-wrap:anywhere}
.ocmp-rows th{color:#aeb9c7;font-weight:600;width:42%}
.ocmp-strengths{margin:8px 0 0;padding-left:18px;color:#cdd8e5;font-size:13px;line-height:1.4}
.ocmp-advice{margin-top:10px;padding:9px 11px;border-left:3px solid #ffb21e;background:#2a2213;color:#e7dfcb;font-size:13px;line-height:1.4}
.ocmp-tools{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}
.ocmp-tools button,.ocmp-tools textarea{font:inherit}
.ocmp-json{width:100%;min-height:96px;background:#0e141b;color:#cfe0f2;border:1px solid #2c333c;border-radius:8px;padding:8px;font:12px/1.35 ui-monospace,monospace}
@media (max-width:700px){.ocmp-cols{grid-template-columns:1fr}.onair-comparator{padding:10px}.ocmp-rows th{width:50%}}
`;

export function comparisonHtml(result) {
  const rows = metricRows(result);
  const columns = ['a', 'b'].map((side) => {
    const s = result[side];
    return `<div class="ocmp-col" data-side="${side}"><h4>${esc(s.name)}</h4>` +
      `<table class="ocmp-rows"><tbody>${rows.map((r) => `<tr data-metric="${esc(r.key)}"><th>${esc(r.label)}</th><td>${esc(r[side])}</td></tr>`).join('')}</tbody></table>` +
      `<ul class="ocmp-strengths">${s.strengths.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>`;
  }).join('');
  return `<style>${CSS}</style><section class="onair-comparator" data-version="${result.version}">` +
    '<h3>Comparador de soluções</h3>' +
    '<p>Valores derivados da bancada e do catálogo. Cada solução tem vantagens próprias: o custo é só um dos critérios.</p>' +
    `<div class="ocmp-cols">${columns}</div>` +
    `<p class="ocmp-advice">${esc(result.recommendation)}</p></section>`;
}

// UI autocontida: dois campos JSON lado a lado, comparação e resultado.
export function mountComparator({ doc = globalThis.document, win = globalThis.window, host = null,
  catalog = CATALOG, getBench = null, getSolutions = null, briefing = null } = {}) {
  if (!doc || !doc.createElement) return { el: null, compare: () => null, render: () => {}, destroy: () => {} };
  const styleId = 'onair-comparator-style';
  if (!doc.getElementById(styleId)) {
    const style = doc.createElement('style');
    style.id = styleId;
    style.textContent = CSS;
    doc.head.appendChild(style);
  }
  const el = host || doc.createElement('div');
  el.id = 'onair-comparator';
  el.className = 'onair-comparator';
  el.innerHTML = '<h3>Comparador de soluções</h3>' +
    '<p>Cole duas bancadas (JSON com <code>devices</code> e <code>cables</code>) ou use a bancada atual.</p>' +
    '<div class="ocmp-tools"><button type="button" data-act="current">Usar bancada atual em A</button>' +
    '<button type="button" data-act="compare">Comparar</button><button type="button" data-act="clear">Limpar</button></div>' +
    '<div class="ocmp-cols"><label>Solução A<textarea class="ocmp-json" data-side="a" spellcheck="false" aria-label="JSON da solução A"></textarea></label>' +
    '<label>Solução B<textarea class="ocmp-json" data-side="b" spellcheck="false" aria-label="JSON da solução B"></textarea></label></div>' +
    '<div data-role="out" aria-live="polite"></div>';
  if (!host) doc.body.appendChild(el);
  const fieldA = el.querySelector('[data-side="a"]'), fieldB = el.querySelector('[data-side="b"]');
  const out = el.querySelector('[data-role="out"]');
  const solutions = typeof getSolutions === 'function' ? getSolutions() : (Array.isArray(getSolutions) ? getSolutions : []);
  if (solutions.length) {
    const sel = doc.createElement('select');
    sel.setAttribute('aria-label', 'Solução salva para comparar');
    for (const s of solutions) {
      const opt = doc.createElement('option');
      opt.value = String(s.name || 'Solução');
      opt.textContent = String(s.name || 'Solução');
      sel.appendChild(opt);
    }
    el.querySelector('.ocmp-tools').appendChild(sel);
    sel.onchange = () => {
      const s = solutions.find((x) => x.name === sel.value);
      if (s) fieldB.value = JSON.stringify(s.bench || s.state || s, null, 2);
    };
  }
  const current = () => {
    try {
      const b = typeof getBench === 'function' ? getBench() : getBench;
      fieldA.value = JSON.stringify(b || { devices: [], cables: [] }, null, 2);
    } catch { fieldA.value = '{"devices":[],"cables":[]}'; }
  };
  const compare = () => {
    let a, b;
    try { a = JSON.parse(fieldA.value || '{}'); b = JSON.parse(fieldB.value || '{}'); }
    catch { out.textContent = 'JSON inválido: confira os dois campos.'; return null; }
    const result = compareSolutions(a, b, { catalog, briefing });
    out.innerHTML = comparisonHtml(result);
    return result;
  };
  el.addEventListener('click', (ev) => {
    const act = ev.target?.getAttribute?.('data-act');
    if (act === 'current') current();
    else if (act === 'compare') compare();
    else if (act === 'clear') { fieldA.value = ''; fieldB.value = ''; out.textContent = ''; }
  });
  current();
  return {
    el, compare,
    render: (result) => { out.innerHTML = comparisonHtml(result); },
    destroy: () => { el.remove(); },
    fields: { a: fieldA, b: fieldB },
    output: out
  };
}
