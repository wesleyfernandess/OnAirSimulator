// Interface: catálogo, bancada (cards + cabos SVG), checklist, briefing e teste.
import { PORTS } from '../data/ports.js';
import { mountBoardSelection } from './board-selection.js';
import { EQUIPMENT, CATALOG } from '../data/equipment.js';
import { DEPARTMENTS, departmentById, categoryById } from '../data/taxonomy.js';
import { BRIEFINGS, UPCOMING, DIFFICULTIES, DEFAULT_DIFFICULTY } from '../data/briefings.js';
import { REFERENCES } from '../data/solutions.js';
<<<<<<< HEAD
import { canConnect, evaluate as baseEvaluate, missing, liveCables, bill, stars, levelFor, applyResult, MAX_CARDS, cardsOf, useCard, findProblem, applyDifficulty, savedDifficulty } from '../engine/graph.js';
import { evaluateWithSlots } from '../data/equipment-slots.js';
import { decorateBoard } from './equipment-slots.js';
const evaluate = (cat, state, phase) => evaluateWithSlots(cat, state, phase);
const attachSlots = () => decorateBoard(S, () => { render(); save(); });
if (globalThis.document?.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => {
  attachSlots(); new MutationObserver(attachSlots).observe(board, { childList:true, subtree:true });
});
else { setTimeout(() => { attachSlots(); new MutationObserver(attachSlots).observe(board, { childList:true, subtree:true }); }, 0); }
=======
import { canConnect, evaluate, missing, liveCables, monitorState, monitorCables, bill, stars, levelFor, applyResult, MAX_CARDS, cardsOf, useCard, findProblem, applyDifficulty, savedDifficulty } from '../engine/graph.js';
>>>>>>> eddy/pr-audio-monitoring
import { icon, starIcon } from './icons.js';
import { routeCables, roundedPath } from './route.js';
import { focusables, trapTab, isVisible } from './focus.js';
import { nearestPath } from './cablehit.js';
import { SANDBOX, freshSandboxState, evaluateSandbox } from '../data/sandbox.js';
import { openSandbox } from './sandbox.js';
import { openSignalTrace } from './signal-trace.js';
import { openInspector } from './inspector.js';
import { mountCableTools } from './cable-tools.js';
import { t, tn, tx, num, lang, langDef, applyI18n, langSelect, BASE_LANG } from '../i18n/i18n.js';
import { createAssemblyTimer } from './timer-ui.js';
import { engText, dataText } from './engmsg.js';
import { migrateSave, saveVersion, SAVE_VERSION } from '../data/saves.js';

// Ícone ilustrado quando existe; senão, o ícone de traço.
const art = (e, size) => e.img
  ? `<img class="art" draggable="false" src="assets/icons/${e.img}.webp" width="${size}" height="${size}" alt="" loading="lazy" decoding="async">`
  : icon(e.icon, Math.round(size * 0.7));

const $ = (id) => document.getElementById(id);
import './board-organize.js';
addEventListener('onair:organize:apply', (e) => {
  const positions = e.detail?.positions;
  if (!Array.isArray(positions)) return;
  const selected = [...board.querySelectorAll('.dev.sel')].map((el) => el.dataset.uid);
  for (const p of positions) {
    const d = S.devices.find((x) => x.uid === p.uid);
    if (d) { d.x = Math.max(0, Math.round(p.x)); d.y = Math.max(0, Math.round(p.y)); }
  }
  fitBoard(); clearTest(); render(); drawWires(); save();
  board.querySelectorAll('.dev').forEach((el) => el.classList.toggle('sel', selected.includes(el.dataset.uid)));
});
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Moeda do jogo ($) com o número formatado pelo idioma (pt/es 4.000, en 4,000).
const money = (n) => (n < 0 ? '-\u00a0' : '') + '$\u00a0' + num(Math.abs(n));
// Frase traduzida em HTML: o texto da chave é escapado e as variáveis entram como HTML pronto (o chamador escapa).
const tH = (key, html) => esc(t(key)).replace(/\{(\w+)\}/g, (m, k) => (k in html ? html[k] : m));

// Avisos que vêm do motor em pt (canConnect, missing, findProblem, detalhe do checklist): traduzidos pelos moldes
// eng.* de strings.js, com nomes de equipamento, portas, cabos e rótulos de requisito embutidos trocados pelo
// idioma atual (engmsg.js; os rótulos da fase em jogo têm prioridade). Sem molde que bata, fica o texto original.
const engMsg = (msg) => engText(msg, lang(), F);
const SIM_URL = 'simulador-corte/index.html';
import { freshAcademyState, evaluateAcademy } from '../data/academy.js';
import './academy.js';
let academyCampaign = null;
addEventListener('onair:academy:start', (e) => {
  const ex = e.detail?.exercise; if (!ex) return;
  academyCampaign = { state: S, seen, difficulty: D };
  S = freshAcademyState(ex);
  globalThis.onairAcademyCurrent = ex;
  fitBoard(); clearTest(); render(); drawWires(); save();
});
addEventListener('onair:academy:evaluate', (e) => {
  const ex = globalThis.onairAcademyCurrent; if (!ex) return;
  const expand = typeof globalThis.onairSlotEffects === 'function' ? globalThis.onairSlotEffects : (s) => s;
  e.detail?.callback?.(evaluateAcademy(CATALOG, expand(S), ex));
});
addEventListener('onair:academy:exit', () => {
  if (!academyCampaign) return;
  ({ state: S, seen, difficulty: D } = academyCampaign);
  academyCampaign = null; globalThis.onairAcademyCurrent = null;
  applyD(); fitBoard(); clearTest(); render(); drawWires(); save();
});
const CAREER_KEY = 'onair-carreira-v1';
const PHASE_KEY = 'onair-fase-atual';
const benchKey = (id) => `onair-bancada-${id}`;
const DEFAULT_VENUE = ['local-tomada', 'local-internet'];

// Migração: a bancada da v0.1 (chave única, antes das fases) vira a bancada da Fase 1.
try {
  const OLD_KEY = 'regie-montagem-v1', old = localStorage.getItem(OLD_KEY);
  if (old != null) {
    if (localStorage.getItem(benchKey('f1-forum')) == null) localStorage.setItem(benchKey('f1-forum'), old);
    localStorage.removeItem(OLD_KEY);
  }
} catch {}

const board = $('board'), stage = $('stage'), wiresSvg = $('wires'), tempSvg = $('temp');
import './board-groups.js';

/* ---------- carreira (nível, XP, dinheiro da produtora) ---------- */
const newCareer = () => ({ version: 1, xp: 0, money: 0, cards: 1, phases: {} });
let C = newCareer();
// Saves antigos são migrados antes de qualquer leitura; save corrompido cai no inicial.
// saveVersion reconhece qualquer formato de carreira (inclusive o v1 só com stars/money).
try {
  const raw = JSON.parse(localStorage.getItem(CAREER_KEY));
  if (raw && typeof raw === 'object' && saveVersion(raw) >= 1) {
    C = migrateSave(raw);
    if (raw.version !== SAVE_VERSION) localStorage.setItem(CAREER_KEY, JSON.stringify(C));
  }
} catch {}
// Carreira antiga sem `cards` (ou valor inválido) começa com 1 carta de ajuda.
C.cards = cardsOf(C);
const saveCareer = () => { try { localStorage.setItem(CAREER_KEY, JSON.stringify(C)); } catch {} };
const level = () => levelFor(C.xp).level;
const unlocked = (b) => level() >= (b.minLevel ?? 1);

/* ---------- fase atual e bancada da fase ---------- */
let F = BRIEFINGS[0], REF = null, chosen = false;
try {
  const id = localStorage.getItem(PHASE_KEY), b = BRIEFINGS.find((x) => x.id === id);
  if (b && unlocked(b)) { F = b; chosen = true; }
} catch {}
const refBill = (b) => REFERENCES[b.id] ? bill(CATALOG, REFERENCES[b.id]()) : null;
REF = refBill(F);

// Bancada nova: equipamentos fixos do local (briefing.venue) em grade a partir do canto superior esquerdo,
// para caberem na área visível da bancada mesmo com 4 fixos: 2 colunas quando a bancada visível comporta
// (24 + 230 + 210 + margem), senão 1 coluna (celular). A altura da linha considera o número de portas do card.
// Só define a posição inicial: bancadas salvas mantêm as posições gravadas.
const VENUE_COL = 230, VENUE_X = 24, CARD_W = 210;
const venueCols = () => {
  const w = stage.clientWidth || innerWidth;
  return w >= VENUE_X + VENUE_COL + CARD_W + 16 ? 2 : 1;
};
const fresh = () => {
  const venue = (F.venue || DEFAULT_VENUE).filter((k) => CATALOG[k]);
  const devices = [], cols = venueCols();
  let y = 24;
  for (let i = 0; i < venue.length; i += cols) {
    const row = venue.slice(i, i + cols);
    row.forEach((type, j) => devices.push({ uid: `${type}#${i + j + 1}`, type, x: VENUE_X + j * VENUE_COL, y }));
    y += 40 + Math.max(...row.map((k) => 60 + 30 * (CATALOG[k].ports?.length || 0)));
  }
  return { seq: venue.length, mistakes: 0, mistakeLog: [], cables: [], devices };
};
// Dificuldade da fase (DIFFICULTIES em briefings.js), salva junto com a bancada no campo `difficulty`.
// P = cópia do briefing com o perfil aplicado (applyDifficulty): tudo que avalia, pontua ou mostra verba usa P.
// F continua sendo a fase do catálogo (título, roteiro, id da carreira).
const DIFF_IDS = DIFFICULTIES.map((d) => d.id);
import './sports-replay.js';
const diffDef = (id) => DIFFICULTIES.find((d) => d.id === id) || DIFFICULTIES.find((d) => d.id === DEFAULT_DIFFICULTY);
const readBench = (id) => { try { return JSON.parse(localStorage.getItem(benchKey(id))); } catch { return null; } };
let S = fresh(), seen = false, D = DEFAULT_DIFFICULTY, P = F;
let sandboxMode = false, sandboxBackup = null;
const applyD = () => { P = applyDifficulty(F, diffDef(D)); };
function loadBench() {
  S = fresh(); seen = false;
  const raw = readBench(F.id);
  if (raw?.state?.devices) { S = raw.state; seen = !!raw.seen; }
  // Save antigo (sem `difficulty`) ou id desconhecido: Normal.
  D = savedDifficulty(raw, DIFF_IDS, DEFAULT_DIFFICULTY);
  applyD();
  if (!Number.isFinite(S.mistakes)) S.mistakes = 0;
  // Bancadas antigas não têm o histórico dos encaixes recusados.
  if (!Array.isArray(S.mistakeLog)) S.mistakeLog = [];
}
loadBench();
// Cronômetro local: registra tempo por fase sem alterar estrelas, XP ou recompensas.
const assemblyTimer = createAssemblyTimer({ phaseId: F.id });
assemblyTimer.mount(document.body);
assemblyTimer.startTicking();
document.addEventListener('onair:phase', (e) => assemblyTimer.setPhase(e.detail?.id || F.id));
const save = () => { try { localStorage.setItem(sandboxMode ? 'onair-sandbox-bancada-v1' : benchKey(F.id), JSON.stringify({ state: S, seen, difficulty: D })); } catch {} };
const cableTools = mountCableTools({ host: board, getDevices: () => S.devices, getCables: () => S.cables, onChange: () => { drawWires(); save(); } });
import { freshSosState, evaluateSos } from '../data/sos.js';
import './sos.js';
let sosCampaign = null;
addEventListener('onair:sos:start', (e) => {
  const ch = e.detail?.challenge; if (!ch) return;
  sosCampaign = { state: S, seen, difficulty: D };
  S = freshSosState(ch);
  globalThis.onairSosCurrent = ch;
  fitBoard(); clearTest(); render(); drawWires(); save();
});
addEventListener('onair:sos:evaluate', (e) => {
  const ch = globalThis.onairSosCurrent; if (!ch) return;
  const expand = typeof globalThis.onairSlotEffects === 'function' ? globalThis.onairSlotEffects : (s) => s;
  e.detail?.callback?.(evaluateSos(CATALOG, expand(S), ch));
});
addEventListener('onair:sos:exit', () => {
  if (!sosCampaign) return;
  ({ state: S, seen, difficulty: D } = sosCampaign);
  sosCampaign = null; globalThis.onairSosCurrent = null;
  applyD(); fitBoard(); clearTest(); render(); drawWires(); save();
});
function careerBtn() {
  const lv = levelFor(C.xp).level;
  const n = cardsOf(C);
  $('bCareer').innerHTML = `${esc(t('app.career.lv'))} <b>${lv}</b><span class="cdc" title="${esc(t('app.cards.title'))}">${icon('helpCard', 18)}<b>${n}</b></span><span class="cm"> · ${esc(money(C.money))}</span>`;
  $('bCareer').setAttribute('aria-label', t('app.career.aria', { lv, money: money(C.money), cards: cardLabel(n) }));
}
const cardLabel = (n) => tn('card.count', n);
const starRow = (n, size, cls = 'stars') => `<div class="${cls}" role="img" aria-label="${esc(t('stars.aria', { n }))}">${[1, 2, 3].map((i) => starIcon(i <= n, size)).join('')}</div>`;
import { freshTutorialState } from '../data/tutorial.js';
import './tutorial.js';
let tutorialCampaign = null;
addEventListener('onair:tutorial:start', (e) => {
  if (tutorialCampaign) return;
  tutorialCampaign = { state: S, seen, difficulty: D };
  S = e.detail?.state?.devices ? e.detail.state : freshTutorialState();
  globalThis.onairTutorialCurrent = true;
  fitBoard(); clearTest(); render(); drawWires(); save();
});
addEventListener('onair:tutorial:state', (e) => {
  if (!globalThis.onairTutorialCurrent) return;
  e.detail?.callback?.(S);
});
addEventListener('onair:tutorial:exit', () => {
  if (!tutorialCampaign) return;
  ({ state: S, seen, difficulty: D } = tutorialCampaign);
  tutorialCampaign = null; globalThis.onairTutorialCurrent = null;
  applyD(); fitBoard(); clearTest(); render(); drawWires(); save();
});

