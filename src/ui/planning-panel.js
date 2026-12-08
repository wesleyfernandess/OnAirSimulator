// Planejamento técnico como PAINEL CONTEXTUAL do hub de formação.
// Sem launcher próprio, sem menu paralelo: o módulo só se registra em
// `onairFormationModules` (contrato de src/ui/formation-hub.js) com id `planning`.
// Tudo que aparece aqui é derivado da bancada atual e dos dados oficiais da main:
// a planta é esquemática/pedagógica, nunca especificação comercial.
import { CATALOG } from '../data/equipment.js';
import { BRIEFINGS } from '../data/briefings.js';
import { t, tx, lang } from '../i18n/i18n.js';
import { floorPlan, technicalVisit, validateVisit, planSummary } from '../data/technical-planning.js';

const MODULE_ID = 'planning';
const PANEL_ID = 'planningPanel';
const PHASE_KEY = 'onair-fase-atual';
const benchKey = (id) => `onair-bancada-${id}`;
const STYLE_ID = 'onair-planning-style';

const STYLE = `#${PANEL_ID} .pl-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}
#${PANEL_ID} .pl-card{border:1px solid var(--line,#46515e);border-radius:10px;padding:12px;background:var(--card,#1c2632);min-width:0}
#${PANEL_ID} .pl-card h3{margin:0 0 8px;font:700 18px "Barlow Condensed",sans-serif;color:var(--amb,#f4d58d)}
#${PANEL_ID} .pl-figure{margin:8px 0 14px;overflow:auto;background:#111821;border:1px solid #2b3644;border-radius:10px;padding:8px}
#${PANEL_ID} .pl-floor{display:block;width:100%;min-width:420px;height:auto}
#${PANEL_ID} .pl-bg{fill:#111821;stroke:#3a4654;stroke-width:1}
#${PANEL_ID} .pl-zone{fill:#1d2a38;stroke:#5a6b7d;stroke-width:1}
#${PANEL_ID} .pl-zone-label{fill:#c8d4e2;font:600 6px "Barlow",sans-serif}
#${PANEL_ID} .pl-wire{stroke:#7fd1c1;stroke-width:1.2;opacity:.8}
#${PANEL_ID} .pl-hdmi{stroke:#f4d58d}#${PANEL_ID} .pl-sdi{stroke:#8fd0ff}#${PANEL_ID} .pl-ac{stroke:#ffb4ae}
#${PANEL_ID} .pl-device{fill:#f4d58d;stroke:#111821;stroke-width:1}
#${PANEL_ID} .pl-device-label{fill:#e9ecf1;font:5px "Barlow",sans-serif}
#${PANEL_ID} .pl-list{margin:0;padding:0;list-style:none}
#${PANEL_ID} .pl-list li{border-top:1px solid #2b3644;padding:6px 2px;font-size:13px;color:#d7dfe9}
#${PANEL_ID} .pl-list li:first-child{border-top:0}
#${PANEL_ID} .pl-list b{color:#f4d58d}
#${PANEL_ID} .pl-tag{display:inline-block;margin-left:6px;padding:1px 6px;border-radius:999px;background:#2b3644;color:#a9b7c6;font-size:11px}
#${PANEL_ID} .pl-tag.bad{background:#5a2b2b;color:#ffc9c4}
#${PANEL_ID} .pl-note{margin:6px 0;color:#c7cfda;font-size:13px}
#${PANEL_ID} .pl-note.warn{color:#ffd28a}
#${PANEL_ID} .pl-select{width:100%;min-height:36px;margin-top:3px;border-radius:7px;border:1px solid #46515e;background:#111821;color:#e9ecf1;padding:5px}
#${PANEL_ID} .pl-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}
@media(max-width:720px){#${PANEL_ID} .pl-grid{grid-template-columns:1fr}#${PANEL_ID} .pl-floor{min-width:360px}}`;

const doc = globalThis.document;
if (doc && !doc.getElementById(STYLE_ID)) {
  const s = doc.createElement('style'); s.id = STYLE_ID; s.textContent = STYLE; doc.head.appendChild(s);
}

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const n = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const r1 = (v) => Math.round(n(v) * 10) / 10;

