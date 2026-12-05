// UI autocontida das avaliações por capítulo (CAM-07). Nada de DOM no import:
// mountAssessments recebe doc/win/storage e pode ser usado em testes e no navegador.
import {
  CHAPTER_ASSESSMENTS, CHAPTER_IDS, assessmentResult, assessmentStatus, assessmentById
} from '../data/assessments.js';
import { roleForCompetence } from '../data/career.js';
import { ALL_PHASES } from '../data/briefings.js';
import { CATALOG } from '../data/equipment.js';
import { evaluate } from '../engine/graph.js';
import { QUIZ_KEY, readQuizState } from '../data/quiz.js';

const CAREER_KEY = 'onair-carreira-v1';
const BENCH_PREFIX = 'onair-bancada-';
const ROOT_ID = 'onair-assessments';
const STYLE_ID = 'onair-assessments-style';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const isObj = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v);

const CSS = `
#${ROOT_ID}{font-family:Barlow,sans-serif;color:#f2f4f8;background:#101318;border:1px solid #47505c;border-radius:14px;padding:14px;max-width:980px}
#${ROOT_ID} h2{margin:0;font:700 26px/1.1 "Barlow Condensed",sans-serif;color:#f2cc60}
#${ROOT_ID} h3{margin:0 0 4px;font:700 20px/1.1 "Barlow Condensed",sans-serif}
#${ROOT_ID} .oa-head{display:flex;align-items:flex-start;gap:10px;flex-wrap:wrap}
#${ROOT_ID} .oa-role{margin:2px 0 0;color:#9aa4b2;font-size:13px}
#${ROOT_ID} .oa-close{margin-left:auto;min-height:40px;padding:0 12px;border-radius:8px;border:1px solid #47505c;background:#15181d;color:#fff;cursor:pointer}
#${ROOT_ID} .oa-note{margin:8px 0 12px;color:#9aa4b2;font-size:13px;line-height:1.4}
#${ROOT_ID} .oa-body{display:grid;grid-template-columns:minmax(180px,240px) 1fr;gap:14px}
#${ROOT_ID} .oa-chapters{list-style:none;margin:0;padding:0;display:grid;gap:6px;align-content:start}
#${ROOT_ID} [data-ass-chapter]{display:block;width:100%;text-align:left;min-height:42px;padding:7px 10px;border-radius:8px;border:1px solid #3a424e;background:#171b21;color:#e9ecf1;font:600 14px Barlow,sans-serif;cursor:pointer}
#${ROOT_ID} [data-ass-chapter]:hover{border-color:#f2cc60}
#${ROOT_ID} [data-ass-chapter].active{border-color:#f2cc60;background:#2a2213}
#${ROOT_ID} .oa-badge{float:right;font-size:11px;color:#9aa4b2}
#${ROOT_ID} [data-ass-chapter].passed .oa-badge{color:#7ee787}
#${ROOT_ID} .oa-detail{border:1px solid #3a424e;border-radius:10px;padding:12px;background:#15181d;min-width:0}
#${ROOT_ID} .oa-criteria{list-style:none;margin:10px 0;padding:0;display:grid;gap:6px}
#${ROOT_ID} .oa-criteria li{padding:8px 10px;border:1px solid #3a424e;border-radius:8px;background:#101318;font-size:14px;line-height:1.35}
#${ROOT_ID} .oa-criteria li.ok{border-color:#2c6b45;background:#16261c}
#${ROOT_ID} .oa-criteria li.bad{border-color:#6b2a26;background:#281616}
#${ROOT_ID} .oa-criteria small{display:block;color:#9aa4b2;font-size:12px;margin-top:2px}
#${ROOT_ID} .oa-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
#${ROOT_ID} .oa-actions button{min-height:40px;padding:0 12px;border-radius:8px;border:1px solid #47505c;background:#15181d;color:#f2f4f8;cursor:pointer}
#${ROOT_ID} .oa-actions .go{border-color:#6b5520;background:#2a2213;color:#f2cc60}
#${ROOT_ID} #oaResult{margin-top:10px;font-size:14px;line-height:1.4}
#${ROOT_ID} #oaResult.ok{color:#7ee787}
#${ROOT_ID} #oaResult.bad{color:#f3c9c5}
@media(max-width:680px){#${ROOT_ID} .oa-body{grid-template-columns:1fr}}
`;