/* ---------- catálogo ---------- */
function phaseHeader() {
  const d = diffDef(D);
  $('phase').innerHTML = `${esc(tx(F.title))} <span class="dtag" data-d="${esc(d.id)}">${esc(tx(d.name))}</span>`;
  // O selo mostra o código da fase (F8, C1...), não a posição no array (C1 aparecia como F17).
  const head = tx(F.title).split(' · ')[0];
  const code = head.match(/^(?:Fase\s+)?([FC]\d+)$/i)?.[1];
  $('phaseNo').textContent = code ? code.toUpperCase() : t('app.phaseNo', { n: BRIEFINGS.indexOf(F) + 1 });
  $('bFases').setAttribute('aria-label', t('app.phases.aria', { title: tx(F.title), diff: tx(d.name) }));
  $('bFases').title = t('app.phases.title');
  // Selo no checklist: abre o briefing no seletor de dificuldade.
  $('bDiff').innerHTML = `<span>${esc(t('diff.label'))}</span><b class="dtag" data-d="${esc(d.id)}">${esc(tx(d.name))}</b><em>${esc(t('diff.change'))}</em>`;
  $('bDiff').setAttribute('aria-label', t('diff.aria', { d: tx(d.name) }));
}
$('bFases').querySelector('.ic').innerHTML = icon('phases', 22);
phaseHeader();
/* ---------- catálogo: departamentos, busca e aba Equipe ---------- */
// Agrupado pela taxonomia (taxonomy.js). Desktop: departamentos recolhíveis (<details>), categorias como subtítulo.
// Celular (≤1000 px): faixa de departamentos (chips) e uma fileira de itens que rola na horizontal.
// Com busca, mostra só o que bate (todas as palavras, sem acento e sem caixa), com os departamentos abertos.
// Fixos do local não entram; profissionais (kind 'professional') ficam na aba Equipe.
const CAT_KEY = 'onair-catalogo-v1';
import './formation-hub.js';
const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const byPrice = (a, b) => a.price - b.price || tx(a.name).localeCompare(tx(b.name), langDef().htmlLang);
const GEAR = EQUIPMENT.filter((e) => !e.fixed && e.kind !== 'professional');
const TEAM = EQUIPMENT.filter((e) => !e.fixed && e.kind === 'professional');
// Texto de busca de cada item no idioma atual (refeito ao trocar de idioma).
let HAY;
// Acha pelo idioma atual e pelo de origem (BASE_LANG, pt: língua do público principal); as tags já trazem todos.
const buildHay = () => { HAY = new Map(EQUIPMENT.map((e) => [e.id, norm([e.name, e.desc, e.subcategory, e.capacity, departmentById(e.department)?.name,
  categoryById(e.department, e.category)?.name, ...(e.tags || []), ...e.ports.flatMap((p) => [p.label, PORTS[p.type]?.label, PORTS[p.type]?.cable])]
  .filter(Boolean).flatMap((v) => [...new Set([tx(v), tx(v, BASE_LANG)])]).join(' '))])); };
buildHay();
const mobileCat = matchMedia('(max-width:1000px)');
let CV = { view: 'equip', q: '', open: new Set(['video']), dept: 'video' };
try {
  const raw = JSON.parse(localStorage.getItem(CAT_KEY));
  if (Array.isArray(raw?.open)) CV.open = new Set(raw.open.filter((d) => departmentById(d)));
  if (departmentById(raw?.dept)) CV.dept = raw.dept;
} catch {}
const saveCat = () => { try { localStorage.setItem(CAT_KEY, JSON.stringify({ open: [...CV.open], dept: CV.dept })); } catch {} };
const matches = (list, q) => { const words = norm(q).split(/\s+/).filter(Boolean); return words.length ? list.filter((e) => words.every((w) => HAY.get(e.id).includes(w))) : list; };
const itemHtml = (e) => {
  // Capacidade só quando diz algo (ex. "4 entradas · 1 saída", "8 tomadas"); "0 entradas" é ruído.
  const cap = e.kind === 'equipment' && e.capacity && !/\b0 (entradas|saídas)/.test(tx(e.capacity, BASE_LANG)) ? e.capacity : '';
  const meta = [tx(e.subcategory), tx(cap)].filter(Boolean).join(' · ');
  return `<button class="item" data-add="${esc(e.id)}">${art(e, 56)}<b>${esc(tx(e.name))} <em>${esc(money(e.price))}</em></b><span>${esc(tx(e.desc))}</span>${meta ? `<small>${esc(meta)}</small>` : ''}</button>`;
};
// Itens de um departamento, com subtítulo por categoria na ordem da taxonomia (mais barato primeiro).
const byCategory = (dept, items) => dept.categories.map((c) => {
  const its = items.filter((e) => e.category === c.id).sort(byPrice);
  return its.length ? `<h3>${esc(tx(c.name))}</h3>${its.map(itemHtml).join('')}` : '';
}).join('');
import './career-onboarding.js';
function renderCat() {
  const team = CV.view === 'team', base = team ? TEAM : GEAR, q = CV.q.trim();
  const list = matches(base, q), other = q ? matches(team ? GEAR : TEAM, q).length : 0;
  const mobile = mobileCat.matches;
  const depts = DEPARTMENTS.map((d) => [d, list.filter((e) => e.department === d.id)]).filter(([, its]) => its.length);
  let html = '';
  if (!list.length) {
    html = `<p class="cempty">${tH(team ? 'cat.empty.team' : 'cat.empty.equip', { q: `<b>“${esc(q)}”</b>` })}</p>`;
  } else if (team) {
    html = depts.map(([d, its]) => `<div class="dgrp" data-dept="${esc(d.id)}" role="group" aria-label="${esc(tx(d.name))}">${byCategory(d, its)}</div>`).join('');
  } else if (mobile && q) {
    html = `<div class="dgrp" data-dept="busca" role="group" aria-label="${esc(t('cat.results.aria'))}">${depts.map(([d, its]) => byCategory(d, its)).join('')}</div>`;
  } else if (mobile) {
    if (!depts.some(([d]) => d.id === CV.dept)) CV.dept = depts[0][0].id;
    html = `<div class="dchips" role="group" aria-label="${esc(t('cat.depts.aria'))}">${depts.map(([d, its]) => `<button type="button" data-chip="${esc(d.id)}" aria-pressed="${d.id === CV.dept}">${esc(tx(d.name))} <b>${its.length}</b></button>`).join('')}</div>`
      + depts.map(([d, its]) => `<div class="dgrp" data-dept="${esc(d.id)}" role="group" aria-label="${esc(tx(d.name))}"${d.id === CV.dept ? '' : ' hidden'}>${byCategory(d, its)}</div>`).join('');
  } else {
    html = depts.map(([d, its]) => `<details class="dept${q ? ' hit' : ''}" data-dept="${esc(d.id)}"${q || CV.open.has(d.id) ? ' open' : ''}><summary><span>${esc(tx(d.name))}</span><b aria-label="${esc(tn('cat.items', its.length))}">${its.length}</b></summary><div class="dgrp" data-dept="${esc(d.id)}">${byCategory(d, its)}</div></details>`).join('');
  }
  $('cat').innerHTML = html;
  $('cat').setAttribute('aria-labelledby', team ? 'tabTeam' : 'tabEquip');
  // Contagem, abas e atalho para a outra aba quando a busca só acha lá.
  const total = tn(team ? 'cat.count.team' : 'cat.count.equip', base.length);
  $('catCount').textContent = q ? t('cat.count.of', { n: num(list.length), total }) : total;
  $('catQ').placeholder = t(team ? 'cat.search.team' : 'cat.search.equip');
  const all = $('catAll');
  if (q && other) { all.hidden = false; all.dataset.act = 'other'; all.textContent = t(team ? 'cat.other.equip' : 'cat.other.team', { n: num(other) }); }
  else if (!q && !team && !mobile) {
    const anyOpen = depts.some(([d]) => CV.open.has(d.id));
    all.hidden = false; all.dataset.act = anyOpen ? 'close' : 'open'; all.textContent = t(anyOpen ? 'cat.collapse' : 'cat.expand');
  } else all.hidden = true;
  $('catQx').hidden = !CV.q;
}
function setCatView(view, focus) {
  CV.view = view;
  for (const b of $('catTabs').querySelectorAll('[role="tab"]')) {
    const on = b.dataset.catview === view;
    b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1;
    if (on && focus) b.focus();
  }
  renderCat();
}
$('catQIc').innerHTML = icon('search', 18);
$('catQ').addEventListener('input', (e) => { CV.q = e.target.value; renderCat(); });
$('catQ').addEventListener('keydown', (e) => { if (e.key === 'Escape' && CV.q) { e.preventDefault(); e.stopPropagation(); $('catQ').value = CV.q = ''; renderCat(); } });
$('catQx').onclick = () => { $('catQ').value = CV.q = ''; renderCat(); $('catQ').focus(); };
$('catTabs').addEventListener('click', (e) => { const b = e.target.closest('[data-catview]'); if (b) setCatView(b.dataset.catview); });
// Abas com setas (padrão de tablist).
$('catTabs').addEventListener('keydown', (e) => {
  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
  e.preventDefault(); setCatView(CV.view === 'team' ? 'equip' : 'team', true);
});
$('catAll').onclick = () => {
  const act = $('catAll').dataset.act;
  if (act === 'other') { setCatView(CV.view === 'team' ? 'equip' : 'team'); return; }
  CV.open = act === 'open' ? new Set(DEPARTMENTS.map((d) => d.id)) : new Set();
  saveCat(); renderCat();
};
// Abrir/recolher departamento (desktop) fica salvo; durante a busca os grupos abrem sozinhos e não contam.
$('cat').addEventListener('toggle', (e) => {
  const d = e.target;
  if (!d.matches?.('details.dept') || CV.q.trim()) return;
  const had = CV.open.has(d.dataset.dept);
  if (d.open === had) return;
  if (d.open) CV.open.add(d.dataset.dept); else CV.open.delete(d.dataset.dept);
  saveCat();
  const anyOpen = CV.open.size > 0, all = $('catAll');
  all.dataset.act = anyOpen ? 'close' : 'open'; all.textContent = t(anyOpen ? 'cat.collapse' : 'cat.expand');
}, true);
$('cat').addEventListener('click', (e) => {
  const chip = e.target.closest('[data-chip]');
  if (chip) {
    CV.dept = chip.dataset.chip; saveCat(); renderCat();
    const c = $('cat').querySelector(`[data-chip="${CSS.escape(CV.dept)}"]`);
    c?.focus({ preventScroll: true }); c?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    return;
  }
  const b = e.target.closest('[data-add]'); if (b && !eatClick) addDevice(b.dataset.add);
});
mobileCat.addEventListener?.('change', renderCat);
// Carta de ajuda: mostra no catálogo os itens que resolvem (troca de aba, limpa a busca se esconde, abre o departamento).
function revealCat(ids) {
  ids = ids.filter((id) => CATALOG[id] && !CATALOG[id].fixed);
  if (!ids.length) return [];
  const team = ids.every((id) => CATALOG[id].kind === 'professional');
  const shown = ids.filter((id) => (CATALOG[id].kind === 'professional') === team);
  if (CV.q.trim() && matches(shown.map((id) => CATALOG[id]), CV.q).length < shown.length) { CV.q = ''; $('catQ').value = ''; }
  const dept = CATALOG[shown[0]].department;
  if (!team) { CV.dept = dept; shown.forEach((id) => CV.open.add(CATALOG[id].department)); saveCat(); }
  setCatView(team ? 'team' : 'equip');
  return shown.map((id) => $('cat').querySelector(`[data-add="${CSS.escape(id)}"]`)).filter(Boolean);
}
renderCat();
const legend = () => { $('legend').innerHTML = Object.entries(PORTS).map(([k, p]) => `<span style="--c:${p.color}"><i></i>${esc(tx(p.label))}</span>`).join(''); };
legend();