let modal = null, body = null, last = null;

/* ---------- derivação da bancada atual ---------- */

export function currentPhaseId(storage = globalThis.localStorage) {
  let id = null;
  try { id = storage?.getItem(PHASE_KEY); } catch {}
  return BRIEFINGS.find((b) => b.id === id) ? id : (BRIEFINGS[0]?.id || 'f1-forum');
}

export function currentBench(storage = globalThis.localStorage) {
  const id = currentPhaseId(storage);
  let raw = null;
  try { raw = JSON.parse(storage?.getItem(benchKey(id)) || 'null'); } catch {}
  if (Array.isArray(raw?.state?.devices)) return raw.state;
  // Bancada ainda não salva: mesma grade inicial de app.js, derivada do briefing.
  const phase = BRIEFINGS.find((b) => b.id === id) || BRIEFINGS[0];
  const venue = (phase?.venue || ['local-tomada', 'local-internet']).filter((k) => CATALOG[k]);
  return {
    seq: venue.length, mistakes: 0, mistakeLog: [], cables: [],
    devices: venue.map((type, i) => ({ uid: `${type}#${i + 1}`, type, x: 24, y: 24 + i * 100 }))
  };
}

export function buildPlan(storage = globalThis.localStorage, options = {}) {
  const locale = options.locale || lang();
  const phase = currentPhaseId(storage);
  const bench = currentBench(storage);
  const seed = options.seed ?? 1;
  return {
    phase,
    bench,
    locale,
    plan: floorPlan(bench, { seed, locale, catalog: CATALOG }),
    visit: technicalVisit(phase, { seed, locale }),
    summary: planSummary(bench, { phase, seed, locale, catalog: CATALOG })
  };
}

/* ---------- planta 2D em SVG (apenas apresentação dos dados puros) ---------- */

export function floorSvg(plan, options = {}) {
  if (!plan) return '';
  const floor = plan.floor || { width: 60, depth: 42 };
  const S = options.scale ?? 10;
  const w = r1(n(floor.width) * S), h = r1(n(floor.depth) * S);
  const zones = (Array.isArray(plan.zones) ? plan.zones : []).map((z) => `
    <g data-zone="${esc(z.id)}">
      <rect x="${r1(n(z.x) * S)}" y="${r1(n(z.y) * S)}" width="${r1(n(z.w) * S)}" height="${r1(n(z.h) * S)}" rx="3" class="pl-zone"/>
      <text x="${r1((n(z.x) + 0.5) * S)}" y="${r1((n(z.y) + 2.3) * S)}" class="pl-zone-label">${esc(tx(z.name, options.locale) || z.id)}</text>
    </g>`).join('');
  const placements = Array.isArray(plan.placements) ? plan.placements : [];
  const byUid = new Map(placements.map((p) => [p.uid, p]));
  const cables = (Array.isArray(plan.cables) ? plan.cables : []).map((c) => {
    const a = byUid.get(c.from), b = byUid.get(c.to);
    if (!a || !b) return '';
    const extra = c.length == null ? '' : ` · ${r1(c.length)} m`;
    return `<line data-cable="${esc(c.id ?? '')}" class="pl-wire pl-${esc(c.type)}" x1="${r1(n(a.x) * S)}" y1="${r1(n(a.y) * S)}" x2="${r1(n(b.x) * S)}" y2="${r1(n(b.y) * S)}"><title>${esc(c.type)}: ${esc(a.uid)} → ${esc(b.uid)}${esc(extra)}</title></line>`;
  }).join('');
  const devices = placements.map((p) => `
    <g data-device="${esc(p.uid)}">
      <circle cx="${r1(n(p.x) * S)}" cy="${r1(n(p.y) * S)}" r="4" class="pl-device"/>
      <text x="${r1(n(p.x) * S + 6)}" y="${r1(n(p.y) * S + 2)}" class="pl-device-label">${esc(p.uid)}</text>
    </g>`).join('');
  return `<svg id="planningFloor" data-testid="planning-floorplan" class="pl-floor" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(t('planning.floor'))}">
    <title>${esc(t('planning.floor'))}</title>
    <rect x="0" y="0" width="${w}" height="${h}" class="pl-bg"/>${zones}${cables}${devices}
  </svg>`;
}