function safeStorage(win, storage) {
  if (storage) return storage;
  try { return win?.localStorage || null; } catch { return null; }
}

function readJson(storage, key) {
  try {
    const raw = storage?.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

export function mountAssessments({ doc = globalThis.document, win = globalThis.window, storage = null, host = null } = {}) {
  const empty = {
    el: null, chapters: () => CHAPTER_IDS.slice(), status: () => [],
    select: () => null, evaluate: () => null, render: () => {}, destroy: () => {}
  };
  if (!doc || typeof doc.createElement !== 'function') return empty;

  if (!doc.getElementById(STYLE_ID)) {
    const style = doc.createElement('style');
    style.id = STYLE_ID;
    style.textContent = CSS;
    doc.head.appendChild(style);
  }
  const el = host || doc.createElement('div');
  el.id = ROOT_ID;
  el.innerHTML = `<div class="oa-head"><div><h2>Avaliações por capítulo</h2><p class="oa-role" id="oaRole"></p></div>
      <button class="oa-close" id="oaClose" type="button" aria-label="Fechar avaliações">Fechar</button></div>
    <p class="oa-note">Dez capítulos, cada um com 3 a 6 critérios verificáveis pelo motor ou pelo quiz. Errar não apaga competência: a nota só registra a tentativa.</p>
    <div class="oa-body"><ul class="oa-chapters" id="oaChapters" aria-label="Capítulos"></ul>
      <section class="oa-detail"><h3 id="oaTitle"></h3><p class="oa-note" id="oaDesc"></p>
        <ul class="oa-criteria" id="oaCriteria"></ul>
        <div class="oa-actions"><button class="go" id="oaEvaluate" type="button">Avaliar com evidências salvas</button><button id="oaRefresh" type="button">Atualizar</button></div>
        <div id="oaResult" aria-live="polite"></div>
      </section></div>`;
  if (!host) doc.body.appendChild(el);

  const store = safeStorage(win, storage);
  const chaptersEl = el.querySelector('#oaChapters');
  const titleEl = el.querySelector('#oaTitle');
  const descEl = el.querySelector('#oaDesc');
  const criteriaEl = el.querySelector('#oaCriteria');
  const resultEl = el.querySelector('#oaResult');
  const roleEl = el.querySelector('#oaRole');
  let selected = CHAPTER_ASSESSMENTS[0]?.id || null;
  let career = readJson(store, CAREER_KEY);
  let careerIsRaw = career === null;
  let lastResult = null;

  const chapter = () => assessmentById(selected) || CHAPTER_ASSESSMENTS[0] || null;

  // Evidência vem do que já existe no jogo: reqs de evaluate() das bancadas salvas
  // e o estado real do quiz. Nada é inventado e nenhuma fase é jogada por aqui.
  function buildEvidence(a = chapter()) {
    if (!a) return { evaluation: { reqs: [] }, quiz: null, phases: [] };
    const byId = new Map(ALL_PHASES.map((p) => [p.id, p]));
    const reqs = [];
    const seen = new Map();
    for (const phaseId of a.phases || []) {
      const bench = readJson(store, `${BENCH_PREFIX}${phaseId}`);
      const state = isObj(bench) ? (isObj(bench.state) ? bench.state : bench) : null;
      const briefing = byId.get(phaseId);
      if (!state || !Array.isArray(state.devices) || !state.devices.length || !briefing) continue;
      let ev = null;
      try { ev = evaluate(CATALOG, state, briefing); } catch { ev = null; }
      for (const req of ev?.reqs || []) {
        if (!req?.id) continue;
        const ok = req.ok === true;
        if (seen.has(req.id)) seen.set(req.id, seen.get(req.id) || ok);
        else { seen.set(req.id, ok); reqs.push({ ...req }); }
      }
    }
    for (const req of reqs) req.ok = seen.get(req.id) === true;
    const quiz = readQuizState(readJson(store, QUIZ_KEY));
    return { evaluation: { reqs }, quiz, phases: (a.phases || []).slice(), at: new Date().toISOString() };
  }

  function render() {
    const status = new Map(assessmentStatus(career).map((s) => [s.id, s]));
    roleEl.textContent = `Cargo: ${roleForCompetence(career)} · avaliações concluídas: ${[...status.values()].filter((s) => s.passed).length}/${status.size}`;
    chaptersEl.innerHTML = CHAPTER_ASSESSMENTS.map((a) => {
      const s = status.get(a.id) || {};
      const active = a.id === selected ? ' active' : '';
      const passed = s.passed ? ' passed' : '';
      return `<li><button type="button" data-ass-chapter="${esc(a.id)}" class="${active}${passed}" aria-pressed="${a.id === selected}">${esc(a.name)}<span class="oa-badge">${s.passed ? '✓' : `${s.score || 0}/${s.total || a.criteria.length}`}</span></button></li>`;
    }).join('');
    const a = chapter();
    if (!a) return;
    titleEl.textContent = a.name;
    descEl.textContent = a.desc;
    const marked = lastResult?.chapterId === a.id ? new Map(lastResult.criteria.map((c) => [c.id, c])) : new Map();
    criteriaEl.innerHTML = a.criteria.map((c) => {
      const r = marked.get(c.id);
      const cls = r ? (r.ok ? ' ok' : ' bad') : '';
      return `<li data-ass-criterion="${esc(c.id)}" class="${cls}"><b>${esc(c.label)}</b><small>${r ? (r.ok ? 'Verificado' : 'Ainda falta') + ' · ' : ''}${r?.source === 'quiz' ? 'quiz' : 'motor'}: ${esc(c.hint)}</small></li>`;
    }).join('');
    if (!lastResult) {
      resultEl.className = '';
      resultEl.textContent = 'Selecione um capítulo e avalie com as evidências já salvas na bancada e no quiz.';
    } else {
      resultEl.className = lastResult.ok ? 'ok' : 'bad';
      resultEl.textContent = lastResult.ok
        ? `${lastResult.score}/${lastResult.total} critérios · competência registrada: ${lastResult.newCompetencies.length ? lastResult.newCompetencies.join(', ') : 'já conquistada'}`
        : `${lastResult.score}/${lastResult.total} critérios · nenhuma competência foi perdida; refaça quando quiser.`;
    }
  }

  function select(chapterId) {
    if (!assessmentById(chapterId)) return null;
    selected = chapterId;
    lastResult = null;
    render();
    return chapter();
  }

  function evaluateChapter(chapterId, evidence = null) {
    if (chapterId && assessmentById(chapterId)) selected = chapterId;
    const a = chapter();
    if (!a) return null;
    const ev = evidence || buildEvidence(a);
    lastResult = assessmentResult(career, a.id, ev);
    career = lastResult.career;
    careerIsRaw = false;
    try { store?.setItem(CAREER_KEY, JSON.stringify(career)); } catch { /* storage cheio/indisponível */ }
    render();
    return lastResult;
  }

  chaptersEl.addEventListener('click', (ev) => {
    const btn = ev.target?.closest?.('[data-ass-chapter]');
    if (btn) select(btn.getAttribute('data-ass-chapter'));
  });
  el.querySelector('#oaEvaluate').addEventListener('click', () => evaluateChapter());
  el.querySelector('#oaRefresh').addEventListener('click', () => {
    career = readJson(store, CAREER_KEY) || (careerIsRaw ? null : career);
    lastResult = null;
    render();
  });
  el.querySelector('#oaClose').addEventListener('click', () => { el.hidden = true; });

  const api = {
    el,
    chapters: () => CHAPTER_IDS.slice(),
    status: () => assessmentStatus(career),
    select,
    evaluate: evaluateChapter,
    evidence: (chapterId) => buildEvidence(assessmentById(chapterId) || chapter()),
    render,
    get result() { return lastResult; },
    get career() { return career; },
    destroy: () => { el.remove(); if (win?.OnAirAssessments?.instance === api) delete win.OnAirAssessments; }
  };
  render();
  if (win && typeof win === 'object') {
    win.OnAirAssessments = { chapters: api.chapters, status: api.status, evaluate: api.evaluate, instance: api };
  }
  return api;
}

export default mountAssessments;