// Item novo: procura o primeiro espaço livre numa grade (passo 24 px) que não encoste em nenhum card,
// inclusive os fixos do local. Varre a faixa visível na horizontal e desce linha a linha a partir do topo
// visível (fica à direita dos fixos quando cabe, senão abaixo deles); se passar do fim, a bancada cresce.
const BOARD_W = 2200, BOARD_H = 1500, GAP = 16, STEP = 24;
const boardH = () => Math.max(BOARD_H, ...S.devices.map((d) => d.y + 400));
function fitBoard() { board.style.height = boardH() + 'px'; }
const boxesOf = (skip) => [...board.querySelectorAll('.dev')].filter((el) => el.dataset.uid !== skip)
  .map((el) => [el.offsetLeft, el.offsetTop, el.offsetWidth, el.offsetHeight]);
const fits = (boxes, h) => (x, y) => !boxes.some(([bx, by, bw, bh]) => x < bx + bw + GAP && x + CARD_W + GAP > bx && y < by + bh + GAP && y + h + GAP > by);
function freeSpot(h, skip) {
  const free = fits(boxesOf(skip), h);
  const vw = stage.clientWidth || innerWidth;
  const x0 = Math.max(STEP, Math.floor(stage.scrollLeft / STEP) * STEP);
  const xMax = Math.max(x0, Math.min(BOARD_W - CARD_W - GAP, stage.scrollLeft + vw - CARD_W - GAP));
  const y0 = Math.max(STEP, Math.floor(stage.scrollTop / STEP) * STEP);
  for (let y = y0; ; y += STEP)
    for (let x = x0; x <= xMax; x += STEP) if (free(x, y)) return [x, y];
}
// Item solto num ponto da bancada: fica ali se couber; senão vai para o espaço livre mais próximo
// (anéis de passo STEP em volta do ponto). Se nada couber por perto, cai no freeSpot.
const clampX = (x) => Math.max(0, Math.min(BOARD_W - CARD_W, x));
function nearSpot(x, y, h, skip) {
  x = clampX(Math.round(x)); y = Math.max(0, Math.round(y));
  const free = fits(boxesOf(skip), h);
  if (free(x, y)) return [x, y];
  let best = null, bd = Infinity;
  for (let r = 1; r <= 40 && r * STEP < bd; r++)
    for (let i = -r; i <= r; i++) for (const [dx, dy] of [[i, -r], [i, r], [-r, i], [r, i]]) {
      const cx = x + dx * STEP, cy = y + dy * STEP;
      if (cx < 0 || cx > BOARD_W - CARD_W || cy < 0) continue;
      const dd = Math.hypot(cx - x, cy - y);
      if (dd < bd && free(cx, cy)) { bd = dd; best = [cx, cy]; }
    }
  return best || freeSpot(h, skip);
}
const estH = (type) => {
  const ports = CATALOG[type].ports;
  return 60 + Math.max(1, Math.max(ports.filter((p) => p.dir === 'in').length, ports.filter((p) => p.dir === 'out').length)) * 34;
};
// `at` = [x, y] na bancada (item arrastado do catálogo); sem `at`, procura o primeiro espaço livre visível.
function addDevice(type, at) {
  const d = { uid: `${type}#${++S.seq}`, type };
  [d.x, d.y] = at ? nearSpot(at[0], at[1], estH(type)) : freeSpot(estH(type));
  S.devices.push(d);
  assemblyTimer.start();
  clearTest(); render();
  // Confere com a altura real do card (aviso de energia, nomes longos) e reposiciona se encostou em outro.
  const el = board.querySelector(`.dev[data-uid="${CSS.escape(d.uid)}"]`);
  if (el) {
    const clash = [...board.querySelectorAll('.dev')].some((o) => o !== el && d.x < o.offsetLeft + o.offsetWidth + GAP && d.x + el.offsetWidth + GAP > o.offsetLeft && d.y < o.offsetTop + o.offsetHeight + GAP && d.y + el.offsetHeight + GAP > o.offsetTop);
    if (clash) {
      const [x, y] = at ? nearSpot(d.x, d.y, el.offsetHeight, d.uid) : freeSpot(el.offsetHeight, d.uid);
      d.x = x; d.y = y; el.style.left = x + 'px'; el.style.top = y + 'px'; fitBoard(); drawWires(); save();
    }
    if (!at && (d.y + el.offsetHeight > stage.scrollTop + stage.clientHeight || d.y < stage.scrollTop))
      stage.scrollTo({ top: Math.max(0, d.y - 24), behavior: 'smooth' });
  }
  toast(t('bench.added', { name: tx(CATALOG[type].name) }));
}
function removeDevice(uid) {
  const d = S.devices.find((d) => d.uid === uid), cab = S.cables.filter((c) => c.from.uid === uid || c.to.uid === uid);
  S.devices = S.devices.filter((x) => x !== d); S.cables = S.cables.filter((c) => !cab.includes(c));
  clearTest(); render();
  toast(t('bench.removed', { name: tx(CATALOG[d.type].name) }), t('act.undo'), () => { S.devices.push(d); S.cables.push(...cab); render(); });
}

/* ---------- render ---------- */
let lastEval = null;
// Monitoração de fone: texto e dica de um destino (fone com cabo, receptor IEM ou fone sem cabo).
const monText = (m) => {
  if (m.state === 'unplugged') return t(m.kind === 'wireless' ? 'mon.unpluggedWireless' : 'mon.unplugged');
  if (m.state === 'off') {
    if (m.off === 'device') return t('mon.off', { name: tx(m.device) });
    return m.source ? t('mon.off', { name: tx(m.source.name) }) : t('mon.offNoSource');
  }
  const name = tx(m.source.name);
  if (m.state === 'nosignal') return t('mon.nosignal', { name });
  return t(m.kind === 'wireless' ? 'mon.wireless' : 'mon.live', { name });
};
const monTip = (m) => {
  if (m.state === 'unplugged') return t(m.kind === 'wireless' ? 'mon.unpluggedWirelessTip' : 'mon.unpluggedTip');
  if (m.state === 'off') return t('mon.offTip');
  if (m.state === 'nosignal') return t('mon.nosignalTip');
  return t('mon.liveTip', { name: tx(m.source.name), port: m.source.port ? tx(m.source.port.label) : '' });
};
// Marca as duas pontas do cabo de fone: a saída Phones que alimenta e a entrada do próprio fone.
function monMarks(mon) {
  const marks = new Map();
  for (const [uid, m] of mon) {
    // Só o cabo de fone tem porta de fone nas duas pontas. No IEM/IFB o rádio não é porta de fone.
    if (m.kind !== 'cable' || !m.port) continue;
    marks.set(`${uid}|${m.port.id}`, m);
    if (m.source?.port) marks.set(`${m.source.uid}|${m.source.port.id}`, m);
  }
  return marks;
}
function portHtml(d, p, conn, mark) {
  const pt = PORTS[p.type];
  const mon = mark ? ` ${mark.state === 'live' ? 'mon-live' : mark.state === 'unplugged' ? 'mon-unplugged' : 'mon-silent'}` : '';
  // A mesma marca vale para as duas pontas: na saída Phones falamos da saída; na entrada, do fone.
  const src = mark?.source?.uid === d.uid && mark.source.port?.id === p.id;
  const key = mark?.state === 'live' ? (src ? 'mon.portOutLive' : 'mon.portLive')
    : mark?.state === 'unplugged' ? 'mon.unplugged'
    : (src ? 'mon.portOutSilent' : 'mon.portSilent');
  const status = mark ? t('mon.portTitle', { status: t(key) }) : '';
  return `<div class="port ${p.dir}${conn.has(p.id) ? ' on' : ''}${mon}" tabindex="0" data-uid="${esc(d.uid)}" data-port="${p.id}" data-type="${p.type}" data-dir="${p.dir}" style="--c:${pt.color}" title="${esc(tx(pt.cable) + ': ' + tx(pt.desc) + (status ? ' — ' + status : ''))}"><i></i><span>${esc(tx(p.label))}</span></div>`;
}
function render() {
<<<<<<< HEAD
  const ev = (sandboxMode ? evaluateSandbox(CATALOG, S) : evaluate(CATALOG, S, P)); lastEval = ev;
=======
  const ev = evaluate(CATALOG, S, P); lastEval = ev;
  const mon = monitorState(CATALOG, S, ev.active), marks = monMarks(mon);
>>>>>>> eddy/pr-audio-monitoring
  board.querySelectorAll('.dev').forEach((el) => el.remove());
  const frag = document.createDocumentFragment();
  for (const d of S.devices) {
    const e = CATALOG[d.type], conn = new Set(S.cables.flatMap((c) => [c.from.uid === d.uid ? c.from.port : null, c.to.uid === d.uid ? c.to.port : null]));
    const miss = ev.active.get(d.uid) ? [] : missing(CATALOG, S, d.uid, ev.active);
    const m = mon.get(d.uid);
    const el = document.createElement('div');
    el.className = `dev${e.fixed ? ' fixed' : ''}${miss.length ? ' off' : ''}`;
    el.dataset.uid = d.uid; el.style.left = d.x + 'px'; el.style.top = d.y + 'px';
<<<<<<< HEAD
    const ins = e.ports.filter((p) => p.dir === 'in').map((p) => portHtml(d, p, conn)).join('');
    const outs = e.ports.filter((p) => p.dir === 'out').map((p) => portHtml(d, p, conn)).join('');
    el.innerHTML = `<div class="hd">${art(e, 34)}<b>${esc(tx(e.name))}</b><button class="trace" data-trace="${esc(d.uid)}" aria-label="${esc(t('bench.trace'))}" title="${esc(t('bench.trace'))}">↗</button><button class="info" data-inspect="${esc(d.uid)}" aria-label="${esc(t('bench.inspect'))}" title="${esc(t('bench.inspect'))}">i</button>${e.fixed ? '' : `<button class="x" aria-label="${esc(t('bench.removeName', { name: tx(e.name) }))}" title="${esc(t('bench.remove'))}">×</button>`}</div>`
=======
    const ins = e.ports.filter((p) => p.dir === 'in').map((p) => portHtml(d, p, conn, marks.get(`${d.uid}|${p.id}`))).join('');
    const outs = e.ports.filter((p) => p.dir === 'out').map((p) => portHtml(d, p, conn, marks.get(`${d.uid}|${p.id}`))).join('');
    el.innerHTML = `<div class="hd">${art(e, 34)}<b>${esc(tx(e.name))}</b>${e.fixed ? '' : `<button class="x" aria-label="${esc(t('bench.removeName', { name: tx(e.name) }))}" title="${esc(t('bench.remove'))}">×</button>`}</div>`
>>>>>>> eddy/pr-audio-monitoring
      + (miss.length ? `<div class="warn">${esc(miss.map(engMsg).join(' · '))}</div>` : '')
      + (m ? `<div class="mon ${m.state}" title="${esc(monTip(m))}"><i></i><span>${esc(monText(m))}</span></div>` : '')
      + (e.ports.length ? `<div class="ports"><div class="col">${ins}</div><div class="col">${outs}</div></div>` : `<div class="note">${esc(tx(e.desc))}</div>`);
    frag.append(el);
  }
  board.append(frag); fitBoard();
  applyHint();
  drawWires(); panel(ev, mon); save();
}
function dotPos(uid, port) {
  const el = board.querySelector(`.port[data-uid="${CSS.escape(uid)}"][data-port="${port}"] i`);
  if (!el) return null;
  const r = el.getBoundingClientRect(), b = board.getBoundingClientRect();
  return [r.left - b.left + r.width / 2, r.top - b.top + r.height / 2];
}
const curve = ([x1, y1], [x2, y2]) => { const dx = Math.max(50, Math.abs(x2 - x1) / 2); return `M${x1} ${y1}C${x1 + dx} ${y1},${x2 - dx} ${y2},${x2} ${y2}`; };
let flowing = new Set();
// Cabos contornando os cards (route.js): a saída (from) fica na direita do card, a entrada (to) na esquerda.
// Recalcula tudo a cada desenho, menos durante o arrasto de um card (`dragUid`): aí os cabos desse card
// viram curva (fluido) e os outros mantêm a última rota; no fim do arrasto, recalcula.
// Sem rota (caso degenerado), o cabo cai para a curva.
let routes = new Map();
function drawWires(dragUid) {
  const ends = new Map();
  for (const c of S.cables) {
    const a = dotPos(c.from.uid, c.from.port), b = dotPos(c.to.uid, c.to.port);
    if (a && b) ends.set(c.id, [a, b]);
  }
  if (!dragUid) {
    const boxes = [...board.querySelectorAll('.dev')].map((el) => ({ id: el.dataset.uid, x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight }));
    const list = [...ends].map(([id, [a, b]]) => ({ id, a: { x: a[0], y: a[1], side: 'right' }, b: { x: b[0], y: b[1], side: 'left' } }));
    try { routes = routeCables(boxes, list); } catch { routes = new Map(); }
  }
  wiresSvg.innerHTML = S.cables.map((c) => {
    const e = ends.get(c.id);
    if (!e) return '';
    const [a, b] = e, pts = dragUid && (c.from.uid === dragUid || c.to.uid === dragUid) ? null : routes.get(c.id);
    const col = PORTS[c.type].color;
    return `<path d="${pts ? roundedPath(pts) : curve(a, b)}" stroke="${col}" style="color:${col}" class="${c.type === 'rf' ? 'rf' : ''}${flowing.has(c.id) ? ' flow' : ''}" data-cable="${esc(c.id)}"><title>${esc(t('bench.wire', { cable: tx(PORTS[c.type].cable) }))}</title></path>`;
  }).join('');
}
function panel(ev, mon = monitorState(CATALOG, S, ev.active)) {
  const done = ev.reqs.filter((r) => r.ok).length, total = ev.reqs.length;
  $('reqCount').textContent = `${done}/${total}`;
  $('reqBar').firstElementChild.style.width = (total ? (done / total) * 100 : 0) + '%';
  $('reqBar').setAttribute('aria-valuemax', total); $('reqBar').setAttribute('aria-valuenow', done);
  $('reqs').innerHTML = ev.reqs.map((r, i) => `<li data-i="${i}" class="${r.ok ? 'ok' : ''}"><span class="s"></span><span>${esc(tx(r.label))}</span><span class="d">${esc(engMsg(r.detail || ''))}</span></li>`).join('');
  // Monitoração de fone: só aparece quando há fone/receptor na bancada. Fone é destino, nunca fonte.
  const mons = [...mon].map(([uid, m]) => {
    const d = S.devices.find((x) => x.uid === uid);
    return `<li class="${m.state}" title="${esc(monTip(m))}"><i></i><div><b>${esc(tx(CATALOG[d.type].name))}</b> ${esc(monText(m))}<small>${esc(monTip(m))}</small></div></li>`;
  }).join('');
  $('monBox').hidden = !mons;
  if (mons) $('mons').innerHTML = mons;
  const b = bill(CATALOG, S);
  const over = P.budget != null && b.total > P.budget;
  $('tot').innerHTML = esc(money(b.total)) + (P.budget != null ? ` <small>${esc(t('money.of', { v: money(P.budget) }))}</small>` : '');
  $('tot').classList.toggle('over', over);
  const cb = $('costBar');
  cb.hidden = P.budget == null;
  if (P.budget != null) {
    cb.firstElementChild.style.width = Math.min(100, (b.total / P.budget) * 100) + '%';
    cb.classList.toggle('over', over);
    cb.setAttribute('aria-valuemax', P.budget); cb.setAttribute('aria-valuenow', Math.min(b.total, P.budget));
    const pr = P.budget - b.total;
    $('profit').textContent = !b.items ? t('money.empty') : pr >= 0 ? t('money.profit', { v: money(pr) }) : t('money.loss', { v: money(-pr) });
    $('profit').classList.toggle('neg', pr < 0);
  } else $('profit').textContent = '';
  mistUI(); cardUI();
  $('totNote').textContent = tn('money.note', b.items, { gear: money(b.gear), cables: money(b.cableCost) });
  const rows = Object.entries(b.cables);
  $('cables').innerHTML = rows.length ? rows.map(([k, n]) => `<li><span>${esc(tx(PORTS[k].cable))}</span><b>${num(n)}×</b></li>`).join('') : `<li><span style="color:var(--mute)">${esc(t('side.noCables'))}</span></li>`;
  railSummary(done, total, b.total, over);
}
// Resumo do checklist recolhido: trilho vertical (desktop) e texto no botão (celular).
function railSummary(done, total, cost, over) {
  const n0 = (n) => num(Math.abs(n));
  const pct = total ? (done / total) * 100 : 0, hasBudget = P.budget != null;
  $('railSide').innerHTML = `<div class="rs${total && done === total ? ' done' : ''}"><b>${esc(`${done}/${total}`)}</b><small>${esc(t('rail.items'))}</small></div>`
    + `<span class="vbar"><i style="height:${pct}%"></i></span>`
    + `<div class="rs${over ? ' over' : ''}"><small>$</small><b>${esc(n0(cost))}</b>${hasBudget ? `<small>${esc(t('money.of', { v: n0(P.budget) }))}</small>` : ''}</div>`
    + (hasBudget ? `<span class="vbar${over ? ' over' : ''}"><i style="height:${Math.min(100, (cost / P.budget) * 100)}%"></i></span>` : '')
    + `<span class="vt">${esc(t('rail.checklist'))}</span>`;
  $('tSideSum').innerHTML = `${esc(`${done}/${total}`)} · <span class="${over ? 'over' : ''}">${esc(money(cost))}</span>`;
  const sum = t(hasBudget ? 'side.sum.budget' : 'side.sum', { done, total, cost: money(cost), budget: hasBudget ? money(P.budget) : '' });
  sideSum = over ? t('side.sum.over', { sum }) : sum;
  labelPane('side');
}