/* ---------- seções textuais ---------- */

function visitHtml(visit) {
  const points = (visit?.points || []).map((p) => `
    <li data-visit-point="${esc(p.id)}"><b>${esc(p.title)}</b> <span class="pl-tag">${esc(p.category)}</span>
      <div class="pl-note">${esc(p.prompt)}</div>
      <label class="pl-note" for="pv-${esc(p.id)}">${esc(t('planning.answer'))}</label>
      <select class="pl-select" id="pv-${esc(p.id)}" data-visit="${esc(p.id)}">
        <option value="">—</option>
        ${(p.options || []).map((o) => `<option value="${esc(o.id)}">${esc(o.label)}</option>`).join('')}
      </select>
    </li>`).join('');
  return `<section class="pl-card" data-testid="planning-visit"><h3>${esc(t('planning.visit'))}</h3>
    <ul class="pl-list">${points || `<li>${esc(t('planning.empty'))}</li>`}</ul>
    <div class="pl-actions"><button class="btn" type="button" id="planningCheck">${esc(t('planning.check'))}</button>
      <span class="pl-note" id="planningScore" data-testid="planning-score"></span></div></section>`;
}

function materialsHtml(summary) {
  const rows = (summary?.materials || []).map((m) => `
    <li data-material="${esc(m.uid)}"><b>${esc(m.name)}</b> <span class="pl-tag">${esc(m.category || m.type)}</span>
      ${m.missing ? `<span class="pl-tag bad">${esc(t('planning.unknown'))}</span>` : ''}
      <div class="pl-note">${esc(m.uid)} · ${esc(t('planning.price'))} ${r1(m.price)}</div></li>`).join('');
  return `<section class="pl-card" data-testid="planning-materials"><h3>${esc(t('planning.materials'))}</h3>
    <ul class="pl-list">${rows || `<li>${esc(t('planning.empty'))}</li>`}</ul></section>`;
}

function cablesHtml(summary) {
  const rows = (summary?.cables || []).map((c) => `
    <li data-cable-row="${esc(c.id ?? '')}"><b>${esc(c.label || c.type)}</b>
      ${c.over ? `<span class="pl-tag bad">${esc(t('planning.limit'))} ${r1(c.limit)}</span>` : ''}
      <div class="pl-note">${esc(c.from || '—')} → ${esc(c.to || '—')} · ${esc(t('planning.length'))} ${c.length == null ? '—' : r1(c.length)}${c.estimated ? ` (${esc(t('planning.estimated'))})` : ''}</div></li>`).join('');
  return `<section class="pl-card" data-testid="planning-cables"><h3>${esc(t('planning.cables'))}</h3>
    <ul class="pl-list">${rows || `<li>${esc(t('planning.empty'))}</li>`}</ul></section>`;
}

function notesHtml(data) {
  const s = data.summary || {};
  const notes = [
    `<p class="pl-note">${esc(s.limitNote || t('planning.intro'))}</p>`,
    `<p class="pl-note">${esc(t('planning.totals', { items: s.totals?.items ?? 0, cables: s.totals?.cables ?? 0, total: s.totals?.total ?? 0 }))}</p>`
  ];
  const warnings = (s.warnings || []).map((w) => `<p class="pl-note warn" data-warning="${esc(w.code)}">${esc(w.message)}</p>`);
  notes.push(...(warnings.length ? warnings : [`<p class="pl-note">${esc(t('planning.noWarnings'))}</p>`]));
  notes.push(`<p class="pl-note">${esc(t('planning.visitCount', { n: (data.visit?.points || []).length }))}</p>`);
  return `<section class="pl-card" data-testid="planning-notes"><h3>${esc(t('planning.notes'))}</h3>${notes.join('')}</section>`;
}