/* ---------- erros de conexão: contador e histórico dos encaixes recusados ---------- */
const tolerance = () => P.stars?.mistakes ?? 0;
const mistCount = (n, tol) => tn('mist.count', tol, { m: num(n) });
// Lista do histórico (mais recente primeiro). Bancadas antigas podem ter erros contados sem detalhe.
function mistList() {
  const log = S.mistakeLog || [], n = S.mistakes || 0;
  const items = log.slice().reverse().map((m) => `<li><b>${esc(dataText(m.from.name))} (${esc(dataText(m.from.port))}) → ${esc(dataText(m.to.name))} (${esc(dataText(m.to.port))})</b>${esc(engMsg(m.msg))}</li>`).join('');
  const extra = n > log.length ? `<p class="mlog-note">${esc(tn('mist.older', n - log.length))}</p>` : '';
  return (items ? `<ul class="mlog">${items}</ul>` : '') + extra;
}
let mistOpen = false;
function mistUI() {
  const n = S.mistakes || 0, tol = tolerance(), b = $('mist');
  b.textContent = mistCount(n, tol);
  b.classList.toggle('over', n > tol);
  b.setAttribute('aria-expanded', String(mistOpen));
  b.title = t(n ? 'mist.see' : 'mist.none.title');
  $('mistLog').hidden = !mistOpen;
  if (mistOpen) $('mistLog').innerHTML = (n ? mistList() : `<p class="mlog-note">${esc(t('mist.none'))}</p>`)
    + (n ? `<p class="mlog-note">${esc(t('mist.why'))}</p>` : '');
}
$('mist').onclick = () => { mistOpen = !mistOpen; mistUI(); };
function logMistake(a, b, msg) {
  const side = (r) => {
    const d = S.devices.find((x) => x.uid === r.uid), e = d && CATALOG[d.type];
    return { name: e?.name || r.uid, port: e?.ports.find((p) => p.id === r.port)?.label || r.port };
  };
  S.mistakes = (S.mistakes || 0) + 1;
  S.mistakeLog = [...(S.mistakeLog || []), { from: side(a), to: side(b), msg }].slice(-20);
  save(); mistUI();
}

/* ---------- cartas de ajuda ---------- */
function cardUI() {
  const n = cardsOf(C), b = $('bCard');
  b.querySelector('.ic').innerHTML = icon('helpCard', 20);
  $('bCardLbl').textContent = t('card.useN', { n: num(n) });
  b.setAttribute('aria-disabled', String(n <= 0));
  $('cardNote').textContent = t(n > 0 ? 'card.note' : 'card.none');
}
$('bCard').onclick = () => useHelpCard();
// Destaque temporário do problema. Sobrevive a um render() enquanto não expira.
const HINT_MS = 4200;
let hint = null, hintTimer = 0;
const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
function applyHint() {
  if (!hint || Date.now() > hint.until) return;
  if (hint.uid) {
    board.querySelector(`.dev[data-uid="${CSS.escape(hint.uid)}"]`)?.classList.add('hint');
    if (hint.port) board.querySelector(`.port[data-uid="${CSS.escape(hint.uid)}"][data-port="${CSS.escape(hint.port)}"]`)?.classList.add('hint');
  }
  if (hint.req != null) $('reqs').querySelector(`li[data-i="${hint.req}"]`)?.classList.add('hint');
}
function clearHint() {
  hint = null; clearTimeout(hintTimer);
  document.querySelectorAll('.hint').forEach((el) => el.classList.remove('hint'));
}
function setHint(h) {
  clearHint();
  hint = { ...h, until: Date.now() + HINT_MS };
  hintTimer = setTimeout(clearHint, HINT_MS);
}
const openPane = (k) => { if (!L[k]) togglePane(k); };
// Gasta 1 carta (se houver problema) e aponta o primeiro problema: equipamento na bancada, requisito/catálogo ou custo.
function useHelpCard() {
  if (cardsOf(C) <= 0) { toast(t('card.none')); return; }
  const p = findProblem(CATALOG, S, P);
  $('result').classList.remove('show');
  if (!p) { toast(t('card.allGood')); return; }
  const r = useCard(C);
  if (!r.ok) { toast(t('card.none')); return; }
  C = r.career; saveCareer(); careerBtn(); cardUI();
  const left = cardsOf(C), tail = left === 0 ? t('card.last') : tn('card.left', left);
  const dot = (s) => /[.!?]$/.test(s) ? s : s + '.';
  // 'inactive' traz só o motivo ("Sem energia"): o nome do equipamento vem na frente.
  const pd = p.uid && S.devices.find((x) => x.uid === p.uid);
  // 'budget': valores formatados na moeda do jogo (o motor manda números crus).
  const cost = bill(CATALOG, S).total;
  const msg = dot(p.kind === 'inactive' && pd ? `${tx(CATALOG[pd.type].name)}: ${engMsg(p.msg)}`
    : p.kind === 'budget' && P.budget != null && cost > P.budget ? t('card.overBudget', { cost: money(cost), budget: money(P.budget) })
    : engMsg(p.msg));
  const behavior = reduceMotion() ? 'auto' : 'smooth';
  const ev = (sandboxMode ? evaluateSandbox(CATALOG, S) : evaluate(CATALOG, S, P));
  const reqIdx = ev.reqs.findIndex((q) => !q.ok && p.msg?.startsWith(`${q.label ?? q.id}:`));
  if (p.kind === 'inactive' || p.kind === 'signal') {
    setHint({ uid: p.uid, port: p.port, req: reqIdx >= 0 ? reqIdx : null }); applyHint();
    const d = S.devices.find((x) => x.uid === p.uid), el = board.querySelector(`.dev[data-uid="${CSS.escape(p.uid)}"]`);
    if (d && el) {
      stage.scrollTo({ left: Math.max(0, d.x - Math.max(0, (stage.clientWidth - el.offsetWidth) / 2)), top: Math.max(0, d.y - Math.max(16, (stage.clientHeight - el.offsetHeight) / 3)), behavior });
      // Celular: a bancada fica no fluxo da página; traz a bancada para a tela.
      const sr = stage.getBoundingClientRect();
      if (sr.top < 0 || sr.bottom > innerHeight) stage.scrollIntoView({ block: 'nearest', behavior });
      const port = p.port && board.querySelector(`.port[data-uid="${CSS.escape(p.uid)}"][data-port="${CSS.escape(p.port)}"]`);
      if (port) port.focus({ preventScroll: true }); else { el.tabIndex = -1; el.focus({ preventScroll: true }); }
    }
  } else if (p.kind === 'missing') {
    openPane('side'); openPane('cat');
    setHint({ req: reqIdx >= 0 ? reqIdx : null }); applyHint();
    const items = p.role ? revealCat(EQUIPMENT.filter((e) => e.roles.includes(p.role)).map((e) => e.id)) : [];
    items.forEach((b) => b.classList.add('hint'));
    if (items[0]) { items[0].scrollIntoView({ block: 'nearest', inline: 'nearest', behavior }); items[0].focus({ preventScroll: true }); }
    else $('reqs').querySelector('li.hint')?.scrollIntoView({ block: 'nearest', behavior });
  } else if (p.kind === 'budget') {
    openPane('side');
    setHint({}); $('money').classList.add('hint');
    $('money').scrollIntoView({ block: 'nearest', behavior });
  }
  toast(t('card.toast', { msg, tail }), t('act.gotIt'), null, false, 9000);
}

/* ---------- painéis recolhíveis (catálogo e checklist) ---------- */
const LAYOUT_KEY = 'onair-layout-v1';
let L = { cat: true, side: true }, sideSum = '';
try { const raw = JSON.parse(localStorage.getItem(LAYOUT_KEY)); if (raw && typeof raw === 'object') L = { cat: raw.cat !== false, side: raw.side !== false }; } catch {}
const PANES = {
  cat: { btn: $('tCat'), body: $('catBody'), rail: $('railCat'), key: '[' },
  side: { btn: $('tSide'), body: $('sideBody'), rail: $('railSide'), key: ']' }
};
function labelPane(k) {
  const p = PANES[k], open = L[k], label = t(`pane.${open ? 'hide' : 'show'}.${k}`);
  p.btn.setAttribute('aria-expanded', String(open));
  p.btn.setAttribute('aria-label', !open && k === 'side' && sideSum ? t('pane.withSum', { label, sum: sideSum }) : label);
  p.btn.title = t('pane.shortcut', { label, key: p.key });
  p.btn.querySelector('.lbl').textContent = label;
  p.btn.querySelector('.ic').innerHTML = icon(open ? 'panelClose' : 'panelOpen', 22);
}
function syncPane(k) {
  document.documentElement.classList.toggle(`${k}-off`, !L[k]);
  PANES[k].body.inert = !L[k];
  labelPane(k);
}
function togglePane(k) {
  const p = PANES[k];
  L[k] = !L[k];
  if (!L[k] && p.body.contains(document.activeElement)) p.btn.focus();
  const w0 = stage.clientWidth, s0 = stage.scrollLeft;
  syncPane(k);
  if (k === 'side') followRightEdge(w0, s0);
  try { localStorage.setItem(LAYOUT_KEY, JSON.stringify(L)); } catch {}
  redrawSoon();
}
// O painel direito muda a largura do palco pela direita: rola junto (frame a frame durante a
// transição) para a bancada acompanhar a borda direita, como acontece com o painel esquerdo.
// O palco encolhe exatamente o que a rolagem precisa avançar, então sempre há espaço para rolar;
// ao fechar, a rolagem volta (limitada a 0, e aí o palco cresce e nada fica escondido).
let edgeRaf = 0;
function followRightEdge(w0, s0) {
  cancelAnimationFrame(edgeRaf);
  if (getComputedStyle(document.querySelector('.wrap')).gridTemplateColumns.split(' ').length < 3) return; // layout em coluna (celular)
  const t0 = performance.now();
  const step = () => {
    stage.scrollLeft = s0 + (w0 - stage.clientWidth);
    if (performance.now() - t0 < 450) edgeRaf = requestAnimationFrame(step);
  };
  step();
}
// Cabos dependem da posição das portas: redesenha quando a bancada muda de tamanho.
let rafWires = 0;
const redrawSoon = () => { if (!rafWires) rafWires = requestAnimationFrame(() => { rafWires = 0; drawWires(); }); };
for (const k of Object.keys(PANES)) {
  PANES[k].btn.addEventListener('click', () => togglePane(k));
  PANES[k].rail.addEventListener('click', () => { if (!L[k]) togglePane(k); });
  syncPane(k);
}
document.querySelector('.wrap').addEventListener('transitionend', (e) => { if (e.propertyName === 'grid-template-columns') drawWires(); });
if ('ResizeObserver' in window) new ResizeObserver(redrawSoon).observe(stage);
addEventListener('keydown', (e) => {
  if ((e.key !== '[' && e.key !== ']') || e.ctrlKey || e.metaKey || e.altKey) return;
  const tg = e.target;
  if (tg?.closest?.('input,select,textarea') || tg?.isContentEditable || document.querySelector('.modal.show')) return;
  e.preventDefault(); togglePane(e.key === '[' ? 'cat' : 'side');
});

/* ---------- interações: arrastar card, ligar cabos ---------- */
let drag = null, wire = null, pending = null;
const portRef = (el) => ({ uid: el.dataset.uid, port: el.dataset.port, type: el.dataset.type, dir: el.dataset.dir });
const used = (ref) => S.cables.some((c) => (c.from.uid === ref.uid && c.from.port === ref.port) || (c.to.uid === ref.uid && c.to.port === ref.port));
function markCompat(ref) {
  board.querySelectorAll('.port').forEach((p) => {
    const r = portRef(p);
    p.classList.toggle('compat', !!ref && r.uid !== ref.uid && r.type === ref.type && r.dir !== ref.dir && !used(r));
    p.classList.toggle('sel', !!ref && r.uid === ref.uid && r.port === ref.port);
  });
}
function tryConnect(a, b) {
  hidePendingToast();
  const r = canConnect(CATALOG, S, a, b);
  if (!r.ok) {
    // Só conta como erro o encaixe errado de lógica (tipo ou direção). Porta ocupada ou clique no mesmo equipamento é só aviso.
    if (r.reason === 'type' || r.reason === 'dir') logMistake(a, b, r.msg);
    toast(engMsg(r.msg), null, null, true); return;
  }
  S.cables.push(r.cable); clearTest(); render();
}
board.addEventListener('pointerdown', (e) => {
  const x = e.target.closest('.x');
  if (x) return;
  const port = e.target.closest('.port');
  if (port) {
    e.preventDefault();
    const ref = portRef(port);
    if (pending && !(pending.uid === ref.uid && pending.port === ref.port)) { const p = pending; pending = null; markCompat(null); tryConnect(p, ref); return; }
    const start = dotPos(ref.uid, ref.port);
    wire = { ref, start, sx: e.clientX, sy: e.clientY, moved: false };
    markCompat(ref);
    return;
  }
  const hd = e.target.closest('.hd');
  if (hd) {
    e.preventDefault();
    const el = hd.parentElement, d = S.devices.find((d) => d.uid === el.dataset.uid);
    drag = { el, d, ox: e.clientX - d.x, oy: e.clientY - d.y };
    el.style.zIndex = 3; hd.style.cursor = 'grabbing';
    return;
  }
  if (pending && !e.target.closest('path')) { pending = null; markCompat(null); hidePendingToast(); }
});
addEventListener('pointermove', (e) => {
  if (drag) {
    drag.d.x = Math.max(0, Math.min(2000, Math.round((e.clientX - drag.ox) / 20) * 20)); drag.d.y = Math.max(0, Math.min(board.offsetHeight - 80, Math.round((e.clientY - drag.oy) / 20) * 20));
    drag.el.style.left = drag.d.x + 'px'; drag.el.style.top = drag.d.y + 'px'; drawWires(drag.d.uid);
    if (globalThis.onairMagneticGuides) { const s = globalThis.onairMagneticGuides.snap(drag.d, drag.el, e); drag.d.x = s.x; drag.d.y = s.y; drag.el.style.left = s.x + 'px'; drag.el.style.top = s.y + 'px'; globalThis.onairMagneticGuides.draw(s.guides); }
  } else if (wire) {
    if (Math.hypot(e.clientX - wire.sx, e.clientY - wire.sy) > 6) wire.moved = true;
    const b = board.getBoundingClientRect(), end = [e.clientX - b.left, e.clientY - b.top];
    const [a, z] = wire.ref.dir === 'out' ? [wire.start, end] : [end, wire.start];
    tempSvg.innerHTML = `<path d="${curve(a, z)}" fill="none" stroke="${PORTS[wire.ref.type].color}" stroke-width="4" stroke-dasharray="8 6" stroke-linecap="round"/>`;
  }
});
function endDrag() { if (!drag) return; drag.el.style.zIndex = ''; drag.el.querySelector('.hd').style.cursor = ''; drag = null; drawWires(); save(); }
// O navegador cancelou o ponteiro (drag nativo, gesto do sistema, janela perdeu o foco): encerra arrasto e cabo sem ligar nada.
function cancelPointer() {
  endDrag(); endCatDrag(false);
  if (wire) { wire = null; tempSvg.innerHTML = ''; if (!pending) markCompat(null); }
}
addEventListener('pointercancel', cancelPointer);
addEventListener('blur', cancelPointer);
addEventListener('dragstart', (e) => { if (e.target.closest?.('#board')) e.preventDefault(); });
addEventListener('pointerup', (e) => {
  if (drag) { endDrag(); return; }
  if (!wire) return;
  const w = wire; wire = null; tempSvg.innerHTML = '';
  const target = document.elementFromPoint(e.clientX, e.clientY)?.closest('.port');
  if (target && !(target.dataset.uid === w.ref.uid && target.dataset.port === w.ref.port)) { markCompat(null); tryConnect(w.ref, portRef(target)); }
  else if (!w.moved) { pending = w.ref; markCompat(w.ref); toast(t('bench.portSelected', { port: tx(PORTS[w.ref.type].label) })); tPending = true; }
  else markCompat(null);
});
// Cabos se cruzam no desenho: o clique no SVG pega o que está por cima. Para desempatar,
// mede a distância do ponteiro ao traço de cada cabo (cablehit.js); o CTM do SVG cuida
// de zoom/rolagem e o mesmo clique atende mouse e toque. Sem medição, vale o alvo do clique.
function cableUnder(x, y, fallback) {
  const paths = [...wiresSvg.querySelectorAll('path[data-cable]')];
  return nearestPath(paths, x, y, board.getBoundingClientRect(), 24) || fallback || null;
}
board.addEventListener('click', (e) => {
  const tr = e.target.closest('[data-trace]');
  if (tr) { openSignalTrace({ uid: tr.dataset.trace, state: S }); return; }
  const info = e.target.closest('[data-inspect]');
  if (info) { openInspector({ uid: info.dataset.inspect }); return; }
  const x = e.target.closest('.x');
  if (x) { removeDevice(x.closest('.dev').dataset.uid); return; }
  const hit = e.target.closest('path[data-cable]');
  if (!hit) return;
  const p = cableUnder(e.clientX, e.clientY, hit);
  const c = S.cables.find((c) => c.id === p.dataset.cable);
  S.cables = S.cables.filter((k) => k !== c); clearTest(); render();
  toast(t('bench.cableRemoved', { cable: tx(PORTS[c.type].cable) }), t('act.undo'), () => { S.cables.push(c); render(); });
});
board.addEventListener('keydown', (e) => {
  const port = e.target.closest('.port');
  if (port && (e.key === 'Enter' || e.key === ' ')) {
    e.preventDefault(); const ref = portRef(port);
    if (pending) { const p = pending; pending = null; markCompat(null); hidePendingToast(); if (!(p.uid === ref.uid && p.port === ref.port)) tryConnect(p, ref); }
    else { pending = ref; markCompat(ref); }
  }
  if (e.key === 'Escape') { pending = null; markCompat(null); hidePendingToast(); }
});