function shell(data) {
  const totals = data.summary?.totals || {};
  return `<div class="ac-head"><div><p class="cl">${esc(t('planning.label'))}</p><h2 id="pT">${esc(t('planning.title'))}</h2></div>
    <button class="btn" type="button" id="pClose">${esc(t('planning.close'))}</button></div>
    <p class="small muted">${esc(t('planning.intro'))} · ${esc(data.phase)}</p>
    <div class="pl-grid">
      <section class="pl-card" data-testid="planning-floor"><h3>${esc(t('planning.floor'))}</h3>
        <div class="pl-figure">${floorSvg(data.plan, { locale: data.locale })}</div>
        <p class="pl-note">${esc(t('planning.totals', { items: totals.items ?? 0, cables: totals.cables ?? 0, total: totals.total ?? 0 }))}</p>
      </section>
      ${visitHtml(data.visit)}
      ${materialsHtml(data.summary)}
      ${cablesHtml(data.summary)}
      ${notesHtml(data)}
    </div>
    <div class="pl-actions"><button class="btn" type="button" id="pClose2">${esc(t('planning.close'))}</button></div>`;
}

function ensureModal() {
  if (modal) return modal;
  modal = doc.createElement('div'); modal.className = 'modal'; modal.id = PANEL_ID;
  modal.setAttribute('role', 'dialog'); modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-labelledby', 'pT');
  modal.innerHTML = '<div class="sheet" id="planningBody"></div>';
  doc.body.appendChild(modal); body = doc.getElementById('planningBody');
  modal.addEventListener('click', (e) => { if (e.target === modal) closePlanning(); });
  return modal;
}

export function openPlanning() {
  if (!doc) return null;
  ensureModal();
  last = buildPlan();
  body.innerHTML = shell(last);
  doc.getElementById('pClose').onclick = closePlanning;
  doc.getElementById('pClose2').onclick = closePlanning;
  doc.getElementById('planningCheck').onclick = checkVisit;
  modal.scrollTop = 0; modal.classList.add('show');
  doc.getElementById('pClose').focus({ preventScroll: true });
  return last;
}

export function closePlanning() {
  modal?.classList.remove('show');
  doc?.getElementById('bFormacao')?.focus({ preventScroll: true });
}

export const planningOpen = () => !!modal?.classList.contains('show');
export const lastPlan = () => last;

function checkVisit() {
  if (!last || !body) return;
  const answers = {};
  body.querySelectorAll('[data-visit]').forEach((sel) => { answers[sel.dataset.visit] = sel.value; });
  const result = validateVisit(answers, last.phase, { seed: 1, locale: last.locale });
  const out = body.querySelector('#planningScore');
  if (out) out.textContent = t('planning.score', { n: result.correct.length, total: result.total });
  const box = body.querySelector('[data-testid="planning-notes"]');
  if (box) {
    const extra = result.missed.map((m) => `<p class="pl-note warn" data-warning="visit-missed">${esc(t('planning.expected'))}: ${esc(m.category)} → ${esc(m.expected)}</p>`).join('');
    box.insertAdjacentHTML('beforeend', extra);
  }
}

/* ---------- registro no hub (sem launcher próprio) ---------- */

export function moduleDefinition() {
  return {
    id: MODULE_ID,
    label: () => t('planning.label'),
    desc: () => t('planning.desc'),
    open: openPlanning
  };
}

const registry = (globalThis.onairFormationModules = globalThis.onairFormationModules || []);
if (!registry.some((m) => m && m.id === MODULE_ID)) registry.push(moduleDefinition());
globalThis.onairPlanningPanel = {
  open: openPlanning, close: closePlanning, buildPlan, floorSvg,
  module: moduleDefinition, summary: () => last?.summary || null
};

if (doc) {
  doc.addEventListener('keydown', (e) => { if (e.key === 'Escape' && planningOpen()) closePlanning(); });
  addEventListener('onair:lang', () => { if (planningOpen()) openPlanning(); });
}

export { MODULE_ID, PANEL_ID };