/* ---------- arrastar do catálogo para a bancada ---------- */
addEventListener('onair:groups:apply', (e) => {
  const mutate = e.detail?.mutate;
  if (typeof mutate !== 'function') return;
  const selected = [...board.querySelectorAll('.dev.sel')].map((el) => el.dataset.uid);
  mutate(S);
  fitBoard(); clearTest(); render(); drawWires(); save();
  board.querySelectorAll('.dev').forEach((el) => el.classList.toggle('sel', selected.includes(el.dataset.uid)));
  globalThis.onairBoardGroups?.refresh();
});
// Pointer Events (sem drag nativo). Mouse e caneta: arrasta depois de mover alguns px. Toque: só depois de segurar
// HOLD_MS parado, para não brigar com a rolagem do catálogo. Fantasma segue o ponteiro; o contorno na bancada mostra
// onde o card vai cair (canto superior esquerdo sob o ponteiro, empurrado para o espaço livre mais próximo).
// Soltar fora da bancada (ou Esc) cancela. Clique/toque simples e Enter/Espaço continuam adicionando no espaço livre.
const HOLD_MS = 250, DRAG_PX = 6, SCROLL_PX = 10;
let cdrag = null, eatClick = false;
const catEl = $('cat');
catEl.addEventListener('pointerdown', (e) => {
  const it = e.target.closest('[data-add]');
  if (!it || e.button > 0 || cdrag) return;
  cdrag = { type: it.dataset.add, id: e.pointerId, sx: e.clientX, sy: e.clientY, x: e.clientX, y: e.clientY, touch: e.pointerType === 'touch', live: false, timer: 0, spot: null };
  if (cdrag.touch) cdrag.timer = setTimeout(() => { if (cdrag && !cdrag.live) startCatDrag(); }, HOLD_MS);
});
// Durante o arrasto por toque, o dedo não rola a página nem o catálogo.
catEl.addEventListener('touchmove', (e) => { if (cdrag?.live) e.preventDefault(); }, { passive: false });
catEl.addEventListener('contextmenu', (e) => { if (cdrag) e.preventDefault(); });
function startCatDrag() {
  const e = CATALOG[cdrag.type];
  cdrag.live = true;
  const g = document.createElement('div');
  g.className = 'dev ghost'; g.setAttribute('aria-hidden', 'true');
  g.innerHTML = `<div class="hd">${art(e, 34)}<b>${esc(tx(e.name))}</b></div>`;
  const o = document.createElement('div');
  o.className = 'drop'; o.hidden = true; o.style.height = estH(cdrag.type) + 'px';
  document.body.append(g); board.append(o);
  cdrag.ghost = g; cdrag.outline = o;
  document.documentElement.classList.add('cat-dragging');
  moveCatDrag(cdrag.x, cdrag.y);
}
function overStage(x, y) {
  const r = stage.getBoundingClientRect();
  if (x < r.left || x > r.right || y < r.top || y > r.bottom) return false;
  return !!document.elementFromPoint(x, y)?.closest('#stage');
}
function moveCatDrag(x, y) {
  const c = cdrag;
  c.ghost.style.transform = `translate(${x}px,${y}px)`;
  if (!overStage(x, y)) { c.spot = null; c.outline.hidden = true; return; }
  const b = board.getBoundingClientRect();
  c.spot = nearSpot(x - b.left, y - b.top, estH(c.type));
  c.outline.hidden = false;
  c.outline.style.left = c.spot[0] + 'px'; c.outline.style.top = c.spot[1] + 'px';
}
function endCatDrag(drop) {
  const c = cdrag;
  if (!c) return;
  cdrag = null; clearTimeout(c.timer);
  if (!c.live) return;
  c.ghost.remove(); c.outline.remove();
  document.documentElement.classList.remove('cat-dragging');
  // O clique que vem logo depois do arrasto não adiciona outro item.
  eatClick = true; setTimeout(() => { eatClick = false; }, 0);
  if (drop && c.spot) {
    const b = board.getBoundingClientRect();
    addDevice(c.type, [clampX(c.x - b.left), Math.max(0, c.y - b.top)]);
  }
}
addEventListener('pointermove', (e) => {
  const c = cdrag;
  if (!c || e.pointerId !== c.id) return;
  c.x = e.clientX; c.y = e.clientY;
  const dist = Math.hypot(c.x - c.sx, c.y - c.sy);
  if (!c.live) {
    if (c.touch) { if (dist > SCROLL_PX) endCatDrag(false); } // mexeu antes de segurar: é rolagem
    else if (dist > DRAG_PX) startCatDrag();
    return;
  }
  e.preventDefault();
  moveCatDrag(c.x, c.y);
});
addEventListener('pointerup', (e) => { if (cdrag && e.pointerId === cdrag.id) endCatDrag(true); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && cdrag?.live) { e.stopImmediatePropagation(); endCatDrag(false); } }, true);

/* ---------- toast ---------- */
let tTimer = 0, tPending = false;
// Fecha o aviso "porta selecionada" quando a seleção termina (ligou, cancelou ou trocou de aviso).
// Abre um modal/painel e some com o aviso da tela (no celular ele cobriria os botões do rodapé).
function hideToast() { clearTimeout(tTimer); $('toast').classList.remove('show'); tPending = false; }
// WCAG 2.2: foco preso no diálogo aberto.
function showModal(id) {
  hideToast();
  const el = $(id);
  if (!el) return;
  el.classList.add('show');
  focusables(el)[0]?.focus({ preventScroll: true });
  if (el._trapKey) el.removeEventListener('keydown', el._trapKey);
  el._trapKey = (event) => {
    if (!el.classList.contains('show')) {
      el.removeEventListener('keydown', el._trapKey); el._trapKey = null; return;
    }
    trapTab(el, event);
  };
  el.addEventListener('keydown', el._trapKey);
}
function closeBrief() {
  if (!$('brief').classList.contains('show')) return;
  $('brief').classList.remove('show');
  $('bFases').focus({ preventScroll: true });
}
function hidePendingToast() { if (tPending) { clearTimeout(tTimer); $('toast').classList.remove('show'); tPending = false; } }
function toast(msg, action, fn, isErr, ms) {
  tPending = false;
  $('tMsg').textContent = msg; $('toast').classList.toggle('err', !!isErr);
  const b = $('tAct'); b.style.display = action ? '' : 'none'; b.textContent = action || '';
  b.onclick = () => { fn && fn(); $('toast').classList.remove('show'); };
  $('toast').classList.add('show'); clearTimeout(tTimer);
  tTimer = setTimeout(() => $('toast').classList.remove('show'), ms || (action ? 5000 : 3200));
}

/* ---------- briefing ---------- */
// Verba e tolerância da dificuldade atual (atualiza sem redesenhar o briefing quando troca a dificuldade).
const tolPhrase = (n) => n === 0 ? t('brief.tol.zero') : tn('brief.tol', n);
function verbaHtml() {
  const d = diffDef(D);
  return (P.budget != null ? `<b>${esc(t('brief.budget', { v: money(P.budget) }))}</b><span>${esc(t('brief.profit'))}</span>` : '')
    + `<span class="vd">${esc(t('diff.label'))} <span class="dtag" data-d="${esc(d.id)}">${esc(tx(d.name))}</span> · ${esc(t('brief.star3', { tol: tolPhrase(tolerance()) }))}</span>`;
}
// Seletor de dificuldade (rádios): nome e resumo de cada perfil. Trocar não mexe na bancada.
function diffHtml() {
  return `<fieldset class="diff" id="diffSel"><legend>${esc(t('diff.label'))}</legend>
    <p class="dnote">${esc(t('diff.note'))}</p>
    <div class="dopts">${DIFFICULTIES.map((d) => `<label class="dopt"><input type="radio" name="diff" value="${esc(d.id)}"${d.id === D ? ' checked' : ''} aria-describedby="ds-${esc(d.id)}"><span><b>${esc(tx(d.name))}</b><small id="ds-${esc(d.id)}">${esc(tx(d.summary))}</small></span></label>`).join('')}</div></fieldset>`;
}
function setDifficulty(id) {
  if (!DIFF_IDS.includes(id) || id === D) return;
  D = id; applyD(); save();
  phaseHeader(); render();
  if ($('briefVerba')) $('briefVerba').innerHTML = verbaHtml();
}
function openBrief(focusDiff) {
  const sc = $('briefBody').scrollTop;
  $('briefBody').innerHTML = `<div class="mhd"><p class="cl">${esc(tx(F.client))}</p><h2 id="bT">${esc(tx(F.title))}</h2></div>
  <div class="verba" id="briefVerba" aria-live="polite">${verbaHtml()}</div>
  <p>${esc(tx(F.summary))}</p>
  <ul class="run">${F.rundown.map(([time, a, b]) => `<li><time>${esc(time)}</time><div><b>${esc(tx(a))}</b><span>${esc(tx(b))}</span></div></li>`).join('')}</ul>
  <ul class="notes">${F.notes.map((n) => `<li>${esc(tx(n))}</li>`).join('')}</ul>
  ${diffHtml()}
  <div class="acts"><button class="btn go" id="bStart">${esc(t(seen ? 'act.back' : 'brief.start'))}</button></div>`;
  if (focusDiff === 'relang') { $('briefBody').scrollTop = sc; bindBrief(); return; }
  showModal('brief'); $('briefBody').scrollTop = 0;
  bindBrief();
  if (focusDiff === true) {
    const r = $('diffSel').querySelector('input:checked');
    $('diffSel').scrollIntoView({ block: 'center' }); r.focus({ preventScroll: true });
  } else $('bStart').focus({ preventScroll: true });
}
function bindBrief() {
  $('diffSel').addEventListener('change', (e) => { if (e.target.name === 'diff') setDifficulty(e.target.value); });
  $('bStart').onclick = () => {
    seen = true; save(); $('brief').classList.remove('show');
    const back = $('bFases'); if (back) back.focus({ preventScroll: true });
  };
}
$('bBrief').onclick = () => openBrief();
$('bDiff').onclick = () => openBrief(true);
$('bReset').onclick = () => {
  const old = S; S = fresh(); clearTest(); render();
  toast(t('bench.cleared'), t('act.undo'), () => { S = old; render(); });
};

/* ---------- teste de transmissão ---------- */
function clearTest() { if (flowing.size) { flowing = new Set(); } board.querySelectorAll('.dev.air, .dev.mon-air').forEach((el) => el.classList.remove('air', 'mon-air')); }
$('bTest').onclick = () => {
<<<<<<< HEAD
  assemblyTimer.stop();
  const ev = (sandboxMode ? evaluateSandbox(CATALOG, S) : evaluate(CATALOG, S, P));
  flowing = new Set(liveCables(S, ev.air).map((c) => c.id));
=======
  const ev = evaluate(CATALOG, S, P), mon = monitorState(CATALOG, S, ev.active);
  flowing = new Set([...liveCables(S, ev.air), ...monitorCables(CATALOG, S, ev.active, mon)].map((c) => c.id));
>>>>>>> eddy/pr-audio-monitoring
  render();
  board.querySelectorAll('.dev').forEach((el) => {
    el.classList.toggle('air', ev.air.has(el.dataset.uid));
    el.classList.toggle('mon-air', mon.get(el.dataset.uid)?.state === 'live');
  });
  const net = S.devices.find((d) => d.type === 'local-internet');
  if (net) stage.scrollTo({ left: Math.max(0, net.x - stage.clientWidth + 260), top: Math.max(0, net.y - 40), behavior: 'smooth' });
  setTimeout(() => showResult(ev), 1400);
};
// Bloco do resultado com os encaixes recusados (recolhível). Aberto quando passou da tolerância.
function mistBlock(open) {
  const n = S.mistakes || 0, tol = tolerance();
  if (!n) return '';
  return `<details class="rmist"${open ? ' open' : ''}><summary class="${n > tol ? 'over' : ''}">${esc(mistCount(n, tol))}</summary>
    <p>${esc(t('mist.why'))}</p>${mistList()}</details>`;
}
// Botão da carta de ajuda no resultado (teste falhou).
function cardBlock() {
  const n = cardsOf(C);
  return `<div class="rcard"><button class="btn cardbtn" id="rCard" aria-disabled="${n <= 0}" aria-describedby="rCardNote">${icon('helpCard', 20)}${esc(t('card.useN', { n: num(n) }))}</button>
    <p id="rCardNote">${esc(t(n > 0 ? 'card.note' : 'card.none'))}</p></div>`;
}
// Profissional (hints === false): resultado sem o texto de dica dos requisitos que falharam.
const hintsOn = () => P.difficulty?.hints !== false;
const resKicker = () => { const d = diffDef(D); return `<p class="cl">${esc(t('res.kicker'))} · <span class="dtag" data-d="${esc(d.id)}">${esc(tx(d.name))}</span></p>`; };
const reportBtn = () => `<button class="btn ghost" id="rReport" aria-haspopup="dialog">${icon('report', 20)}${esc(t('app.report'))}</button>`;
// O resultado é calculado uma vez (carreira, XP, carta) e desenhado por resDraw; trocar o idioma só redesenha.
let resDraw = null;
function showResult(ev) {
  const b = bill(CATALOG, S);
  const n = S.mistakes || 0, tol = tolerance();
  const st = stars(CATALOG, S, P, { refCost: REF?.total, mistakes: n });
  if (st.stars > 0) {
    const before = levelFor(C.xp).level, prevBest = C.phases?.[F.id]?.bestStars || 0;
    const { career, gained } = applyResult(C, F.id, { stars: st.stars, onAir: st.onAir, profit: (F.budget ?? 0) - st.cost }); // carreira conta o lucro pela verba Normal: Fácil não rende mais dinheiro
    C = career; saveCareer(); careerBtn(); cardUI();
    const after = levelFor(C.xp).level;
    const factor = P.stars?.efficiency ?? 1.05;
    const overRef = REF && b.total > REF.total * factor;
    const freed = BRIEFINGS.filter((x) => (x.minLevel ?? 1) > before && (x.minLevel ?? 1) <= after);
    const overMist = n > tol;
    resDraw = () => {
      const effWhy = [];
      if (overRef) effWhy.push(t('res.why.ref', { v: money(b.total - REF.total) }));
      if (overMist) effWhy.push(tn('res.why.mist', n, { tol: num(tol) }));
      const tolText = tol === 0 ? t('res.tol.zero') : tn('res.tol', tol);
      const rows = [
        [true, t('res.row.air'), t('res.row.air.d')],
        [st.withinBudget, t('res.row.budget'), st.withinBudget ? (st.budget != null ? t('res.row.budget.ok', { v: money(st.profit) }) : t('res.row.budget.none')) : t('res.row.budget.over', { v: money(st.cost - st.budget) })],
        [st.stars === 3, t('res.row.lean'), st.stars === 3
          ? t('res.row.lean.ok', { x: n === 0 ? t('res.row.lean.clean') : tn('res.row.lean.tol', tol, { m: num(n) }) })
          : !st.withinBudget ? t('res.row.lean.budgetFirst')
          : effWhy.join(' · ') + (overMist ? '. ' + t('res.retry', { tol: tolText }) : '.')]
      ];
      const parts = [gained.xp > 0 ? t('res.xp', { n: num(gained.xp) }) : '', gained.money > 0 ? `+${money(gained.money)}` : ''].filter(Boolean);
      const cardWon = gained.cards > 0 ? `<div class="gcard">${icon('helpCard', 26)}${esc(t('res.cardWon'))}</div>`
        : st.stars === 3 && prevBest < 3 ? `<p class="gcard max">${esc(t('res.cardMax', { n: MAX_CARDS }))}</p>` : '';
      $('resBody').innerHTML = `<div class="mhd">${resKicker()}<h2 id="rT" class="big">${esc(t('res.onair'))}</h2></div>
      ${starRow(st.stars, 56)}
      <ul class="why">${rows.map(([ok, ti, d]) => `<li class="${ok ? 'ok' : ''}">${ok ? icon('check', 22) : starIcon(false, 22)}<div><b>${esc(ti)}</b><span>${esc(d)}</span></div></li>`).join('')}</ul>
      ${mistBlock(overMist)}
      ${after > before ? `<div class="lvlup">${esc(t('res.levelUp', { n: after }))}</div>` : ''}
      ${freed.length ? `<p><b>${esc(t('res.unlocked'))}</b> ${esc(freed.map((x) => tx(x.title)).join(', '))}</p>` : ''}
      ${parts.length ? `<div class="gain">${esc(parts.join(' · '))}</div>` : (cardWon ? '' : `<p class="gain none">${esc(t('res.nothing'))}</p>`)}
      ${cardWon}
      <div class="cmp"><div><span>${esc(t('res.yours'))}</span><b>${esc(money(b.total))}</b><span>${esc(tn('cat.items', b.items))}</span></div>${REF ? `<div><span>${esc(t('res.ref'))}</span><b>${esc(money(REF.total))}</b><span>${esc(tn('cat.items', REF.items))}</span></div>` : ''}</div>
      <div class="acts"><button class="btn" id="rClose">${esc(t('res.keep'))}</button>${freed.length
        ? `<button class="btn" id="rFases">${esc(t('res.seePhases'))}</button>` : `<button class="btn" id="rCareer">${esc(t('res.seeCareer'))}</button>`}<a class="btn go" href="${SIM_URL}" target="_blank" rel="noopener">${esc(t('res.goLive'))}</a>${reportBtn()}</div>`;
      if ($('rCareer')) $('rCareer').onclick = () => { $('result').classList.remove('show'); openCareer(); };
      if ($('rFases')) $('rFases').onclick = () => { $('result').classList.remove('show'); openFases(); };
      bindResult();
    };
  } else {
    const fails = ev.reqs.filter((r) => !r.ok);
    resDraw = () => {
      $('resBody').innerHTML = `<div class="mhd">${resKicker()}<h2 id="rT" class="big no">${esc(t('res.notYet'))}</h2></div>
      <p>${esc(tn('res.fails', fails.length))}</p>
      <ul class="fails">${fails.map((r) => `<li><b>${esc(tx(r.label))}</b>${r.detail ? ` (${esc(engMsg(r.detail))})` : ''}${hintsOn() && r.hint ? `<span>${esc(tx(r.hint))}</span>` : ''}</li>`).join('')}</ul>
      ${hintsOn() ? '' : `<p class="nohint">${esc(t('res.noHints', { d: tx(diffDef(D).name) }))}</p>`}
      ${cardBlock()}
      ${mistBlock(false)}
      <div class="acts"><button class="btn go" id="rClose">${esc(t('act.back'))}</button>${reportBtn()}</div>`;
      $('rCard').onclick = () => useHelpCard();
      bindResult();
    };
  }
  resDraw();
  showModal('result'); $('rClose').focus();
}
function bindResult() {
  $('rReport').onclick = () => openReport($('rReport'));
  $('rClose').onclick = () => $('result').classList.remove('show');
}

/* ---------- carreira: partes comuns (modal e tela de fases) ---------- */
// Cabeçalho fixo da janela (nível e caixa) e estatísticas que rolam com o miolo.
// Seletor de idioma dentro de uma janela (a tela de fases cobre o cabeçalho na primeira visita).
const langPicker = (id) => `<label class="btn langsel inmodal"><span class="ic" aria-hidden="true">${icon('globe', 20)}</span><span class="code" aria-hidden="true">${esc(lang().toUpperCase())}</span><select id="${id}" aria-label="${esc(t('lang.aria'))}" title="${esc(t('lang.label'))}"></select></label>`;
function careerHead(hid, picker) {
  return `<div class="mhd">${picker ? `<div class="mtop"><p class="cl">${esc(t('career.kicker'))}</p>${langPicker(picker)}</div>` : `<p class="cl">${esc(t('career.kicker'))}</p>`}<div class="cr-top"><h2 id="${hid}">${esc(t('career.level', { n: levelFor(C.xp).level }))}</h2><div class="cash"><span>${esc(t('career.cash'))}</span><b>${esc(money(C.money))}</b></div></div></div>`;
}
function careerStats() {
  const { level, xpInLevel, xpForNext } = levelFor(C.xp);
  return `<div class="cr-top cr-st"><div class="bar" role="progressbar" aria-label="${esc(t('career.xpBar'))}" aria-valuemin="0" aria-valuemax="${xpForNext}" aria-valuenow="${xpInLevel}"><i style="width:${(xpInLevel / xpForNext) * 100}%"></i></div>
      <div class="xp">${esc(t('career.xp', { a: num(xpInLevel), b: num(xpForNext), n: level + 1 }))}</div>
      <div class="cr-cards"><span class="ci" role="img" aria-label="${esc(t('career.cardsAria', { cards: cardLabel(cardsOf(C)), max: MAX_CARDS }))}">${Array.from({ length: MAX_CARDS }, (_, i) => `<span class="${i < cardsOf(C) ? '' : 'off'}">${icon('helpCard', 22)}</span>`).join('')}</span>
      <b>${esc(t('career.cards', { n: cardsOf(C), max: MAX_CARDS }))}</b><span>${esc(t('career.cardsHow'))}</span></div></div>`;
}
const plays = (p) => tn('career.plays', p.plays);
// Rodapé com "Recomeçar carreira" e confirmação na própria tela. `back` = botão de voltar (ou vazio).
let confirmWipe = false;
function wipeFoot(back) {
  return `<div class="cr-foot">${confirmWipe
    ? `<p>${esc(t('career.wipe.ask'))}</p><div class="acts" style="margin:0"><button class="btn" id="wNo">${esc(t('act.cancel'))}</button><button class="btn danger solid" id="wYes">${esc(t('career.wipe.yes'))}</button></div>`
    : `<div class="acts" style="margin:0">${back}<button class="btn danger" id="wWipe">${esc(t('career.wipe'))}</button></div>`}</div>`;
}
function bindWipe(reopen) {
  if (confirmWipe) {
    $('wNo').onclick = () => { confirmWipe = false; reopen(); $('wWipe').focus(); };
    $('wYes').onclick = () => {
      confirmWipe = false; C = newCareer(); saveCareer(); careerBtn(); cardUI();
      // A fase atual pode ter trancado de novo: volta para a primeira liberada, sem abrir briefing.
      if (!unlocked(F)) loadPhase(BRIEFINGS.find(unlocked).id, { brief: false });
      reopen(); toast(t('career.wipe.done'));
    };
    $('wNo').focus();
  } else $('wWipe').onclick = () => { confirmWipe = true; reopen(); };
}

/* ---------- carreira (modal) ---------- */
function openCareer() {
  const lv = level();
  const lockTag = (n) => `<span class="tag">${icon('lock', 18)}${esc(t('career.level', { n }))}</span>`;
  const cards = BRIEFINGS.map((b) => {
    const p = C.phases?.[b.id], open = unlocked(b);
    return open
      ? `<li><b>${esc(tx(b.title))}</b>${starRow(p?.bestStars || 0, 20, 'mini')}
      <span>${esc(p ? t('career.best', { v: money(p.bestProfit), plays: plays(p) }) : t('career.untested'))}</span></li>`
      : `<li class="locked"><b>${esc(tx(b.title))}</b>${lockTag(b.minLevel)}<span>${esc(t('career.unlockAt', { n: b.minLevel }))}</span></li>`;
  }).join('') + UPCOMING.map((u) => {
      const open = lv >= u.minLevel;
      return `<li class="${open ? '' : 'locked'}"><b>${esc(tx(u.title))}</b>${open
        ? `<span class="tag soon">${esc(t('career.soon'))}</span>`
        : lockTag(u.minLevel)}
        <span>${esc(open ? t('career.soonNote') : t('career.unlockAt', { n: u.minLevel }))}</span></li>`;
    }).join('');
  $('careerBody').innerHTML = `${careerHead('cT')}${careerStats()}
    <ul class="phases">${cards}</ul>
    ${wipeFoot(`<button class="btn go" id="cClose">${esc(t('act.back'))}</button><button class="btn" id="cFases">${esc(t('app.phases'))}</button>`)}`;
  showModal('career');
  bindWipe(openCareer);
  if (!confirmWipe) {
    $('cClose').onclick = closeCareer;
    $('cFases').onclick = () => { confirmWipe = false; $('career').classList.remove('show'); openFases(); };
    if (!document.activeElement || !$('career').contains(document.activeElement)) $('cClose').focus();
  }
}
function closeCareer() { confirmWipe = false; $('career').classList.remove('show'); $('bCareer').focus(); }
$('bCareer').onclick = openCareer;
$('career').addEventListener('click', (e) => { if (e.target === $('career')) closeCareer(); });
careerBtn();

/* ---------- tela de fases ---------- */
// Título "Fase 1 · Nome": a parte antes do " · " vira o selo do card.
const splitTitle = (title) => { const s = tx(title); return s.includes(' · ') ? s.split(' · ') : ['', s]; };
function phaseCard(b) {
  const p = C.phases?.[b.id], open = unlocked(b), cur = chosen && b.id === F.id;
  const [k, name] = splitTitle(b.title);
  return `<li class="fcard${open ? '' : ' locked'}${cur ? ' cur' : ''}">
    <div class="k"><span>${esc(k)}</span>${cur ? `<em>${esc(t('phases.onBench'))}</em>` : ''}</div>
    <h3>${esc(name)}</h3><span class="who">${esc(tx(b.client))}</span>
    ${(() => {
      // Verba com a dificuldade salva na bancada daquela fase (a atual usa D, que pode não ter sido salva ainda).
      const d = diffDef(b.id === F.id ? D : savedDifficulty(readBench(b.id), DIFF_IDS, DEFAULT_DIFFICULTY)), pb = applyDifficulty(b, d);
      return `<div class="meta vb">${pb.budget != null ? `<b>${esc(t('phases.budget', { v: money(pb.budget) }))}</b>` : '<span></span>'}<span>${esc(p ? plays(p) : t('phases.never'))}</span></div>
    <div class="meta">${starRow(p?.bestStars || 0, 20, 'mini')}<span>${esc(t('diff.label'))}<span class="dtag" data-d="${esc(d.id)}">${esc(tx(d.name))}</span></span></div>`;
    })()}
    ${open ? `<button class="btn go" data-play="${esc(b.id)}" aria-label="${esc(t('phases.playAria', { title: tx(b.title) }))}">${esc(t(cur ? 'phases.continue' : 'phases.play'))}</button>`
      : `<div class="lk">${icon('lock', 20)}${esc(t('career.unlockAt', { n: b.minLevel }))}</div>`}</li>`;
}
function soonCard(u) {
  const open = level() >= u.minLevel;
  const [k, name] = splitTitle(u.title);
  return `<li class="fcard locked${open ? ' soon' : ''}"><div class="k"><span>${esc(k)}</span></div><h3>${esc(name)}</h3>
    <span class="who">${esc(t(open ? 'career.soonNote' : 'phases.next'))}</span>
    <div class="lk">${icon('lock', 20)}${esc(open ? t('career.soon') : t('career.unlockAt', { n: u.minLevel }))}</div></li>`;
}
function openFases() {
  ['brief', 'result', 'career'].forEach((m) => $(m).classList.remove('show'));
  const wasOpen = $('fases').classList.contains('show'), sc = $('fasesBody').scrollTop;
  const langFocus = document.activeElement?.id === 'langF';
  $('fasesBody').innerHTML = `${careerHead('fT', 'langF')}${careerStats()}
    <h2 style="font-size:28px;margin:0 0 10px">${esc(t('phases.choose'))}</h2>
    ${(() => {
      const groups = new Map();
      for (const b of BRIEFINGS) {
        const key = b.chapter ? b.chapter.pt : t('chapters.fundamentals');
        const label = b.chapter ? tx(b.chapter) : key;
        if (!groups.has(key)) groups.set(key, { label, items: [] });
        groups.get(key).items.push(b);
      }
      return [...groups.values()].map((g) => `<section class="fgroup"><h3 class="fgh">${esc(g.label)}</h3><ul class="fgrid">${g.items.map(phaseCard).join('')}</ul></section>`).join('')
        + (UPCOMING.length ? `<ul class="fgrid fupcoming">${UPCOMING.map(soonCard).join('')}</ul>` : '');
    })()}
    <div class="fsim"><div><b>${esc(t('phases.sim'))}</b><span>${esc(t('phases.sim.d'))}</span></div><a class="btn" href="${SIM_URL}" target="_blank" rel="noopener">${esc(t('phases.sim.open'))}</a></div>
    ${wipeFoot(chosen ? `<button class="btn" id="fClose">${esc(t('act.back'))}</button>` : '')}`;
  showModal('fases');
  bindWipe(openFases);
  if ($('fClose')) $('fClose').onclick = closeFases;
  langSelect($('langF'));
  if (langFocus) $('langF').focus({ preventScroll: true });
  if (!wasOpen) {
    $('fasesBody').scrollTop = 0;
    const cur = $('fasesBody').querySelector('.fcard.cur [data-play], [data-play]');
    cur?.focus({ preventScroll: true });
    cur?.scrollIntoView({ block: 'center' });
  }
  else $('fasesBody').scrollTop = sc;
}
function closeFases() { if (!chosen) return; confirmWipe = false; $('fases').classList.remove('show'); $('bFases').focus(); }
$('fasesBody').addEventListener('click', (e) => {
  const b = e.target.closest('[data-play]');
  if (!b) return;
  confirmWipe = false; $('fases').classList.remove('show');
  if (chosen && b.dataset.play === F.id) { $('bFases').focus(); return; }
  loadPhase(b.dataset.play);
  // O botão focado sumiu com a janela: devolve o foco à bancada (o briefing aberto cuida do próprio foco).
  if (!$('brief').classList.contains('show')) $('bFases').focus({ preventScroll: true });
});
$('fases').addEventListener('click', (e) => { if (e.target === $('fases')) closeFases(); });
$('bSandbox').onclick = () => openSandbox({
  active: sandboxMode,
  onStart: () => {
    sandboxBackup = JSON.parse(JSON.stringify({ state: S, seen, difficulty: D }));
    sandboxMode = true; S = freshSandboxState(CATALOG); seen = true;
    render(); save();
  },
  onExit: () => {
    sandboxMode = false;
    if (sandboxBackup) { S = sandboxBackup.state; seen = sandboxBackup.seen; D = sandboxBackup.difficulty; applyD(); }
    sandboxBackup = null; loadBench(); render(); save();
  },
});
$('bFases').onclick = openFases;

// Troca de fase: salva a bancada atual e carrega a da fase escolhida (briefing, verba, checklist, referência).
function loadPhase(id, { brief = true } = {}) {
  const b = BRIEFINGS.find((x) => x.id === id);
  if (!b || !unlocked(b)) return;
  if (chosen) save();
  F = b; REF = refBill(F); chosen = true;
  try { localStorage.setItem(PHASE_KEY, F.id); } catch {}
  pending = null; drag = null; wire = null; tempSvg.innerHTML = '';
  $('toast').classList.remove('show');
  loadBench(); flowing = new Set();
  phaseHeader(); render(); stage.scrollTo(0, 0);
  if (brief && !seen) openBrief();
  else if (brief) toast(t('bench.added', { name: tx(F.title) }));
}

/* ---------- reportar (e-mail ou GitHub) ---------- */
// Endereço de contato vem da meta "onair-report-mail" do index.html (um lugar só para trocar).
const REPORT_MAIL = document.querySelector('meta[name="onair-report-mail"]')?.content.trim() || '';
const ISSUE_URL = document.querySelector('meta[name="onair-report-issue"]')?.content.trim() || '';
// Relatório técnico, sem nada pessoal: fase, nível, bancada, requisitos falhando, erros, idioma, navegador, tela, data.
function reportText() {
  const ev = (sandboxMode ? evaluateSandbox(CATALOG, S) : evaluate(CATALOG, S, P)), fails = ev.reqs.filter((r) => !r.ok).map((r) => tx(r.label ?? r.id));
  return [t('rep.t.what'), '', '', '', '---', t('rep.t.data'),
    t('rep.t.phase', { v: `${tx(F.title)} (${F.id})` }),
    t('rep.t.level', { v: level() }),
    t('rep.t.devices', { v: S.devices.length }),
    t('rep.t.cables', { v: S.cables.length }),
    t('rep.t.fails', { v: fails.length ? fails.join('; ') : t('rep.t.none') }),
    t('rep.t.diff', { v: `${tx(diffDef(D).name)} (${D})` }),
    t('rep.t.mist', { n: S.mistakes || 0, tol: tolerance() }),
    t('rep.t.cards', { v: cardsOf(C) }),
    t('rep.t.lang', { v: lang() }),
    t('rep.t.browser', { v: navigator.userAgent }),
    t('rep.t.screen', { w: innerWidth, h: innerHeight, d: devicePixelRatio || 1 }),
    t('rep.t.date', { v: new Date().toISOString() }),
    t('rep.t.page', { v: `${location.origin}${location.pathname}` })].join('\r\n');
}
// Copia texto; sem clipboard API tenta execCommand com o campo selecionado.
async function copyText(text, field) {
  try { await navigator.clipboard.writeText(text); return true; } catch {}
  try { field.focus(); field.select(); if (document.execCommand('copy')) return true; } catch {}
  return false;
}
let reportFrom = null;
function openReport(from, relang) {
  if (!relang) reportFrom = from || document.activeElement;
  const text = reportText();
  const mailto = `mailto:${encodeURIComponent(REPORT_MAIL).replace('%40', '@')}?subject=${encodeURIComponent(`[OnAirSimulator] ${tx(F.title)}`)}&body=${encodeURIComponent(text)}`;
  const e = (k) => esc(t(k));
  $('reportBody').innerHTML = `<div class="mhd"><p class="cl">${e('rep.kicker')}</p><h2 id="rpT">${e('rep.title')}</h2></div>
    <p>${e('rep.intro')}</p>
    <div class="rp-opts">
      ${REPORT_MAIL ? `<section class="rp-opt" aria-labelledby="rpMail"><h3 id="rpMail"><span class="ic">${icon('mail', 24)}</span>${e('rep.mail')}</h3>
        <p class="who">${e('rep.mail.easy')}</p>
        <a class="btn go" id="rpMailto" href="${esc(mailto)}">${icon('mail', 20)}${e('rep.mail.open')}</a>
        <p class="who">${e('rep.mail.manual')}</p>
        <div class="rp-addr"><input id="rpAddr" readonly value="${esc(REPORT_MAIL)}" aria-label="${e('rep.mail.addr')}"><button class="btn" id="rpCopyAddr">${icon('copy', 18)}${e('rep.copy')}</button></div>
        <button class="btn" id="rpCopyText">${icon('copy', 20)}${e('rep.copyText')}</button>
        <p class="ok" id="rpMailOk" role="status"></p></section>`
      // Sem endereço configurado (meta vazia): sem opção de e-mail, só copiar o relatório.
      : `<section class="rp-opt" aria-labelledby="rpCopyH"><h3 id="rpCopyH"><span class="ic">${icon('copy', 24)}</span>${e('rep.copyTitle')}</h3>
        <p class="who">${e('rep.copyWhere')}</p>
        <button class="btn" id="rpCopyText">${icon('copy', 20)}${e('rep.copyText')}</button>
        <p class="ok" id="rpMailOk" role="status"></p></section>`}
      ${ISSUE_URL ? `<section class="rp-opt" aria-labelledby="rpGh"><h3 id="rpGh"><span class="ic">${icon('code', 24)}</span>${e('rep.gh')}</h3>
        <p class="who">${e('rep.gh.who')}</p>
        <a class="btn" id="rpIssue" href="${esc(ISSUE_URL)}" target="_blank" rel="noopener">${icon('code', 20)}${e('rep.gh.open')}</a>
        <p class="who">${e('rep.gh.paste')}</p>
        <p class="ok" id="rpGhOk" role="status"></p></section>` : ''}
    </div>
    <details class="rp-raw" id="rpRaw"><summary>${e('rep.see')}</summary><textarea id="rpText" readonly aria-label="${e('rep.textAria')}">${esc(text)}</textarea></details>
    <div class="acts"><button class="btn" id="rpClose">${e('act.close')}</button></div>`;
  const field = $('rpText');
  const copied = async (okId, key) => {
    const ok = await copyText(text, field);
    if (!ok) { $('rpRaw').open = true; field.focus(); field.select(); }
    $(okId).textContent = t(ok ? key : 'rep.copyFail');
  };
  if ($('rpCopyAddr')) $('rpCopyAddr').onclick = async () => {
    let ok = false;
    try { await navigator.clipboard.writeText(REPORT_MAIL); ok = true; } catch {}
    if (!ok) { $('rpAddr').focus(); $('rpAddr').select(); try { ok = document.execCommand('copy'); } catch {} }
    $('rpMailOk').textContent = t(ok ? 'rep.addrCopied' : 'rep.addrSelected');
  };
  $('rpCopyText').onclick = () => copied('rpMailOk', REPORT_MAIL ? 'rep.copiedMail' : 'rep.copied');
  // Não bloqueia a navegação: o link abre a issue em nova aba enquanto o relatório é copiado.
  if ($('rpIssue')) $('rpIssue').onclick = () => { copied('rpGhOk', 'rep.copiedIssue'); };
  $('rpClose').onclick = closeReport;
  if (relang) return;
  showModal('report'); $('reportBody').scrollTop = 0;
  $('reportBody').focus();
}
function closeReport() {
  if (!$('report').classList.contains('show')) return;
  $('report').classList.remove('show');
  if (reportFrom?.isConnected && isVisible(reportFrom)) reportFrom.focus(); else $('bReport').focus();
}
$('bReport').querySelector('.ic').innerHTML = icon('report', 22);
$('bReport').onclick = () => openReport($('bReport'));
$('report').addEventListener('click', (e) => { if (e.target === $('report')) closeReport(); });

addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if ($('report').classList.contains('show')) { closeReport(); return; }
  if ($('fases').classList.contains('show')) { closeFases(); return; }
  if ($('career').classList.contains('show')) closeCareer();
  if ($('result').classList.contains('show')) { $('result').classList.remove('show'); $('bTest').focus({ preventScroll: true }); return; }
  if ($('brief').classList.contains('show')) closeBrief();
});
const boardSelection = mountBoardSelection({
  board,
  getDevices: () => S.devices,
  onChange: () => { drawWires(); render(); save(); },
  onRemove: (uid) => removeDevice(uid),
});
addEventListener('resize', redrawSoon);

/* ---------- idioma ---------- */
// Seletor no cabeçalho (lista de LANGS). Trocar re-renderiza tudo sem recarregar e sem mexer na bancada:
// textos fixos do HTML, catálogo, bancada, checklist e o modal que estiver aberto (o resultado só é redesenhado,
// nunca recalculado, para não pontuar de novo).
$('bBrief').querySelector('.ic').innerHTML = icon('brief', 22);
$('langBox').querySelector('.ic').innerHTML = icon('globe', 20);
langSelect($('lang'));
function staticTexts() {
  applyI18n();
  document.title = t('app.title');
  $('langCode').textContent = lang().toUpperCase();
  $('lang').title = t('lang.label');
}
staticTexts();
addEventListener('onair:lang', () => {
  staticTexts();
  buildHay(); legend(); phaseHeader(); careerBtn(); renderCat();
  render();
  for (const k of Object.keys(PANES)) labelPane(k);
  const open = (id) => $(id).classList.contains('show');
  if (open('brief')) openBrief('relang');
  if (open('result') && resDraw) resDraw();
  if (open('career')) openCareer();
  if (open('fases')) openFases();
  if (open('report')) openReport(null, true);
  $('toast').classList.remove('show');
});

render();
if (!chosen) openFases();
else if (!seen) openBrief();
import './planning-panel.js';
document.fonts?.ready.then(() => drawWires());
import './magnetic-guides.js';
