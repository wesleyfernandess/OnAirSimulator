// Interface: catálogo, bancada (cards + cabos SVG), checklist, briefing e teste.
import { PORTS } from '../data/ports.js';
import { EQUIPMENT, CATALOG } from '../data/equipment.js';
import { DEPARTMENTS } from '../data/taxonomy.js';
import { BRIEFINGS, INTRO, OPERATOR, CAMPAIGN2, CAMPAIGN3, CAMPAIGN4, CAMPAIGN5, CAMPAIGN6, CAMPAIGN7, UPCOMING, DIFFICULTIES, DEFAULT_DIFFICULTY, CHAPTERS, ALL_PHASES, recommendedDifficulty } from '../data/briefings.js';
import { roleFor, nextRoleHint, phaseUnlocked, missingRequirements, cutPassed } from '../data/career.js';
import { certificationSummary } from '../data/certifications.js';
import { REFERENCES, ALTERNATIVES } from '../data/solutions.js';
import { canConnect, evaluate, missing, liveCables, bill, stars, levelFor, applyResult, MAX_CARDS, cardsOf, useCard, findProblem, applyDifficulty, savedDifficulty, sourcesOf } from '../engine/graph.js';
import { exerciseById, exerciseIndex, nextExercise, freshAcademyState, evaluateAcademy } from '../data/academy.js';
import { SANDBOX, freshSandboxState, evaluateSandbox } from '../data/sandbox.js';
import { SOS, SOS_MODE, sosById, sosIndex, nextSos, freshSosState, evaluateSos } from '../data/sos.js';
import { icon, starIcon } from './icons.js';
import { openEncyclopedia as openEncyclopediaBase, closeEncyclopedia, encyclopediaOpen } from './encyclopedia.js';
import { openAuth } from './online.js';
import { createAssemblyTimer, formatDuration } from './timer-ui.js';
import { inventoryItems } from './shop.js';
import { toggleSelection, alignSelection, distributeSelection } from './selection.js';
import { eventFinance, financeHtml } from './finance-ui.js';
import { initLanguage } from './lang-ui.js';
import { localizePhase, loadLanguage, detectLanguage } from '../i18n/index.js';
import { openInspector as openInspectorBase } from './inspector.js';
// Formação P1: slides e quiz moram em módulos próprios; app só faz a ponte com a bancada.
import { firstPendingStep, stepDone } from '../data/intro.js';
import { SLIDES, slideKeyFor } from '../data/slides.js';
import { stepQuizIds, careerQuizIds } from '../data/quiz.js';
import { openSlides, closeSlides, slidesOpen } from './slides.js';
import { openQuiz, closeQuiz, quizOpen } from './quiz-ui.js';
import { openRecords } from './records.js';
import { getSyncEngine } from '../services/sync.js';
import { openAcademy, closeAcademy, academyOpen, recordAttempt, recordSuccess } from './academy.js';
import { openSandbox, closeSandbox, sandboxOpen } from './sandbox.js';
import { openSos, closeSos, sosOpen, recordSosAttempt, recordSosSuccess } from './sos.js';
import { routeCables, roundedPath } from './route.js';
import { organizeLayout, layoutStats, snapPosition, filterCables, cableBendPoints, addBend, moveBend, clearBend } from './board.js';
import { applySupabaseBoot } from '../config/supabase-boot.js';
import { initBoardZoom, getBoardZoom } from './board-zoom.js';
import { migrateSave, SAVE_VERSION } from '../data/saves.js';
import { equipmentUnlockedFor, unlockReport, accessTierFor } from '../data/unlocks.js';

// Config pública do Supabase (se existir) antes de criar o engine de sync.
applySupabaseBoot();

// Ícone ilustrado quando existe; senão, o ícone de traço.
const art = (e, size) => e.img
  ? `<img class="art" draggable="false" src="assets/icons/${e.img}.webp" width="${size}" height="${size}" alt="" loading="lazy" decoding="async">`
  : icon(e.icon, Math.round(size * 0.7));

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (n) => (n < 0 ? '-\u00a0' : '') + '$\u00a0' + Math.abs(n).toLocaleString('pt-BR');

/* ---------- formação P1: slides acessíveis pelo briefing, inspetor e enciclopédia ---------- */
// Os módulos donos dos modais não são editados: a ponte é feita por delegação no DOM.
function slideButton(key, label = 'Ver slides de formação') {
  if (!key) return '';
  return `<button class="btn slidemenu" type="button" data-slides="${esc(key)}">${esc(label)}</button>`;
}
function openInspectorWithSlides(opts = {}) {
  openInspectorBase(opts);
  const sheet = $('oixSheet');
  if (!sheet || sheet.querySelector('[data-slides]')) return;
  const key = slideKeyFor(opts.type || opts.id, CATALOG);
  if (!key) return;
  const btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'btn slidemenu'; btn.dataset.slides = key;
  btn.textContent = 'Ver slides de formação';
  btn.style.marginRight = 'auto';
  const foot = sheet.querySelector('.oix-foot');
  if (foot) foot.prepend(btn); else sheet.append(btn);
}
function syncEncySlidesButton() {
  const btn = document.querySelector('#encyclopedia .slidemenu[data-slides]');
  if (!btn) return;
  const sel = document.querySelector('#eList [data-pick][aria-current="true"]');
  const key = sel ? slideKeyFor(sel.dataset.pick, CATALOG) : null;
  btn.hidden = !key;
  if (key) btn.dataset.slides = key;
}
function openEncyclopediaWithSlides() {
  openEncyclopediaBase();
  const controls = document.querySelector('#encyclopedia .ec-controls');
  if (!controls || controls.querySelector('.slidemenu')) return;
  const btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'btn slidemenu'; btn.dataset.slides = '';
  btn.textContent = 'Slides de formação';
  controls.appendChild(btn);
  syncEncySlidesButton();
}
// Um único ponto de entrada para os botões de slides/quiz injetados em qualquer modal.
document.addEventListener('click', (e) => {
  const slide = e.target.closest?.('[data-slides]');
  if (slide && slide.dataset.slides) { e.preventDefault(); openSlides({ key: slide.dataset.slides }); return; }
  const quiz = e.target.closest?.('[data-quiz]');
  if (!quiz) return;
  e.preventDefault();
  const kind = quiz.dataset.quiz;
  if (kind === 'career') openQuiz({ ids: careerQuizIds(Object.keys(C.phases || {}).length), title: 'Revisão periódica', context: 'Carreira · a cada 3 fases' });
  else openQuiz({ ids: stepQuizIds(F.id), title: `Quiz · ${F.title}`, context: freeModeActive() ? 'Modo Livre não pontua' : 'Etapa da formação', free: freeModeActive() });
});
// A enciclopédia troca a ficha sem reabrir o modal: acompanha a seleção para o botão de slides.
document.addEventListener('click', (e) => { if (e.target.closest?.('#eList [data-pick]')) setTimeout(syncEncySlidesButton, 0); });
const freeModeActive = () => !!(SB || A || SO);

const SIM_URL = 'simulador-corte/index.html';
const CAREER_KEY = 'onair-carreira-v1';
const CUT_KEY = 'onair-corte-v1';
const OPERATION_URL = 'operacao/index.html';
let montagem = null;
let montagemActive = false;
let lastAssemblyMs = null;
let selected = new Set();
// Patrimônio próprio reduz o custo para 10% de desgaste (motor bill/evaluate/stars).
const ownedGear = () => {
  try { return new Set(inventoryItems(JSON.parse(localStorage.getItem('onair-inventario-v1') || 'null')).filter((x) => Number(x.qty) > 0).map((x) => String(x.id))); }
  catch { return new Set(); }
};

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

// Zoom independente do navegador: a bancada mantém suas coordenadas lógicas.
const boardZoom = initBoardZoom({
  stage, board, wrap: $('boardWrap'),
  phaseId: 'bancada',
  onChange: (z) => { const el = $('zoomLevel'); if (el) el.textContent = `${Math.round(z * 100)}%`; },
});
boardZoom.devices = () => S.devices;
boardZoom.selected = () => S.devices.filter((d) => selected.has(d.uid));

/* ---------- carreira (nível, XP, dinheiro da produtora) ---------- */
// version 2: promoção por competência (primeiro dia + fases de cargo). Saves version 1 mantêm a regra antiga.
const newCareer = () => ({ version: 2, xp: 0, money: 0, cards: 1, phases: {} });
let C = newCareer();
// CAR-12: save antigo é migrado antes de qualquer uso; a migração é pura e
// preserva XP/dinheiro/cartas. Um save corrompido cai no estado inicial.
try {
  const raw = JSON.parse(localStorage.getItem(CAREER_KEY));
  if (raw && typeof raw === 'object' && (raw.phases || raw.xp != null)) {
    C = migrateSave(raw);
    if (raw.version !== SAVE_VERSION) localStorage.setItem(CAREER_KEY, JSON.stringify(C));
  }
} catch {}
// Carreira antiga sem `cards` (ou valor inválido) começa com 1 carta de ajuda.
C.cards = cardsOf(C);
// Sincronização opcional: sem Supabase configurado/sessão, o engine fica em modo local.
const syncEngine = getSyncEngine();
let syncOnline = false;
syncEngine.onStatus((s) => { syncOnline = s === 'cloud' || s === 'saving'; });
syncEngine.initialize().catch(() => {});
const saveCareer = () => {
  try { localStorage.setItem(CAREER_KEY, JSON.stringify(C)); } catch {}
  if (syncOnline) syncEngine.queueSave();
};
// O simulador de corte grava o resultado no mesmo origin. A carreira só considera
// aprovado quando houve 80%+ de acertos em pelo menos 8 comandos avaliados.
const readCutResult = () => {
  try {
    const cut = JSON.parse(localStorage.getItem(CUT_KEY));
    if (cut && Number(cut.bestPct) >= 80 && Number(cut.scored) >= 8) {
      return { passed: true, bestPct: Number(cut.bestPct), scored: Number(cut.scored), hits: Number(cut.bestHits) || 0, at: cut.at || null };
    }
  } catch {}
  return null;
};
const syncCut = () => {
  const cut = readCutResult();
  if (cut && (!C.cut || cut.bestPct > C.cut.bestPct)) { C = { ...C, cut }; saveCareer(); }
};
syncCut();
const level = () => levelFor(C.xp).level;
const unlocked = (b) => phaseUnlocked(C, b, level());
// Próxima missão: primeira fase aberta ainda não jogada; senão, a primeira aberta.
const recommendedPhase = () => ALL_PHASES.find((b) => unlocked(b) && !C.phases?.[b.id]) || ALL_PHASES.find(unlocked) || null;
const phaseLabel = (b) => b.chapter === 'Assistente de montagem'
  ? `A${INTRO.indexOf(b) + 1}`
  : b.chapter === 'Operador de montagem' ? `B${OPERATOR.indexOf(b) + 1}`
  : CAMPAIGN2.includes(b) ? `C${CAMPAIGN2.indexOf(b) + 1}`
  : CAMPAIGN3.includes(b) ? `C${CAMPAIGN2.length + CAMPAIGN3.indexOf(b) + 1}`
  : CAMPAIGN4.includes(b) ? `C${CAMPAIGN2.length + CAMPAIGN3.length + CAMPAIGN4.indexOf(b) + 1}`
  : CAMPAIGN5.includes(b) ? `C${CAMPAIGN2.length + CAMPAIGN3.length + CAMPAIGN4.length + CAMPAIGN5.indexOf(b) + 1}`
  : CAMPAIGN6.includes(b) ? `C${CAMPAIGN2.length + CAMPAIGN3.length + CAMPAIGN4.length + CAMPAIGN5.length + CAMPAIGN6.indexOf(b) + 1}`
  : CAMPAIGN7.includes(b) ? `C${CAMPAIGN2.length + CAMPAIGN3.length + CAMPAIGN4.length + CAMPAIGN5.length + CAMPAIGN6.length + CAMPAIGN7.indexOf(b) + 1}`
  : `F${BRIEFINGS.indexOf(b) + 1}`;
const lockText = (b) => {
  const falta = missingRequirements(C, b);
  if (falta.length) {
    const prev = ALL_PHASES.find((x) => x.id === falta[0]);
    return `Conclua ${prev ? phaseLabel(prev) : falta[0]}`;
  }
  return `Libera no nível ${b.minLevel ?? 1}`;
};

/* ---------- fase atual e bancada da fase ---------- */
const uiLang = () => {
  try { return loadLanguage(localStorage) || detectLanguage(navigator.language); }
  catch { return 'pt'; }
};
const lf = (b) => localizePhase(uiLang(), b);
let F = lf(ALL_PHASES[0]), REF = null, chosen = false;
try {
  const id = localStorage.getItem(PHASE_KEY), b = ALL_PHASES.find((x) => x.id === id);
  if (b && unlocked(b)) { F = lf(b); chosen = true; }
} catch {}
const refBill = (b) => REFERENCES[b.id] ? bill(CATALOG, REFERENCES[b.id]()) : null;
REF = refBill(F);

// Dificuldade da fase: modificadores reutilizáveis do motor (verba, 3ª estrela, erros e dicas).
// P = briefing com a dificuldade aplicada; F continua sendo a fase do catálogo/carreira.
let D = DEFAULT_DIFFICULTY;
const diffDef = (id = D) => DIFFICULTIES.find((d) => d.id === id) || DIFFICULTIES.find((d) => d.id === DEFAULT_DIFFICULTY);
const diffName = (id) => id === 'treinamento' ? 'Treinamento' : (DIFFICULTIES.find((d) => d.id === id)?.name || 'Normal');
const phaseNow = () => applyDifficulty(F, diffDef());
let P = phaseNow();

// Modo Academia: quando A não é null, a bancada roda um exercício curto em vez da fase da carreira.
// A fase F, a verba, as estrelas e a carreira continuam intactas; sair da Academia volta para a bancada salva.
let A = null;
const academyBenchKey = (id) => `onair-academia-bancada-${id}`;

// Modo Sandbox: bancada livre, sem briefing, verba ou estrelas. Nunca aplica resultado na carreira.
// A bancada do sandbox tem chave própria e não sobrescreve a bancada da fase.
let SB = false;
const SANDBOX_KEY = 'onair-sandbox-bancada-v1';

// Modo SOS: chamado de emergência com falha reproduzível. Bancada e progresso próprios; nunca toca a carreira.
// O estado da bancada é sempre o mesmo ao abrir o chamado (dados fixos em src/data/sos.js) e não é salvo:
// reabrir um chamado devolve a mesma falha, que é o que torna o desafio reproduzível.
let SO = null;

// Bancada nova: equipamentos fixos do local (briefing.venue) em grade a partir do canto superior esquerdo,
// para caberem na área visível da bancada mesmo com 4 fixos: 2 colunas quando a bancada visível comporta
// (24 + 230 + 210 + margem), senão 1 coluna (celular). A altura da linha considera o número de portas do card.
// Só define a posição inicial: bancadas salvas mantêm as posições gravadas.
const VENUE_COL = 230, VENUE_X = 24, CARD_W = 210;
const venueCols = () => {
  const w = stage.clientWidth || innerWidth;
  return w >= VENUE_X + VENUE_COL + CARD_W + 16 ? 2 : 1;
};
const freshPhase = () => {
  const venue = (F.venue || DEFAULT_VENUE).filter((t) => CATALOG[t]);
  const devices = [], cols = venueCols();
  let y = 24;
  for (let i = 0; i < venue.length; i += cols) {
    const row = venue.slice(i, i + cols);
    row.forEach((type, j) => devices.push({ uid: `${type}#${i + j + 1}`, type, x: VENUE_X + j * VENUE_COL, y }));
    y += 40 + Math.max(...row.map((t) => 60 + 30 * (CATALOG[t].ports?.length || 0)));
  }
  return { seq: venue.length, mistakes: 0, mistakeLog: [], cables: [], devices };
};
// A bancada da Academia vem do exercício (equipamentos e cabos iniciais), nunca do briefing.
const fresh = () => (SO ? freshSosState(SO) : SB ? freshSandboxState(CATALOG) : A ? freshAcademyState(A) : freshPhase());
let S = fresh(), seen = false;
function loadBench() {
  S = fresh(); seen = false;
  try {
    const raw = JSON.parse(localStorage.getItem(benchKey(F.id)));
    if (raw?.state?.devices) { S = raw.state; seen = !!raw.seen; }
    D = savedDifficulty(raw, DIFFICULTIES.map((d) => d.id), recommendedDifficulty(F));
  } catch { D = DEFAULT_DIFFICULTY; }
  if (F.intro) D = DEFAULT_DIFFICULTY;
  else if (F.guided) D = recommendedDifficulty(F);
  if (!Number.isFinite(S.mistakes)) S.mistakes = 0;
  // Bancadas antigas não têm o histórico dos encaixes recusados.
  if (!Array.isArray(S.mistakeLog)) S.mistakeLog = [];
  P = phaseNow();
}
loadBench();
/* ---------- cronômetro: pausa por modal vs. pausa por aba oculta (#12) ---------- */
// A pausa intencional (briefing/carreira/fases) NÃO conta como tempo escondido;
// a pausa por aba oculta continua usando pause(true) e só é retomada com a aba visível.
let pausedByModal = false;
function pauseTimerForModal() {
  if (!montagem || !montagemActive || !montagem.state.running) return;
  pausedByModal = true;
  montagem.pause(false);
}
function resumeTimerAfterModal() {
  if (!pausedByModal) return;
  pausedByModal = false;
  if (!montagem || !montagemActive || document.hidden) return;
  montagem.resume();
}
function syncTimerVisibility() {
  if (!montagem || !montagemActive) return;
  if (document.hidden) {
    if (montagem.state.running) montagem.pause(true);
  } else if (!pausedByModal && !montagem.state.running) {
    montagem.resume();
  }
}

// Inspector e QA usam o estado vivo da bancada, sem duplicar uma fonte de verdade.
if (typeof window !== 'undefined') window.OnAirBench = {
  get state() { return S; },
  timer: {
    elapsedMs: () => montagem?.elapsedMs || 0,
    running: () => !!montagem?.state?.running,
    pausedByModal: () => pausedByModal,
    hiddenMs: () => montagem?.state?.hiddenMs || 0,
    active: () => montagemActive
  }
};
if (F.intro) D = DEFAULT_DIFFICULTY;
else if (F.guided) D = recommendedDifficulty(F);
P = phaseNow();
// Bancada da campanha e bancada do exercício têm chaves separadas: praticar na Academia
// nunca sobrescreve o save da fase, e a fase da carreira nunca vira treino.
const save = () => {
  // Plantão SOS não grava bancada: misturar a correção do chamado com o save da fase destruiria a campanha.
  if (SO) return;
  try {
    if (A) localStorage.setItem(academyBenchKey(A.id), JSON.stringify({ state: S }));
    else if (SB) localStorage.setItem(SANDBOX_KEY, JSON.stringify({ state: S }));
    else localStorage.setItem(benchKey(F.id), JSON.stringify({ state: S, seen, difficulty: D }));
  } catch {}
  if (syncOnline) syncEngine.queueSave();
};

/* ---------- Academia (modo treino) ---------- */
// Entrar num exercício não mexe na campanha: a bancada da fase já fica salva em onair-bancada-<fase>.
function enterAcademy(id) {
  const ex = exerciseById(id);
  if (!ex) return;
  if (SO) exitSos({ quiet: true });
  if (SB) exitSandbox({ quiet: true });
  save(); // guarda a bancada atual (da fase, ou do exercício anterior)
  A = ex;
  seen = true;
  S = freshAcademyState(ex);
  try {
    const raw = JSON.parse(localStorage.getItem(academyBenchKey(ex.id)));
    if (raw?.state?.devices?.length) S = raw.state;
  } catch {}
  if (!Number.isFinite(S.mistakes)) S.mistakes = 0;
  if (!Array.isArray(S.mistakeLog)) S.mistakeLog = [];
  pending = null; drag = null; wire = null; tempSvg.innerHTML = '';
  hideToast(); clearHint(); clearTest();
  document.documentElement.classList.add('academy');
  $('sideLead').textContent = 'Monte as ligações do exercício. O checklist mostra o que falta para concluir; confira quando achar que está pronto.';
  $('bTest').querySelector('.full').textContent = 'Conferir exercício';
  phaseHeader(); render(); stage.scrollTo(0, 0);
  save();
  toast(`Academia: ${ex.title}`);
}
// Sair do exercício devolve a fase e a bancada da campanha exatamente como estavam.
function exitAcademy({ quiet = false } = {}) {
  if (!A) return;
  save(); // guarda o treino na chave do exercício
  A = null;
  document.documentElement.classList.remove('academy');
  $('sideLead').textContent = 'Atualiza enquanto você monta. Teste a transmissão quando achar que está pronto.';
  $('bTest').querySelector('.full').textContent = 'Testar transmissão';
  pending = null; drag = null; wire = null; tempSvg.innerHTML = '';
  hideToast(); clearHint(); clearTest();
  loadBench(); // volta a fase, a dificuldade e a bancada salva da campanha
  phaseHeader(); render(); stage.scrollTo(0, 0);
  if (!quiet) toast(`${F.title} na bancada.`);
}

/* ---------- Sandbox (modo livre) ---------- */
// A bancada do sandbox é independente: chave própria, sem verba, estrelas ou carreira.
// Entrar guarda a bancada atual (fase ou exercício) para devolvê-la inteira na saída.
function loadSandbox() {
  S = freshSandboxState(CATALOG);
  try {
    const raw = JSON.parse(localStorage.getItem(SANDBOX_KEY));
    if (raw?.state?.devices?.length) S = raw.state;
  } catch {}
  if (!Number.isFinite(S.mistakes)) S.mistakes = 0;
  if (!Array.isArray(S.mistakeLog)) S.mistakeLog = [];
  // Pseudo-fase só para a bancada: sem requisitos, verba, estrelas nem tolerância de carreira.
  // Nunca é avaliada por evaluate()/stars(); o diagnóstico do sandbox é outro (evaluateSandbox).
  P = { id: SANDBOX.id, title: SANDBOX.title, requirements: [], budget: null, stars: { mistakes: 0, efficiency: 1 } };
}
function enterSandbox() {
  if (SB) return;
  if (SO) exitSos({ quiet: true });
  save(); // guarda a bancada atual antes de trocar de modo
  if (A) exitAcademy({ quiet: true });
  SB = true;
  loadSandbox();
  pending = null; drag = null; wire = null; tempSvg.innerHTML = '';
  hideToast(); clearHint(); clearTest();
  document.documentElement.classList.add('sandbox');
  $('sideLead').textContent = 'Modo Livre não pontua: monte com o catálogo inteiro. O checklist é só diagnóstico; nada aqui vale XP, dinheiro, estrela ou carta.';
  $('bTest').querySelector('.full').textContent = 'Testar montagem';
  phaseHeader(); render(); stage.scrollTo(0, 0);
  save();
  toast('Sandbox: bancada livre.');
}
function exitSandbox({ quiet = false } = {}) {
  if (!SB) return;
  save(); // guarda a montagem livre na chave do sandbox
  SB = false;
  document.documentElement.classList.remove('sandbox');
  $('sideLead').textContent = 'Atualiza enquanto você monta. Teste a transmissão quando achar que está pronto.';
  $('bTest').querySelector('.full').textContent = 'Testar transmissão';
  pending = null; drag = null; wire = null; tempSvg.innerHTML = '';
  hideToast(); clearHint(); clearTest();
  loadBench(); // volta a fase, a dificuldade e a bancada salva da campanha
  phaseHeader(); render(); stage.scrollTo(0, 0);
  if (!quiet) toast(`${F.title} na bancada.`);
}

/* ---------- Plantão SOS (chamados de emergência) ---------- */
// Cada chamado abre sempre do mesmo estado (freshSosState), com a falha plantada no lugar.
// A bancada do plantão não é salva: sair e voltar devolve o problema original para diagnosticar de novo.
function loadSos(challenge) {
  S = freshSosState(challenge);
  if (!Number.isFinite(S.mistakes)) S.mistakes = 0;
  if (!Array.isArray(S.mistakeLog)) S.mistakeLog = [];
  // Pseudo-fase só para a bancada: sem requisitos, verba, estrelas nem tolerância de carreira.
  P = { id: challenge.id, title: challenge.title, requirements: [], budget: null, stars: { mistakes: 0, efficiency: 1 } };
}
function enterSos(id) {
  const ch = sosById(id);
  if (!ch) return;
  if (SB) exitSandbox({ quiet: true });
  if (A) exitAcademy({ quiet: true });
  save(); // guarda a bancada da campanha antes de trocar de modo (o save já ignora o próprio SOS)
  SO = ch;
  loadSos(ch);
  pending = null; drag = null; wire = null; tempSvg.innerHTML = '';
  hideToast(); clearHint(); clearTest();
  document.documentElement.classList.add('sos');
  $('sideLead').textContent = 'Chamado de emergência: a bancada chegou montada e com uma falha. Leia o sintoma, encontre o problema e teste o atendimento.';
  $('bTest').querySelector('.full').textContent = 'Testar atendimento';
  phaseHeader(); render(); stage.scrollTo(0, 0);
  toast(`SOS: ${ch.title}`);
}
// Voltar à campanha devolve a fase, a dificuldade e a bancada salva, sem gravar nada do plantão.
function exitSos({ quiet = false } = {}) {
  if (!SO) return;
  SO = null;
  document.documentElement.classList.remove('sos');
  $('sideLead').textContent = 'Atualiza enquanto você monta. Teste a transmissão quando achar que está pronto.';
  $('bTest').querySelector('.full').textContent = 'Testar transmissão';
  pending = null; drag = null; wire = null; tempSvg.innerHTML = '';
  hideToast(); clearHint(); clearTest();
  loadBench();
  phaseHeader(); render(); stage.scrollTo(0, 0);
  if (!quiet) toast(`${F.title} na bancada.`);
}
function careerBtn() {
  syncCut();
  const lv = levelFor(C.xp).level;
  const n = cardsOf(C);
  const role = roleFor(C, lv);
  $('bCareer').innerHTML = `Nv <b>${lv}</b><span class="cdc" title="Cartas de ajuda">${icon('helpCard', 18)}<b>${n}</b></span><span class="cm"> · ${esc(money(C.money))}</span>`;
  $('bCareer').setAttribute('aria-label', `Carreira: ${role}, nível ${lv}, ${money(C.money)} em caixa, ${cardLabel(n)}`);
  $('bCareer').title = role;
}
const cardLabel = (n) => `${n} ${n === 1 ? 'carta' : 'cartas'} de ajuda`;
const starRow = (n, size, cls = 'stars') => `<div class="${cls}" role="img" aria-label="${n} de 3 estrelas">${[1, 2, 3].map((i) => starIcon(i <= n, size)).join('')}</div>`;
// Modo Livre (e os modos de treino) nunca podem tocar XP, dinheiro, cartas ou estrelas salvas.
function applyCareerResult(...args) {
  if (SB || A || SO) return null;
  return applyResult(...args);
}

/* ---------- catálogo ---------- */
function phaseHeader() {
  // O catálogo contextual depende da fase/modo; atualiza depois que o cabeçalho troca o estado.
  queueMicrotask(renderCat);
  if (SO) {
    $('phase').innerHTML = `${esc(SO.title)} <b class="dchip">SOS</b>`;
    $('phaseNo').textContent = `S${sosIndex(SO.id) + 1}`;
    if ($('bDiff')) $('bDiff').disabled = true;
    $('bFases').setAttribute('aria-label', `Fases (Plantão SOS aberto: ${SO.title})`);
    $('bFases').title = 'Sair do plantão e escolher uma fase';
    return;
  }
  if (SB) {
    $('phase').innerHTML = `${esc(SANDBOX.title)} <b class="dchip">Livre · não pontua</b>`;
    $('phaseNo').textContent = 'SB';
    if ($('bDiff')) $('bDiff').disabled = true;
    $('bFases').setAttribute('aria-label', `Fases (Sandbox aberto: ${SANDBOX.title})`);
    $('bFases').title = 'Sair do Sandbox e escolher uma fase';
    return;
  }
  if (A) {
    $('phase').innerHTML = `${esc(A.title)} <b class="dchip">Treino</b>`;
    $('phaseNo').textContent = `A${exerciseIndex(A.id) + 1}`;
    if ($('bDiff')) { $('bDiff').value = D; $('bDiff').disabled = true; }
    $('bFases').setAttribute('aria-label', `Fases (Academia aberta: ${A.title})`);
    $('bFases').title = 'Sair da Academia e escolher uma fase';
    return;
  }
  if (F.intro) D = DEFAULT_DIFFICULTY;
  else if (F.guided) D = recommendedDifficulty(F);
  if ($('bDiff')) { $('bDiff').disabled = !!(F.intro || F.guided); $('bDiff').value = D; }
  const soTeste = F.intro && !F.requirements.some((r) => ['reach', 'through'].includes(r.check.type));
  $('bTest').querySelector('.full').textContent = F.local ? 'Conferir gravação' : soTeste ? 'Conferir etapa' : 'Testar transmissão';
  const d = F.intro ? { name: 'Treinamento' } : F.guided ? { name: 'Guiado' } : diffDef();
  $('phase').innerHTML = `${esc(F.title)} <b class="dchip">${esc(d.name)}</b>`;
  $('phaseNo').textContent = phaseLabel(F);
  $('bFases').setAttribute('aria-label', `Fases (atual: ${F.title}, dificuldade ${d.name})`);
  $('bFases').title = `Escolher fase (dificuldade atual: ${d.name})`;
}
$('bFases').querySelector('.ic').innerHTML = icon('phases', 22);
phaseHeader();
// Enciclopédia: consulta didática do mesmo catálogo, aberta pela lateral do catálogo.
$('bEncy').querySelector('.ic').innerHTML = icon('book', 18);
$('bEncy').onclick = openEncyclopediaWithSlides;
// Academia: exercícios curtos na mesma bancada. Não mexe em verba, XP ou cartas da campanha.
$('bAcademy').querySelector('.ic').innerHTML = icon('academy', 18);
$('bAcademy').onclick = () => openAcademy({ currentId: A?.id || null, onStart: enterAcademy, onExit: A ? exitAcademy : null });
// Sandbox: bancada livre na mesma interface, com chave de save própria. Nunca toca XP, dinheiro, cartas ou fases.
$('bSandbox').querySelector('.ic').innerHTML = icon('sandbox', 18);
$('bSandbox').onclick = () => openSandbox({ active: SB, onStart: enterSandbox, onExit: SB ? exitSandbox : null });
// Plantão SOS: chamados de emergência com falha plantada. Diagnóstico na mesma bancada, sem carreira.
$('bSos').querySelector('.ic').innerHTML = icon('sos', 18);
$('bSos').onclick = () => openSos({ currentId: SO?.id || null, onStart: enterSos, onExit: SO ? exitSos : null });
// Busca local do catálogo: filtra por nome, descrição e categoria, sem acento e sem caixa.
// O catálogo cresceu para 77 itens; a lista completa continua igual, só ganhou um filtro.
const catAll = EQUIPMENT.filter((e) => !e.fixed && e.kind !== 'professional');
const teamAll = EQUIPMENT.filter((e) => !e.fixed && e.kind === 'professional');
const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
let catQ = '', catView = 'equip';
// O instrutor destaca no catálogo os equipamentos do próximo passo.
let coachPick = null;

// Catálogo contextual: no primeiro dia e nas fases guiadas, mostra apenas os equipamentos que
// aparecem na referência ou na alternativa da fase. Isso evita 100 itens para quem só precisa de câmera e monitor.
function phaseCatalogTypes() {
  if (!F || A || SB || SO || (!F.intro && !F.guided)) return null;
  const types = new Set();
  for (const fn of [REFERENCES[F.id], ALTERNATIVES[F.id]]) {
    try { for (const d of fn?.()?.devices || []) types.add(d.type); } catch {}
  }
  return types.size ? types : null;
}

function renderCat() {
  const q = norm(catQ.trim());
  const phaseTypes = phaseCatalogTypes();
  // CAT-08/CAR-12: o cargo do jogador filtra o catálogo. Itens de treino e fixos
  // permanecem liberados para que nenhuma fase guiada fique insolucionável.
  const level = levelFor(C.xp).level;
  // Itens bloqueados continuam VISÍVEIS para fins de descoberta, mas não podem
  // ser adicionados: o catálogo mantém a contagem real e o jogador entende o
  // requisito de cargo. Nenhuma fase guiada perde equipamento necessário.
  const base = (catView === 'team' ? teamAll : catAll).filter((e) => !phaseTypes || phaseTypes.has(e.id));
  const list = base.filter((e) => !q || norm(`${e.name} ${e.desc} ${e.cat} ${e.department} ${e.category} ${e.subcategory} ${(e.roles || []).join(' ')}`).includes(q));
  const html = DEPARTMENTS.map((dept) => {
    const items = list.filter((e) => e.department === dept.id);
    if (!items.length) return '';
    const cats = dept.categories.map((cat) => {
      const its = items.filter((e) => e.category === cat.id);
      return its.length ? `<h3>${esc(cat.name)}</h3>` + its.map((e) => {
        const locked = !equipmentUnlockedFor(C, e, level);
        return `<button class="item${locked ? ' locked' : ''}${coachPick && (e.roles || []).includes(coachPick) ? ' coach-pick' : ''}" data-add="${e.id}"${locked ? ` aria-disabled="true" title="Requer cargo: ${esc(accessTierFor(e))}"` : ''}>${art(e, 56)}<b>${esc(e.name)} <em>${money(e.price)}</em></b><span>${esc(e.desc)}</span><small class="tier">${locked ? '🔒 ' : ''}${esc(e.tier)} · ${esc(e.capacity || e.subcategory)}</small></button>`;
      }).join('') : '';
    }).join('');
    return `<details class="dept" open><summary>${esc(dept.name)} <b>${items.length}</b></summary>${cats}</details>`;
  }).join('');
  $('cat').innerHTML = html || `<p class="catEmpty">${catView === 'team' ? 'Nenhum profissional disponível nesta etapa.' : 'Nenhum equipamento encontrado.'}</p>`;
  const rotulo = catView === 'team' ? 'profissionais' : 'equipamentos';
  const access = unlockReport(catView === 'team' ? teamAll : catAll, C, level).access;
  $('catCount').textContent = `${q ? `${list.length} de ${base.length}` : base.length} ${rotulo}${phaseTypes ? ' · etapa' : ''} · ${access}`;
}
function setCatView(view, render = true) {
  catView = view;
  document.querySelectorAll('#catTabs button').forEach((b) => {
    const on = b.dataset.catview === view;
    b.classList.toggle('on', on);
    b.setAttribute('aria-selected', String(on));
  });
  $('catQ').placeholder = view === 'team' ? 'Buscar profissional…' : 'Buscar equipamento…';
  if (render) renderCat();
}
renderCat();
$('catQ').addEventListener('input', (e) => { catQ = e.target.value; renderCat(); });
document.querySelectorAll('#catTabs button').forEach((b) => b.addEventListener('click', () => setCatView(b.dataset.catview)));
$('cat').addEventListener('click', (e) => {
  const b = e.target.closest('[data-add]');
  if (!b || eatClick) return;
  if (b.getAttribute('aria-disabled') === 'true') { showToast('Equipamento bloqueado: evolua de cargo para usá-lo.'); return; }
  addDevice(b.dataset.add);
});
$('legend').innerHTML = Object.entries(PORTS).map(([k, p]) => `<span style="--c:${p.color}"><i></i>${p.label}</span>`).join('');
// Seletor de dificuldade: muda verba, tolerância de erro e dicas sem trocar a fase.
$('bDiff').innerHTML = DIFFICULTIES.map((d) => `<option value="${esc(d.id)}">${esc(d.name)}</option>`).join('');
$('bDiff').value = D;
$('bDiff').addEventListener('change', (e) => {
  if (A || SB || F.intro || F.guided) return;
  D = e.target.value;
  P = phaseNow();
  save();
  phaseHeader();
  render();
  toast(`Dificuldade: ${diffDef().name}`);
});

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
  const e = CATALOG[type], ports = e.ports;
  const screen = (e.roles || []).some((r) => ['monitor', 'screen', 'return-tv'].includes(r));
  return 60 + (screen ? 24 : 0) + Math.max(1, Math.max(ports.filter((p) => p.dir === 'in').length, ports.filter((p) => p.dir === 'out').length)) * 34;
};
// `at` = [x, y] na bancada (item arrastado do catálogo); sem `at`, procura o primeiro espaço livre visível.
function addDevice(type, at) {
  const d = { uid: `${type}#${++S.seq}`, type };
  [d.x, d.y] = at ? nearSpot(at[0], at[1], estH(type)) : freeSpot(estH(type));
  S.devices.push(d);
  // O cronômetro começa no primeiro equipamento real da campanha, depois do briefing.
  if (montagem && !A && !SB && !SO) { montagemActive = true; montagem.start(); }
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
  toast(`${CATALOG[type].name} na bancada.`);
}
function removeDevice(uid) {
  const d = S.devices.find((d) => d.uid === uid), cab = S.cables.filter((c) => c.from.uid === uid || c.to.uid === uid);
  S.devices = S.devices.filter((x) => x !== d); S.cables = S.cables.filter((c) => !cab.includes(c));
  clearTest(); render();
  toast(`${CATALOG[d.type].name} removido.`, 'Desfazer', () => { S.devices.push(d); S.cables.push(...cab); render(); });
}

/* ---------- render ---------- */
let lastEval = null;
function portHtml(d, p, conn) {
  const t = PORTS[p.type];
  return `<div class="port ${p.dir}${conn.has(p.id) ? ' on' : ''}" tabindex="0" data-uid="${esc(d.uid)}" data-port="${p.id}" data-type="${p.type}" data-dir="${p.dir}" style="--c:${t.color}" title="${esc(t.cable + ': ' + t.desc)}"><i></i><span>${esc(p.label)}${p.req ? '' : ''}</span></div>`;
}
function render() {
  hideConnectError();
  const ev = SO ? evaluateSos(CATALOG, S, SO) : SB ? evaluateSandbox(CATALOG, S) : A ? evaluateAcademy(CATALOG, S, A) : evaluate(CATALOG, S, P, { owned: ownedGear() }); lastEval = ev;
  board.querySelectorAll('.dev').forEach((el) => el.remove());
  const frag = document.createDocumentFragment();
  for (const d of S.devices) {
    const e = CATALOG[d.type], conn = new Set(S.cables.flatMap((c) => [c.from.uid === d.uid ? c.from.port : null, c.to.uid === d.uid ? c.to.port : null]));
    const miss = ev.active.get(d.uid) ? [] : missing(CATALOG, S, d.uid, ev.active);
    const el = document.createElement('div');
    el.className = `dev${e.fixed ? ' fixed' : ''}${miss.length ? ' off' : ''}`;
    el.dataset.uid = d.uid; el.style.left = d.x + 'px'; el.style.top = d.y + 'px';
    const ins = e.ports.filter((p) => p.dir === 'in').map((p) => portHtml(d, p, conn)).join('');
    const outs = e.ports.filter((p) => p.dir === 'out').map((p) => portHtml(d, p, conn)).join('');
    const screen = (e.roles || []).some((r) => ['monitor', 'screen', 'return-tv'].includes(r));
    let sig = '';
    if (screen) {
      const src = [...sourcesOf(CATALOG, S, d.uid, ev.active)];
      const names = src.map((u) => S.devices.find((x) => x.uid === u)).filter(Boolean).map((x) => CATALOG[x.type].name);
      sig = `<div class="sig ${ev.active.get(d.uid) && names.length ? 'on' : 'off'}">${names.length ? `Sinal: ${esc(names.slice(0, 2).join(' + '))}` : 'Sem sinal'}</div>`;
    }
    el.innerHTML = `<div class="hd">${art(e, 34)}<b>${esc(e.name)}</b><button class="info" data-inspect="${esc(d.uid)}" aria-label="Inspecionar ${esc(e.name)}" title="Inspecionar equipamento">i</button>${e.fixed ? '' : '<button class="x" aria-label="Remover">×</button>'}</div>`
      + (miss.length ? `<div class="warn">${esc(miss.join(' · '))}</div>` : '')
      + sig
      + (e.ports.length ? `<div class="ports"><div class="col">${ins}</div><div class="col">${outs}</div></div>` : `<div class="note">${esc(e.desc)}</div>`);
    frag.append(el);
  }
  board.append(frag); fitBoard();
  applyHint();
  drawWires(); panel(ev); save();
}
function dotPos(uid, port) {
  const el = board.querySelector(`.port[data-uid="${CSS.escape(uid)}"][data-port="${port}"] i`);
  if (!el) return null;
  const r = el.getBoundingClientRect(), b = board.getBoundingClientRect();
  const z = getBoardZoom()?.zoom() || 1;
  return [(r.left - b.left + r.width / 2) / z, (r.top - b.top + r.height / 2) / z];
}
const curve = ([x1, y1], [x2, y2]) => { const dx = Math.max(50, Math.abs(x2 - x1) / 2); return `M${x1} ${y1}C${x1 + dx} ${y1},${x2 - dx} ${y2},${x2} ${y2}`; };
let flowing = new Set();
// Filtro visual dos cabos: só decide o que é desenhado; S.cables nunca é alterado.
let cableFilter = 'all';
// Chicote: só visual. As dobras ficam em S.cables[i].bend e são serializadas pelo save().
let harnessOn = false;
// Cabos contornando os cards (route.js): a saída (from) fica na direita do card, a entrada (to) na esquerda.
// Recalcula tudo a cada desenho, menos durante o arrasto de um card (`dragUid`): aí os cabos desse card
// viram curva (fluido) e os outros mantêm a última rota; no fim do arrasto, recalcula.
// Sem rota (caso degenerado), o cabo cai para a curva.
let routes = new Map();
function drawWires(dragUid) {
  const shown = cableFilter === 'all' ? S.cables : filterCables(S.cables, cableFilter);
  const ends = new Map(), list = [];
  for (const c of shown) {
    const a = dotPos(c.from.uid, c.from.port), b = dotPos(c.to.uid, c.to.port);
    if (!a || !b) continue;
    ends.set(c.id, [a, b]);
    // from/to/type mandam só para o chicote reconhecer cabos do mesmo fluxo; bends são do estado.
    list.push({ id: c.id, from: c.from, to: c.to, type: c.type, bend: c.bend,
      a: { x: a[0], y: a[1], side: 'right' }, b: { x: b[0], y: b[1], side: 'left' } });
  }
  if (!dragUid) {
    const boxes = [...board.querySelectorAll('.dev')].map((el) => ({ id: el.dataset.uid, x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight }));
    try { routes = routeCables(boxes, list, { harness: harnessOn }); } catch { routes = new Map(); }
  }
  const paths = shown.map((c) => {
    const e = ends.get(c.id);
    if (!e) return '';
    const [a, b] = e, pts = dragUid && (c.from.uid === dragUid || c.to.uid === dragUid) ? null : routes.get(c.id);
    const col = PORTS[c.type].color;
    return `<path d="${pts ? roundedPath(pts) : curve(a, b)}" stroke="${col}" style="color:${col}" class="${c.type === 'rf' ? 'rf' : ''}${flowing.has(c.id) ? ' flow' : ''}" data-cable="${esc(c.id)}"><title>${esc(PORTS[c.type].cable)} · clique para tirar, duplo clique para criar uma dobra</title></path>`;
  }).join('');
  // Alça da dobra: faz parte do SVG da bancada, então acompanha rolagem e redesenho.
  const handles = shown.map((c) => {
    const p = cableBendPoints(c)[0];
    if (!p || !ends.has(c.id)) return '';
    if (dragUid && (c.from.uid === dragUid || c.to.uid === dragUid)) return '';
    const label = `Ponto de dobra do cabo ${PORTS[c.type]?.cable || c.type}. Setas movem 20 pixels, Delete remove a dobra.`;
    return `<g class="bend-handle" data-bend="${esc(c.id)}" tabindex="0" role="button" aria-label="${esc(label)}" transform="translate(${p.x},${p.y})"><circle class="hit" r="15"></circle><circle class="ring" r="7"></circle><circle class="core" r="2.5"></circle></g>`;
  }).join('');
  wiresSvg.innerHTML = paths + handles;
  updateFinish();
}

/* ---------- ponto de dobra ajustável (#23) ---------- */
const boardPoint = (e) => {
  const zoom = getBoardZoom();
  if (zoom) return zoom.toWorld(e.clientX, e.clientY);
  const b = board.getBoundingClientRect();
  return [e.clientX - b.left, e.clientY - b.top];
};
// Substitui o cabo pelo índice, preservando ordem, id, portas e todas as outras propriedades.
const replaceCable = (id, fn) => {
  const i = S.cables.findIndex((c) => c.id === id);
  if (i < 0) return false;
  const next = fn(S.cables[i]);
  if (next === S.cables[i]) return false;
  S.cables[i] = next;
  return true;
};
const refocusBend = (id) => {
  wiresSvg.querySelector(`.bend-handle[data-bend="${CSS.escape(id)}"]`)?.focus();
};
let bendDrag = null, cableRemoveTimer = null;

// Arrastar a alça: atualiza só cable.bend e redesenha; o save acontece ao soltar.
wiresSvg.addEventListener('pointerdown', (e) => {
  const h = e.target.closest('.bend-handle');
  if (!h) return;
  e.preventDefault(); e.stopPropagation();
  bendDrag = { id: h.dataset.bend };
});
addEventListener('pointermove', (e) => {
  if (!bendDrag) return;
  const [x, y] = boardPoint(e);
  const px = Math.max(0, Math.min(BOARD_W, x)), py = Math.max(0, Math.min(BOARD_H, y));
  if (replaceCable(bendDrag.id, (c) => moveBend(c, px, py))) drawWires();
});
addEventListener('pointerup', () => {
  if (!bendDrag) return;
  bendDrag = null; save();
});

// Teclado: setas movem 20 px, Delete/Backspace remove a dobra. O foco volta para a alça.
wiresSvg.addEventListener('keydown', (e) => {
  const h = e.target.closest('.bend-handle');
  if (!h) return;
  const id = h.dataset.bend;
  const step = { ArrowLeft: [-20, 0], ArrowRight: [20, 0], ArrowUp: [0, -20], ArrowDown: [0, 20] }[e.key];
  if (step) {
    e.preventDefault(); e.stopPropagation();
    const moved = replaceCable(id, (c) => {
      const p = cableBendPoints(c)[0];
      return p ? moveBend(c, p.x + step[0], p.y + step[1]) : c;
    });
    if (moved) { drawWires(); refocusBend(id); save(); }
    return;
  }
  if (e.key === 'Delete' || e.key === 'Backspace') {
    e.preventDefault(); e.stopPropagation();
    if (replaceCable(id, clearBend)) { drawWires(); toast('Dobra removida.'); save(); }
  }
});

// Próximo passo do instrutor: usa o primeiro requisito que ainda falha.
// Quando a tela de destino já está na bancada, destaca a fonte que falta (ex.: câmera no monitor).
/* ---------- ferramentas da bancada: organizar, filtrar cabos e acabamento ---------- */
// Selo informativo: comprimento aproximado e cruzamentos do desenho. Nunca entra em stars().
function updateFinish() {
  const el = $('finishBadge');
  if (!el) return;
  const stats = layoutStats(S.devices, S.cables);
  const length = stats.length >= 1000 ? `${(stats.length / 1000).toFixed(1).replace('.', ',')}k` : String(stats.length);
  const crossings = `${stats.intersections} ${stats.intersections === 1 ? 'cruzamento' : 'cruzamentos'}`;
  el.textContent = `Acabamento: ${length} · ${crossings}`;
  el.dataset.length = String(stats.length);
  el.dataset.crossings = String(stats.intersections);
  el.title = 'Informativo: comprimento aproximado dos cabos e cruzamentos no desenho. Não altera estrelas.';
  el.setAttribute('aria-label', `Acabamento informativo: comprimento aproximado ${stats.length} e ${crossings}. Não altera estrelas.`);
}
function syncCableFilter() {
  document.querySelectorAll('[data-cable-filter]').forEach((b) => {
    const on = b.dataset.cableFilter === cableFilter;
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', String(on));
  });
  drawWires();
}
document.querySelectorAll('[data-cable-filter]').forEach((b) => {
  b.addEventListener('click', () => {
    const next = b.dataset.cableFilter;
    if (!next || next === cableFilter) return;
    cableFilter = next;
    syncCableFilter();
  });
});
// Chicote = só desenho: offsets determinísticos por ordem do cabo dentro do mesmo fluxo.
// Nada aqui toca S.cables, ids ou conexões; ai que reside a dobra salva.
const syncHarness = () => {
  const b = $('bHarness');
  if (!b) return;
  b.classList.toggle('on', harnessOn);
  b.setAttribute('aria-pressed', String(harnessOn));
  drawWires();
};
$('bHarness')?.addEventListener('click', () => {
  harnessOn = !harnessOn;
  syncHarness();
  toast(harnessOn ? 'Chicote ativado: cabos do mesmo fluxo levemente separados no desenho.' : 'Chicote desativado.', null, null, false, 2400);
});

// Organizar só troca x/y dos equipamentos; as dobras dos cabos (e as conexões) ficam intactas.
function organizeBoard() {
  const laid = organizeLayout(S.devices, CATALOG, { width: BOARD_W, height: BOARD_H });
  const byUid = new Map(laid.map((d) => [d.uid, d]));
  for (const d of S.devices) {
    const p = byUid.get(d.uid);
    if (p) { d.x = p.x; d.y = p.y; }
  }
  clearTest();
  render();
  toast('Bancada organizada: palco à esquerda, house mix no centro, saída à direita.');
}
$('bOrganize').onclick = organizeBoard;

/* ---------- seleção múltipla, alinhar e distribuir (#23) ---------- */
function paintSelection() {
  board.querySelectorAll('.dev').forEach((el) => el.classList.toggle('sel', selected.has(el.dataset.uid)));
  const n = selected.size;
  const count = $('selCount');
  if (count) count.textContent = n ? `${n} selecionado${n > 1 ? 's' : ''}` : '';
  for (const id of ['bAlignL', 'bAlignC', 'bAlignR', 'bDistX', 'bSelClear']) {
    const b = $(id);
    if (b) b.disabled = n < 2;
  }
}
function selectedLayout(fn) {
  const sized = S.devices.map((d) => {
    const el = board.querySelector(`.dev[data-uid="${CSS.escape(d.uid)}"]`);
    return { ...d, w: el?.offsetWidth || 210, h: el?.offsetHeight || 160 };
  });
  const out = fn(sized);
  const byUid = new Map(out.map((d) => [d.uid, d]));
  for (const d of S.devices) {
    const p = byUid.get(d.uid);
    if (p) { d.x = p.x; d.y = p.y; }
  }
  clearTest(); render(); paintSelection(); save();
  toast('Seleção alinhada. Cabos e conexões não mudaram.');
}
$('bAlignL') && ($('bAlignL').onclick = () => selectedLayout((ds) => alignSelection(ds, selected, 'left')));
$('bAlignC') && ($('bAlignC').onclick = () => selectedLayout((ds) => alignSelection(ds, selected, 'center')));
$('bAlignR') && ($('bAlignR').onclick = () => selectedLayout((ds) => alignSelection(ds, selected, 'right')));
$('bDistX') && ($('bDistX').onclick = () => selectedLayout((ds) => distributeSelection(ds, selected, 'x')));
$('bSelClear') && ($('bSelClear').onclick = () => { selected = new Set(); paintSelection(); });
board.addEventListener('click', (e) => {
  if (!e.shiftKey || e.target.closest('.port')) return;
  const el = e.target.closest('.dev');
  if (!el) return;
  e.preventDefault(); e.stopPropagation();
  selected = toggleSelection(selected, el.dataset.uid, { additive: true });
  paintSelection();
});

function coachRoleOf(req) {
  const c = req.check;
  if (!c || c.type === 'budget' || c.type === 'allActive') return null;
  if (c.type === 'monitor') return c.role ?? 'monitor';
  if (c.type === 'fed') {
    const temMic = S.devices.some((d) => (CATALOG[d.type].roles || []).includes('mic'));
    return temMic ? c.role : 'mic';
  }
  if (c.type === 'shows') {
    const temTela = S.devices.some((d) => (CATALOG[d.type].roles || []).includes(c.role));
    return temTela ? c.source : c.role;
  }
  return c.role || c.per || null;
}
let coachLast = null;
// Explicação extra quando um encaixe é recusado; some na próxima ação correta.
let coachFeedback = '';
function coachHighlight(step, req) {
  const model = step?.equipamento ? CATALOG[step.equipamento] : null;
  if (model && !model.fixed && model.roles?.length) return model.roles[0];
  return coachRoleOf(req);
}
function coachUI(ev) {
  const box = $('coach');
  if (!box) return;
  if ((!F.intro && !F.guided) || A || SB || SO) {
    box.hidden = true;
    if (coachPick !== null) { coachPick = null; coachLast = null; coachFeedback = ''; renderCat(); }
    return;
  }
  box.hidden = false;
  const feitos = ev.reqs.filter((r) => r.ok).length;
  const falta = ev.reqs.find((r) => !r.ok);
  if (!falta) {
    box.classList.add('ok');
    $('coachTitle').textContent = 'Instrutor técnico · bancada pronta';
    $('coachMsg').textContent = 'Todos os passos estão verdes. Clique em Testar transmissão para concluir a etapa.';
    $('coachProg').textContent = `${F.steps?.length ? F.steps.length : ev.reqs.length}/${F.steps?.length || ev.reqs.length} passos`;
    coachPick = null; coachFeedback = '';
    if (coachLast !== 'ok') { coachLast = 'ok'; renderCat(); }
    return;
  }
  box.classList.remove('ok');
  // Briefing guiado real: o passo só avança quando evaluate() confirma a ação.
  // O próprio motor (canConnect) já recusa cabos errados; o coach nunca liga nada sozinho.
  const step = F.steps ? firstPendingStep(F, ev) : null;
  const stepIndex = step ? F.steps.filter((s) => stepDone(s, ev)).length : 0;
  const total = F.steps?.length || ev.reqs.length;
  const req = step ? ev.reqs.find((r) => r.id === step.id) : falta;
  if (step) {
    $('coachTitle').textContent = `Instrutor técnico · passo ${stepIndex + 1} de ${total}`;
    const porta = step.porta ? ` Porta: ${step.porta}.` : '';
    $('coachMsg').textContent = `${step.action}${porta} ${coachFeedback || step.feedback}${coachFeedback ? ` ${step.feedback}` : ''}`;
    $('coachProg').textContent = `${stepIndex}/${total} passos concluídos`;
  } else {
    $('coachTitle').textContent = `Instrutor técnico · passo ${feitos + 1} de ${total}`;
    $('coachMsg').textContent = `${falta.label}: ${falta.hint}`;
    $('coachProg').textContent = `${feitos}/${total} passos concluídos`;
  }
  const pick = step ? coachHighlight(step, req) : coachRoleOf(falta);
  if (pick !== coachLast || pick !== coachPick) {
    coachLast = pick; coachPick = pick;
    const ehProfissional = pick && teamAll.some((e) => (e.roles || []).includes(pick));
    const quer = ehProfissional ? 'team' : 'equip';
    if (catView !== quer) setCatView(quer, false);
    renderCat();
  }
}
function panel(ev) {
  const done = ev.reqs.filter((r) => r.ok).length, total = ev.reqs.length;
  $('reqCount').textContent = `${done}/${total}`;
  $('reqBar').firstElementChild.style.width = (total ? (done / total) * 100 : 0) + '%';
  $('reqBar').setAttribute('aria-valuemax', total); $('reqBar').setAttribute('aria-valuenow', done);
  $('reqs').innerHTML = ev.reqs.map((r, i) => `<li data-i="${i}" class="${r.ok ? 'ok' : ''}"><span class="s"></span><span>${esc(r.label)}</span><span class="d">${esc(r.detail || '')}</span></li>`).join('');
  const b = bill(CATALOG, S, { owned: ownedGear() });
  const over = P.budget != null && b.total > P.budget;
  $('tot').innerHTML = esc(money(b.total)) + (P.budget != null ? ` <small>de ${esc(money(P.budget))}</small>` : '');
  $('tot').classList.toggle('over', over);
  const cb = $('costBar');
  cb.hidden = P.budget == null;
  if (P.budget != null) {
    cb.firstElementChild.style.width = Math.min(100, (b.total / P.budget) * 100) + '%';
    cb.classList.toggle('over', over);
    cb.setAttribute('aria-valuemax', P.budget); cb.setAttribute('aria-valuenow', Math.min(b.total, P.budget));
    const pr = P.budget - b.total;
    $('profit').textContent = !b.items ? 'Monte o setup para ver o lucro previsto' : pr >= 0 ? `Lucro previsto: ${money(pr)}` : `Prejuízo: ${money(-pr)} (estourou a verba)`;
    $('profit').classList.toggle('neg', pr < 0);
  } else $('profit').textContent = '';
  mistUI(); cardUI(); renderLastErrors();
  $('totNote').textContent = `${b.items} itens · equipamentos ${money(b.gear)} · cabos ${money(b.cableCost)}`;
  const rows = Object.entries(b.cables);
  $('cables').innerHTML = rows.length ? rows.map(([t, n]) => `<li><span>${esc(PORTS[t].cable)}</span><b>${n}×</b></li>`).join('') : '<li><span style="color:var(--mute)">Nenhum cabo ainda</span></li>';
  railSummary(done, total, b.total, over);
  coachUI(ev);
}
// Resumo do checklist recolhido: trilho vertical (desktop) e texto no botão (celular).
function railSummary(done, total, cost, over) {
  const num = (n) => Math.abs(n).toLocaleString('pt-BR');
  const pct = total ? (done / total) * 100 : 0, hasBudget = P.budget != null;
  $('railSide').innerHTML = `<div class="rs${total && done === total ? ' done' : ''}"><b>${esc(`${done}/${total}`)}</b><small>itens</small></div>`
    + `<span class="vbar"><i style="height:${pct}%"></i></span>`
    + `<div class="rs${over ? ' over' : ''}"><small>$</small><b>${esc(num(cost))}</b>${hasBudget ? `<small>de ${esc(num(P.budget))}</small>` : ''}</div>`
    + (hasBudget ? `<span class="vbar${over ? ' over' : ''}"><i style="height:${Math.min(100, (cost / P.budget) * 100)}%"></i></span>` : '')
    + '<span class="vt">Checklist</span>';
  $('tSideSum').innerHTML = `${esc(`${done}/${total}`)} · <span class="${over ? 'over' : ''}">${esc(money(cost))}</span>`;
  sideSum = `${done} de ${total} itens, custo ${money(cost)}${hasBudget ? ` de ${money(P.budget)}` : ''}${over ? ', verba estourada' : ''}`;
  labelPane('side');
}

/* ---------- erros de conexão: contador e histórico dos encaixes recusados ---------- */
const tolerance = () => P.stars?.mistakes ?? 0;
const mistCount = (n, t) => `Erros de conexão: ${n} de ${t} ${t === 1 ? 'tolerado' : 'tolerados'}`;
const MIST_WHY = 'Encaixe recusado não fica na bancada: sua montagem não tem esse cabo. Conta só para a 3ª estrela.';
// Lista do histórico (mais recente primeiro). Bancadas antigas podem ter erros contados sem detalhe.
function mistList() {
  const log = S.mistakeLog || [], n = S.mistakes || 0;
  const items = log.slice().reverse().map((m) => `<li><b>${esc(m.from.name)} (${esc(m.from.port)}) → ${esc(m.to.name)} (${esc(m.to.port)})</b>${esc(m.msg)}</li>`).join('');
  const extra = n > log.length ? `<p class="mlog-note">${n - log.length} ${n - log.length === 1 ? 'erro anterior' : 'erros anteriores'} sem detalhe (o histórico guarda os últimos 20).</p>` : '';
  return (items ? `<ul class="mlog">${items}</ul>` : '') + extra;
}
let mistOpen = false;
function mistUI() {
  const n = S.mistakes || 0, t = tolerance(), b = $('mist');
  b.textContent = mistCount(n, t);
  b.classList.toggle('over', n > t);
  b.setAttribute('aria-expanded', String(mistOpen));
  b.title = n ? 'Ver os encaixes recusados' : 'Nenhum encaixe recusado nesta bancada';
  $('mistLog').hidden = !mistOpen;
  if (mistOpen) $('mistLog').innerHTML = (n ? mistList() : '<p class="mlog-note">Nenhum encaixe recusado. Erro de conexão é ligar tipo errado (ex. HDMI em SDI) ou saída com saída.</p>')
    + (n ? `<p class="mlog-note">${esc(MIST_WHY)}</p>` : '');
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

/* ---------- conexão recusada: diagnóstico curto e dica progressiva (#20) ---------- */
// Memória da sessão (não persiste): os últimos 5 encaixes recusados, com origem, destino e motivo.
// O contador de estrelas continua sendo só S.mistakes/logMistake; isto é apoio didático.
const recentErrors = [];
const errorTries = new Map();
// Exposto só para inspeção/QA: cópia dos últimos 5 erros, sem persistir no save.
if (typeof window !== 'undefined' && window.OnAirBench) {
  Object.defineProperty(window.OnAirBench, 'lastErrors', { get: () => recentErrors.slice(), configurable: true });
}

const errorSide = (ref) => {
  const device = S.devices.find((x) => x.uid === ref.uid);
  const definition = device && CATALOG[device.type];
  const port = definition?.ports.find((p) => p.id === ref.port);
  return {
    uid: ref.uid,
    name: definition?.name || ref.uid,
    port: port?.label || ref.port,
    type: port?.type || ref.type || '',
    dir: port?.dir || ref.dir || ''
  };
};
const shortReason = (msg) => String(msg || 'Conexão recusada.').replace(/\s*Use [^.]+\.\s*$/, '').trim() || 'Conexão recusada.';
const errorKey = (a, b) => [`${a.uid}:${a.port}`, `${b.uid}:${b.port}`].sort().join('|');

// Sugestão derivada do próprio motor/catálogo (canConnect manda "Use ..." quando conhece o caso).
function suggestionFor(a, b, result) {
  const from = errorSide(a), to = errorSide(b);
  if (result.reason === 'type') {
    const direct = String(result.msg || '').match(/Use [^.]+\./);
    if (direct) return direct[0];
    const out = from.dir === 'out' ? from : to, input = from.dir === 'out' ? to : from;
    const converter = Object.values(CATALOG).find((e) => (e.roles || []).includes('converter')
      && e.ports.some((p) => p.dir === 'in' && p.type === out.type)
      && e.ports.some((p) => p.dir === 'out' && p.type === input.type));
    if (converter) return `Use um conversor ${PORTS[out.type].label} → ${PORTS[input.type].label} (ex.: ${converter.name}).`;
    return `Ligue uma saída ${PORTS[out.type].label} numa entrada ${PORTS[out.type].label} (mesmo tipo).`;
  }
  if (result.reason === 'dir') return 'Ligue uma saída numa entrada.';
  if (result.reason === 'busy') return 'Escolha uma porta livre do mesmo tipo ou remova o cabo que já está nela.';
  if (result.reason === 'self') return 'Escolha outro equipamento para a outra ponta do cabo.';
  return 'Atualize a bancada e tente de novo.';
}

function explanationFor(a, b, result) {
  const from = errorSide(a), to = errorSide(b);
  if (result.reason === 'type') {
    const pf = PORTS[from.type], pt = PORTS[to.type];
    const pd = from.dir === 'out' ? [pf, pt] : [pt, pf];
    if (pd[0] && pd[1]) return `${pd[0].label} e ${pd[1].label} são padrões diferentes e não encaixam um no outro. ${pd[0].label}: ${pd[0].desc} ${pd[1].label}: ${pd[1].desc}`;
    return 'Os dois conectores são de tipos diferentes e não encaixam diretamente.';
  }
  if (result.reason === 'dir') {
    const dir = from.dir === 'out' ? 'saídas' : 'entradas';
    return `As duas portas são ${dir}. O sinal precisa sair de uma saída e entrar numa entrada; duas portas do mesmo sentido não fecham o caminho.`;
  }
  if (result.reason === 'busy') return `Cada porta aceita um cabo por vez, e esta já está ocupada. Remova o cabo atual ou use outra porta do mesmo tipo.`;
  if (result.reason === 'self') return 'Um cabo liga dois equipamentos diferentes; não dá para fechar o sinal no mesmo aparelho.';
  return 'A porta usada não está mais disponível na bancada.';
}

// Próximo problema real do checklist, reutilizando findProblem (o mesmo motor da carta de ajuda).
function nextProblemMessage() {
  if (A || SB || SO || !P?.requirements) return '';
  try {
    const problem = findProblem(CATALOG, S, P, { owned: ownedGear() });
    if (!problem) return '';
    const device = problem.uid && S.devices.find((d) => d.uid === problem.uid);
    const name = device && CATALOG[device.type]?.name;
    return name ? `${problem.msg} (${name})` : problem.msg;
  } catch { return ''; }
}

function renderLastErrors() {
  const wrap = $('lastErrorsWrap'), list = $('lastErrors');
  if (!wrap || !list) return;
  wrap.hidden = recentErrors.length === 0;
  const summary = wrap.querySelector('summary');
  if (summary) summary.textContent = `Últimos erros (${recentErrors.length})`;
  list.innerHTML = recentErrors.map((e) => `<li><b>${esc(e.from.name)} (${esc(e.from.port)}) → ${esc(e.to.name)} (${esc(e.to.port)})</b><span>${esc(e.short)}</span></li>`).join('');
}

function rememberError(from, to, result) {
  recentErrors.unshift({ from, to, reason: result.reason, short: shortReason(result.msg) });
  recentErrors.splice(5);
  renderLastErrors();
}

function hideConnectError() {
  const panel = $('connPanel');
  if (panel) panel.hidden = true;
}

function showConnectError(a, b, result) {
  hideToast();
  const from = errorSide(a), to = errorSide(b);
  const key = errorKey(a, b);
  const tries = (errorTries.get(key) || 0) + 1;
  errorTries.set(key, tries);
  const long = tries >= 2;
  const next = long ? nextProblemMessage() : '';

  $('cpFrom').textContent = `${from.name} · ${from.port}`;
  $('cpTo').textContent = `${to.name} · ${to.port}`;
  $('cpReason').textContent = shortReason(result.msg);
  $('cpLong').textContent = explanationFor(a, b, result);
  $('cpSuggest').textContent = suggestionFor(a, b, result);
  $('cpNext').textContent = next ? `Próximo passo da bancada: ${next}` : '';
  $('cpLevel').textContent = long ? 'Dica completa' : 'Primeira tentativa';
  $('cpLongWrap').hidden = !long;
  $('cpSuggestWrap').hidden = !long;
  $('cpNext').hidden = !next;
  const panel = $('connPanel');
  panel.dataset.level = long ? 'long' : 'short';
  panel.dataset.reason = result.reason || '';
  panel.hidden = false;
  // Aviso curto continua saindo no toast para leitores de tela e para o fluxo antigo de QA;
  // o painel ao lado guarda a explicação completa e a dica progressiva.
  toast(shortReason(result.msg), null, null, true, 3200);
  rememberError(from, to, result);
}
$('cpClose').addEventListener('click', hideConnectError);

/* ---------- cartas de ajuda ---------- */
const NO_CARDS = 'Ganhe cartas fechando fases com 3 estrelas.';
function cardUI() {
  const n = cardsOf(C), b = $('bCard');
  b.querySelector('.ic').innerHTML = icon('helpCard', 20);
  $('bCardLbl').textContent = `Usar carta de ajuda (${n})`;
  b.setAttribute('aria-disabled', String(n <= 0));
  $('cardNote').textContent = n > 0 ? 'Mostra na bancada o primeiro problema da montagem. Não tira estrela.' : NO_CARDS;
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
  if (cardsOf(C) <= 0) { toast(NO_CARDS); return; }
  const p = findProblem(CATALOG, S, P, { owned: ownedGear() });
  $('result').classList.remove('show');
  if (!p) { toast('Tudo certo: teste a transmissão.'); return; }
  const r = useCard(C);
  if (!r.ok) { toast(NO_CARDS); return; }
  C = r.career; saveCareer(); careerBtn(); cardUI();
  const left = cardsOf(C), tail = left === 0 ? ' Era sua última carta.' : ` ${left === 1 ? 'Resta' : 'Restam'} ${cardLabel(left)}.`;
  const dot = (t) => /[.!?]$/.test(t) ? t : t + '.';
  // 'inactive' traz só o motivo ("Sem energia"): o nome do equipamento vem na frente.
  const pd = p.uid && S.devices.find((x) => x.uid === p.uid);
  // 'budget': valores formatados na moeda do jogo (o motor manda números crus).
  const cost = bill(CATALOG, S, { owned: ownedGear() }).total;
  const msg = dot(p.kind === 'inactive' && pd ? `${CATALOG[pd.type].name}: ${p.msg}`
    : p.kind === 'budget' && P.budget != null && cost > P.budget ? `Custo ${money(cost)} acima da verba de ${money(P.budget)}. Procure um caminho mais barato`
    : p.msg);
  const behavior = reduceMotion() ? 'auto' : 'smooth';
  const ev = evaluate(CATALOG, S, P, { owned: ownedGear() });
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
    const items = [...$('cat').querySelectorAll('[data-add]')].filter((b) => p.role && CATALOG[b.dataset.add]?.roles.includes(p.role));
    items.forEach((b) => b.classList.add('hint'));
    if (items[0]) { items[0].scrollIntoView({ block: 'nearest', inline: 'nearest', behavior }); items[0].focus({ preventScroll: true }); }
    else $('reqs').querySelector('li.hint')?.scrollIntoView({ block: 'nearest', behavior });
  } else if (p.kind === 'budget') {
    openPane('side');
    setHint({}); $('money').classList.add('hint');
    $('money').scrollIntoView({ block: 'nearest', behavior });
  }
  toast(`Carta de ajuda: ${msg}${tail}`, 'Entendi', null, false, 9000);
}

/* ---------- painéis recolhíveis (catálogo e checklist) ---------- */
const LAYOUT_KEY = 'onair-layout-v1';
let L = { cat: true, side: true }, sideSum = '';
try { const raw = JSON.parse(localStorage.getItem(LAYOUT_KEY)); if (raw && typeof raw === 'object') L = { cat: raw.cat !== false, side: raw.side !== false }; } catch {}
const PANES = {
  cat: { btn: $('tCat'), body: $('cat'), rail: $('railCat'), name: 'catálogo', key: '[' },
  side: { btn: $('tSide'), body: $('sideBody'), rail: $('railSide'), name: 'checklist', key: ']' }
};
function labelPane(k) {
  const p = PANES[k], open = L[k], label = `${open ? 'Ocultar' : 'Mostrar'} ${p.name}`;
  p.btn.setAttribute('aria-expanded', String(open));
  p.btn.setAttribute('aria-label', label + (!open && k === 'side' && sideSum ? ` (${sideSum})` : ''));
  p.btn.title = `${label} (atalho ${p.key})`;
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
  syncPane(k);
  try { localStorage.setItem(LAYOUT_KEY, JSON.stringify(L)); } catch {}
  redrawSoon();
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
  const t = e.target;
  if (t?.closest?.('input,select,textarea') || t?.isContentEditable || document.querySelector('.modal.show')) return;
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
    showConnectError(a, b, r);
    // Erro não trava: o coach explica o passo e a bancada continua livre para corrigir.
    if (F.steps && !A && !SB && !SO) {
      const pending = firstPendingStep(F, lastEval || evaluate(CATALOG, S, P, { owned: ownedGear() }));
      if (pending) { coachFeedback = pending.feedback; coachUI(lastEval || evaluate(CATALOG, S, P, { owned: ownedGear() })); }
    }
    return;
  }
  coachFeedback = '';
  S.cables.push(r.cable); hideConnectError(); clearTest(); render();
}
board.addEventListener('pointerdown', (e) => {
  hideConnectError();
  if (e.target.closest('[data-inspect]')) return;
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
    const [wx, wy] = boardPoint(e);
    drag = { el, d, ox: wx - d.x, oy: wy - d.y };
    el.style.zIndex = 3; hd.style.cursor = 'grabbing';
    return;
  }
  if (pending && !e.target.closest('path')) { pending = null; markCompat(null); hidePendingToast(); }
});
addEventListener('pointermove', (e) => {
  if (drag) {
    const maxX = BOARD_W - CARD_W, maxY = Math.max(0, board.offsetHeight - 80);
    const [wx, wy] = boardPoint(e);
    const p = snapPosition(
      Math.max(0, Math.min(maxX, wx - drag.ox)),
      Math.max(0, Math.min(maxY, wy - drag.oy))
    );
    drag.d.x = Math.max(0, Math.min(maxX, p.x)); drag.d.y = Math.max(0, Math.min(maxY, p.y));
    drag.el.style.left = drag.d.x + 'px'; drag.el.style.top = drag.d.y + 'px'; drawWires(drag.d.uid);
  } else if (wire) {
    if (Math.hypot(e.clientX - wire.sx, e.clientY - wire.sy) > 6) wire.moved = true;
    const end = boardPoint(e);
    const [a, z] = wire.ref.dir === 'out' ? [wire.start, end] : [end, wire.start];
    tempSvg.innerHTML = `<path d="${curve(a, z)}" fill="none" stroke="${PORTS[wire.ref.type].color}" stroke-width="4" stroke-dasharray="8 6" stroke-linecap="round"/>`;
  }
});
function endDrag() { if (!drag) return; drag.el.style.zIndex = ''; drag.el.querySelector('.hd').style.cursor = ''; drag = null; drawWires(); save(); }
// O navegador cancelou o ponteiro (drag nativo, gesto do sistema, janela perdeu o foco): encerra arrasto e cabo sem ligar nada.
function cancelPointer() {
  if (bendDrag) { bendDrag = null; save(); }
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
  else if (!w.moved) { pending = w.ref; markCompat(w.ref); toast(`${PORTS[w.ref.type].label} selecionada. Toque na porta de destino.`); tPending = true; }
  else markCompat(null);
});
board.addEventListener('click', (e) => {
  const info = e.target.closest('[data-inspect]');
  if (info) {
    const uid = info.dataset.inspect;
    const dev = S.devices.find((d) => d.uid === uid);
    if (!dev) return;
    openInspectorWithSlides({ type: dev.type, uid });
    return;
  }
  const x = e.target.closest('.x');
  if (x) { removeDevice(x.closest('.dev').dataset.uid); return; }
  const p = e.target.closest('path[data-cable]');
  if (p && e.detail < 2) {
    // A remoção é adiada para o duplo clique (criar dobra) poder cancelá-la.
    const c = S.cables.find((k) => k.id === p.dataset.cable);
    if (!c) return;
    if (cableRemoveTimer) clearTimeout(cableRemoveTimer);
    cableRemoveTimer = setTimeout(() => {
      cableRemoveTimer = null;
      const i = S.cables.indexOf(c);
      if (i < 0) return;
      S.cables.splice(i, 1); clearTest(); render();
      toast(`${PORTS[c.type].cable} removido.`, 'Desfazer', () => { S.cables.push(c); render(); });
    }, 350);
  }
});
// Duplo clique no cabo cria (ou reposiciona) a dobra no ponto clicado.
board.addEventListener('dblclick', (e) => {
  const p = e.target.closest('path[data-cable]');
  if (!p) return;
  e.preventDefault(); e.stopPropagation();
  if (cableRemoveTimer) { clearTimeout(cableRemoveTimer); cableRemoveTimer = null; }
  const id = p.dataset.cable, [x, y] = boardPoint(e);
  if (replaceCable(id, (c) => addBend(c, x, y))) {
    drawWires(); save(); refocusBend(id);
    toast('Dobra criada: arraste a alça, use as setas ou Delete para removê-la.', null, null, false, 2600);
  }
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
  g.innerHTML = `<div class="hd">${art(e, 34)}<b>${esc(e.name)}</b></div>`;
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
  const [wx, wy] = boardPoint({ clientX: x, clientY: y });
  c.spot = nearSpot(wx, wy, estH(c.type));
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
    const [wx, wy] = boardPoint({ clientX: c.x, clientY: c.y });
    addDevice(c.type, [clampX(wx), Math.max(0, wy)]);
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
// WCAG 2.2: foco preso no diálogo aberto (C01). O listener se remove quando o
// diálogo deixa de estar visível, para não acumular entre aberturas.
function showModal(id) {
  hideToast();
  const el = $(id);
  if (!el) return;
  el.classList.add('show');
  const focusables = () => [...el.querySelectorAll(
    'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'
  )].filter((node) => node.offsetParent !== null || node === document.activeElement);
  focusables()[0]?.focus({ preventScroll: true });
  if (el._trapKey) el.removeEventListener('keydown', el._trapKey);
  el._trapKey = (event) => {
    if (!el.classList.contains('show')) {
      el.removeEventListener('keydown', el._trapKey);
      el._trapKey = null;
      return;
    }
    if (event.key !== 'Tab') return;
    const list = focusables();
    if (!list.length) return;
    const first = list[0], last = list[list.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  };
  el.addEventListener('keydown', el._trapKey);
}
function closeBrief() {
  if (!$('brief').classList.contains('show')) return;
  $('brief').classList.remove('show');
  resumeTimerAfterModal();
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
function openBrief() {
  pauseTimerForModal();
  $('briefBody').innerHTML = `<p class="cl">${esc(F.client)}</p><h2 id="bT">${esc(F.title)}</h2>
  <p class="small">${F.intro ? 'Treinamento guiado · primeiro dia como assistente' : F.guided ? `Fase guiada · dificuldade <b>${esc(diffName(recommendedDifficulty(F)))}</b>` : `Dificuldade: <b>${esc(diffDef().name)}</b> — ${esc(diffDef().summary)}<br>Recomendada para esta fase: <b>${esc(diffName(recommendedDifficulty(F)))}</b>`}</p>
  ${P.budget != null ? `<div class="verba"><b>Verba disponível: ${esc(money(P.budget))}</b><span>O que sobrar é o lucro da sua produtora</span></div>` : ''}
  <p>${esc(F.summary)}</p>
  ${F.steps ? `<div class="note"><b>Guia do instrutor</b><ol>${F.steps.map((s) => `<li>${esc(s.action)}${s.porta ? ` <small>${esc(s.porta)}</small>` : ''}</li>`).join('')}</ol><span>O instrutor só avança quando o motor confirma a ligação. Você faz cada cabo; nada é conectado automaticamente.</span></div>`
    : F.coach ? `<div class="note"><b>Passo a passo do primeiro dia</b><ol>${F.coach.map((c) => `<li>${esc(c)}</li>`).join('')}</ol></div>` : ''}
  ${F.slides?.length ? `<div class="slides-links"><b>Slides de formação</b>${F.slides.map((k) => slideButton(k, `Slides: ${SLIDES[k]?.name || k}`)).join('')}</div>` : ''}
  <ul class="run">${F.rundown.map(([t, a, b]) => `<li><time>${t}</time><div><b>${esc(a)}</b><span>${esc(b)}</span></div></li>`).join('')}</ul>
  <ul class="notes">${F.notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>
  <div class="acts">${stepQuizIds(F.id) ? `<button class="btn" id="bStepQuiz" data-quiz="step">Quiz da etapa (${stepQuizIds(F.id).length} perguntas)</button>` : ''}<button class="btn go" id="bStart">${seen ? 'Voltar para a bancada' : 'Começar a montagem'}</button></div>`;
  showModal('brief'); $('brief').scrollTop = 0; $('bStart').focus({ preventScroll: true });
  $('bStart').onclick = () => { seen = true; save(); $('brief').classList.remove('show'); resumeTimerAfterModal(); };
}
$('bBrief').onclick = openBrief;
$('bReset').onclick = () => {
  const old = S; S = fresh(); clearTest();
  selected = new Set();
  montagemActive = false; lastAssemblyMs = null; montagem?.reset();
  render();
  toast('Bancada zerada.', 'Desfazer', () => { S = old; render(); });
};

/* ---------- teste de transmissão ---------- */
function clearTest() { if (flowing.size) { flowing = new Set(); } board.querySelectorAll('.dev.air').forEach((el) => el.classList.remove('air')); }
$('bTest').onclick = () => {
  if (SO) {
    const ev = evaluateSos(CATALOG, S, SO);
    recordSosAttempt(SO.id);
    if (ev.allOk) recordSosSuccess(SO.id);
    flowing = new Set(liveCables(S, ev.air).map((c) => c.id));
    render();
    board.querySelectorAll('.dev').forEach((el) => el.classList.toggle('air', ev.air.has(el.dataset.uid)));
    setTimeout(() => showSosResult(ev), 600);
    return;
  }
  if (SB) {
    const ev = evaluateSandbox(CATALOG, S);
    flowing = new Set(liveCables(S, ev.air).map((c) => c.id));
    render();
    board.querySelectorAll('.dev').forEach((el) => el.classList.toggle('air', ev.air.has(el.dataset.uid)));
    const net = S.devices.find((d) => d.type === 'local-internet');
    if (net) stage.scrollTo({ left: Math.max(0, net.x - stage.clientWidth + 260), top: Math.max(0, net.y - 40), behavior: 'smooth' });
    setTimeout(() => showSandboxResult(ev), 600);
    return;
  }
  if (A) {
    const ev = evaluateAcademy(CATALOG, S, A);
    recordAttempt(A.id);
    if (ev.allOk) recordSuccess(A.id);
    flowing = new Set(liveCables(S, ev.air).map((c) => c.id));
    render();
    board.querySelectorAll('.dev').forEach((el) => el.classList.toggle('air', ev.air.has(el.dataset.uid)));
    setTimeout(() => showAcademyResult(ev), 600);
    return;
  }
  const ev = evaluate(CATALOG, S, P, { owned: ownedGear() });
  // No sucesso, congela o tempo de montagem e registra o melhor tempo da fase.
  if (ev.allOk && montagemActive && montagem) {
    lastAssemblyMs = montagem.stop();
    montagemActive = false;
  }
  flowing = new Set(liveCables(S, ev.air).map((c) => c.id));
  render();
  board.querySelectorAll('.dev').forEach((el) => el.classList.toggle('air', ev.air.has(el.dataset.uid)));
  const net = S.devices.find((d) => d.type === 'local-internet');
  if (net) stage.scrollTo({ left: Math.max(0, net.x - stage.clientWidth + 260), top: Math.max(0, net.y - 40), behavior: 'smooth' });
  setTimeout(() => showResult(ev), 1400);
};

// Resultado da Academia: não usa verba, estrelas, XP nem cartas da campanha.
function showAcademyResult(ev) {
  const ok = ev.allOk, next = nextExercise(A.id);
  const rows = ev.reqs.map((r) => `<li class="${r.ok ? 'ok' : ''}">${r.ok ? icon('check', 20) : starIcon(false, 20)}<div><b>${esc(r.label)}</b>${r.hint ? `<span>${esc(r.hint)}</span>` : ''}</div></li>`).join('');
  $('resBody').innerHTML = `<p class="cl">Academia · ${esc(A.title)}</p>
  <h2 id="rT" class="big ${ok ? '' : 'no'}">${ok ? 'Exercício concluído!' : 'Ainda falta um passo'}</h2>
  <p>${ok ? 'Você montou o caminho com o mesmo motor da campanha. Pode repetir ou avançar.' : 'Confira os itens abaixo e ajuste a bancada. A dica faz parte do treino.'}</p>
  <ul class="why">${rows}</ul>
  <div class="acts">
    ${ok && next ? '<button class="btn go" id="aNext">Próximo exercício</button>' : ''}
    ${ok && !next ? '<button class="btn go" id="aBack">Voltar à Academia</button>' : ''}
    <button class="btn" id="aRetry">Continuar ajustando</button>
    <button class="btn" id="aLeave">Sair para a campanha</button>
  </div>`;
  showModal('result');
  if ($('aNext')) $('aNext').onclick = () => { $('result').classList.remove('show'); enterAcademy(next.id); };
  if ($('aBack')) $('aBack').onclick = () => { $('result').classList.remove('show'); openAcademy({ currentId: A.id, onStart: enterAcademy, onExit: exitAcademy }); };
  if ($('aRetry')) $('aRetry').onclick = () => $('result').classList.remove('show');
  if ($('aLeave')) $('aLeave').onclick = () => { $('result').classList.remove('show'); exitAcademy(); };
  $('aRetry').focus();
}
// Resultado do Sandbox: só diagnóstico. Sem estrelas, verba, XP, cartas ou gravação na carreira.
function showSandboxResult(ev) {
  const b = bill(CATALOG, S, { owned: ownedGear() }), ok = ev.allOk;
  const rows = ev.reqs.map((r) => `<li class="${r.ok ? 'ok' : ''}">${r.ok ? icon('check', 20) : starIcon(false, 20)}<div><b>${esc(r.label)}${r.detail ? ` (${esc(r.detail)})` : ''}</b>${r.hint && !r.ok ? `<span>${esc(r.hint)}</span>` : ''}</div></li>`).join('');
  $('resBody').innerHTML = `<p class="cl">Sandbox · bancada livre</p>
  <h2 id="rT" class="big ${ok ? '' : 'no'}">${ok ? 'Sinal chegando na internet' : 'Diagnóstico da bancada'}</h2>
  <p>${ok ? 'Toda fonte ligada encontrou caminho até o ponto de internet. A montagem funcionaria como na campanha.' : 'Ainda falta um passo para o sinal chegar na internet. O checklist mostra o que ajustar, e nada aqui vale nota.'}</p>
  <ul class="why">${rows}</ul>
  <p class="small muted">Modo livre: nada aqui gera XP, dinheiro, estrelas ou cartas. A campanha continua exatamente como estava.</p>
  <div class="cmp"><div><span>Custo da bancada</span><b>${money(b.total)}</b><span>${b.items} ${b.items === 1 ? 'item' : 'itens'}</span></div></div>
  <div class="acts"><button class="btn go" id="sCloseRes">Continuar montando</button><button class="btn" id="sToCampaign">Sair para a campanha</button></div>`;
  showModal('result');
  $('sCloseRes').onclick = () => $('result').classList.remove('show');
  $('sToCampaign').onclick = () => { $('result').classList.remove('show'); exitSandbox(); };
  $('sCloseRes').focus();
}
// Resultado do Plantão SOS: a bancada não é salva e nada vira carreira. Só o progresso dos chamados muda.
function showSosResult(ev) {
  const ok = ev.allOk, next = nextSos(SO.id), n = sosIndex(SO.id) + 1;
  const rows = ev.reqs.map((r) => `<li class="${r.ok ? 'ok' : ''}">${r.ok ? icon('check', 20) : starIcon(false, 20)}<div><b>${esc(r.label)}</b>${r.hint && !r.ok ? `<span>${esc(r.hint)}</span>` : ''}</div></li>`).join('');
  const steps = ev.reqs.filter((r) => !r.ok).length;
  $('resBody').innerHTML = `<p class="cl">Plantão SOS · chamado ${n} de ${SOS.length} · ${esc(SO.client)}</p>
  <h2 id="rT" class="big ${ok ? '' : 'no'}">${ok ? 'Chamado resolvido!' : 'Ainda tem falha no caminho'}</h2>
  <p>${ok ? 'O sinal da fonte voltou a chegar na internet. O chamado fica marcado como resolvido no plantão.' : `Falta${steps === 1 ? '' : 'm'} ${steps} ${steps === 1 ? 'item' : 'itens'} do checklist. Use os sintomas abaixo para achar o cabo, a energia ou a porta errada.`}</p>
  <ul class="why">${rows}</ul>
  <p class="small muted">${esc(SOS_MODE.title)}: nada aqui gera XP, dinheiro, estrelas ou cartas. A campanha continua exatamente como estava, e o chamado abre sempre do mesmo jeito para repetir.</p>
  <div class="acts">
    ${ok && next ? '<button class="btn go" id="soNext">Próximo chamado</button>' : ''}
    ${ok && !next ? '<button class="btn go" id="soBack">Voltar ao plantão</button>' : ''}
    <button class="btn" id="soRetry">Continuar ajustando</button>
    <button class="btn" id="soLeave">Sair para a campanha</button>
  </div>`;
  showModal('result');
  if ($('soNext')) $('soNext').onclick = () => { $('result').classList.remove('show'); enterSos(next.id); };
  if ($('soBack')) $('soBack').onclick = () => { $('result').classList.remove('show'); openSos({ currentId: SO.id, onStart: enterSos, onExit: exitSos }); };
  $('soRetry').onclick = () => $('result').classList.remove('show');
  $('soLeave').onclick = () => { $('result').classList.remove('show'); exitSos(); };
  $('soRetry').focus();
}
// Bloco do resultado com os encaixes recusados (recolhível). Aberto quando passou da tolerância.
function mistBlock(open) {
  const n = S.mistakes || 0, t = tolerance();
  if (!n) return '';
  return `<details class="rmist"${open ? ' open' : ''}><summary class="${n > t ? 'over' : ''}">${esc(mistCount(n, t))}</summary>
    <p>${esc(MIST_WHY)}</p>${mistList()}</details>`;
}
// Botão da carta de ajuda no resultado (teste falhou).
function cardBlock() {
  const n = cardsOf(C);
  return `<div class="rcard"><button class="btn cardbtn" id="rCard" aria-disabled="${n <= 0}" aria-describedby="rCardNote">${icon('helpCard', 20)}Usar carta de ajuda (${n})</button>
    <p id="rCardNote">${n > 0 ? 'Mostra na bancada o primeiro problema da montagem. Não tira estrela.' : esc(NO_CARDS)}</p></div>`;
}
const reportBtn = `<button class="btn ghost" id="rReport" aria-haspopup="dialog">${icon('report', 20)}Reportar</button>`;
function showResult(ev) {
  // Defesa dupla: o fluxo do Modo Livre já termina em showSandboxResult, mas
  // se alguém chamar showResult por engano, nada é gravado na carreira.
  if (SB || A || SO) return;
  const b = bill(CATALOG, S, { owned: ownedGear() });
  const n = S.mistakes || 0, tol = tolerance();
  const st = stars(CATALOG, S, P, { refCost: REF?.total, mistakes: n, owned: ownedGear() });
  if (st.stars > 0) {
    const before = levelFor(C.xp).level, prevBest = C.phases?.[F.id]?.bestStars || 0;
    const prevCareer = C, roleBefore = roleFor(C, before);
    // Carreira usa a verba Normal: trocar de dificuldade muda o desafio, não o caixa.
    const careerProfit = st.onAir && F.budget != null ? F.budget - st.cost : st.profit;
    const applied = applyCareerResult(C, F.id, { stars: st.stars, onAir: st.onAir, profit: careerProfit });
    if (!applied) return;
    const { career, gained } = applied;
    C = career; saveCareer(); careerBtn(); cardUI();
    const after = levelFor(C.xp).level;
    const roleAfter = roleFor(C, after);
    const promotion = roleAfter !== roleBefore
      ? `<div class="lvlup">Promovido a ${esc(roleAfter)}!</div>${F.id === 'f0-08-avaliacao'
        ? `<div class="promo"><b>Competências do primeiro dia:</b><ul>${INTRO.map((p) => `<li>${esc(p.skill)}</li>`).join('')}</ul><span>Novas responsabilidades: montar a bancada sozinho, conferir energia e sinal e preparar a próxima produção.</span></div>` : ''}`
      : '';
    const factor = P.stars?.efficiency ?? 1.05;
    const effWhy = [];
    if (REF && b.total > REF.total * factor) effWhy.push(`Setup ${money(b.total - REF.total)} acima da referência`);
    const beforeOpen = new Set(ALL_PHASES.filter((x) => phaseUnlocked(prevCareer, x, before)).map((x) => x.id));
    const freed = ALL_PHASES.filter((x) => !beforeOpen.has(x.id) && phaseUnlocked(C, x, after));
    const overMist = n > tol;
    if (overMist) effWhy.push(`${n} ${n > 1 ? 'erros' : 'erro'} de conexão (a fase tolera ${tol})`);
    const tolText = tol === 0 ? 'nenhum encaixe recusado' : `até ${tol} ${tol === 1 ? 'encaixe recusado' : 'encaixes recusados'}`;
    const rows = [
      [true, 'No ar', 'O sinal de todas as fontes chegou na internet.'],
      [st.withinBudget, 'Dentro da verba', st.withinBudget ? (st.budget != null ? `Sobrou ${money(st.profit)} de lucro.` : 'Sem verba definida.') : `Estourou a verba em ${money(st.cost - st.budget)}`],
      [st.stars === 3, 'Setup enxuto e montagem limpa', st.stars === 3
        ? `Custo perto da referência e ${n === 0 ? 'nenhum encaixe recusado' : `${n} de ${tol} ${tol === 1 ? 'erro tolerado' : 'erros tolerados'}`}.`
        : !st.withinBudget ? 'Primeiro feche dentro da verba.'
        : effWhy.join(' · ') + (overMist ? `. Para a 3ª estrela, monte de novo com ${tolText}.` : '.')]
    ];
    const parts = [gained.xp > 0 ? `+${gained.xp} XP` : '', gained.money > 0 ? `+${money(gained.money)}` : ''].filter(Boolean);
    const cardWon = gained.cards > 0 ? `<div class="gcard">${icon('helpCard', 26)}+1 carta de ajuda</div>`
      : st.stars === 3 && prevBest < 3 ? `<p class="gcard max">Você já tem ${MAX_CARDS} cartas de ajuda (o máximo).</p>` : '';
    const tituloOk = F.local ? 'Gravação concluída!' : F.intro ? 'Etapa concluída!' : 'No ar!';
    const linhaOk = F.local ? [true, 'Programa gravado', 'Vídeo e áudio chegaram aos gravadores.']
      : F.intro ? [true, 'Checklist concluído', 'Todos os passos do instrutor foram cumpridos.']
      : [true, 'No ar', 'O sinal de todas as fontes chegou na internet.'];
    rows[0] = linhaOk;
    const bestTime = montagem?.bestFor(F.id);
    const timeLine = lastAssemblyMs
      ? `<p class="small muted">Tempo de montagem: <b>${formatDuration(lastAssemblyMs)}</b>${bestTime != null ? ` · melhor tempo da fase: <b>${formatDuration(bestTime)}</b>` : ''}. O tempo é recorde local; não altera estrelas.</p>`
      : '';
    // Quiz curto ao fim de cada etapa A1–A8; revisão periódica na carreira a cada 3 fases.
    const stepIds = F.intro ? stepQuizIds(F.id) : null;
    const careerIds = !F.intro && !F.guided ? careerQuizIds(Object.keys(C.phases || {}).length) : null;
    const quizActs = `${stepIds ? `<button class="btn" id="rQuiz" data-quiz="step">Quiz da etapa (${stepIds.length} perguntas)</button>` : ''}${careerIds ? `<button class="btn" id="rCareerQuiz" data-quiz="career">Revisão periódica (${careerIds.length} perguntas)</button>` : ''}`;
    $('resBody').innerHTML = `<p class="cl">${F.local ? 'Conferência da gravação' : F.intro ? 'Conferência da etapa' : 'Teste de transmissão'}</p><h2 id="rT" class="big">${tituloOk}</h2>
    ${D !== 'normal' ? `<p class="small muted">Carreira usa a verba Normal; a dificuldade muda o desafio, não o caixa.</p>` : ''}
    ${starRow(st.stars, 56)}
    ${timeLine}
    ${b.ownedSavings > 0 ? `<p class="small muted">Patrimônio próprio: ${b.owned.size} item(ns) por conta de desgaste. Economia de ${money(b.ownedSavings)} em relação à locação.</p>` : ''}
    <ul class="why">${rows.map(([ok, t, d]) => `<li class="${ok ? 'ok' : ''}">${ok ? icon('check', 22) : starIcon(false, 22)}<div><b>${esc(t)}</b><span>${esc(d)}</span></div></li>`).join('')}</ul>
    ${mistBlock(overMist)}
    ${after > before ? `<div class="lvlup">Subiu para o nível ${after}!</div>` : ''}
    ${promotion}
    ${freed.length ? `<p><b>Fase liberada:</b> ${esc(freed.map((x) => x.title).join(', '))}</p>` : ''}
    ${parts.length ? `<div class="gain">${esc(parts.join(' · '))}</div>` : (cardWon ? '' : '<p class="gain none">Nada novo: faça melhor que seu recorde para ganhar mais.</p>')}
    ${cardWon}
    <div class="cmp"><div><span>Seu setup</span><b>${money(b.total)}</b><span>${b.items} itens</span></div>${REF ? `<div><span>Setup de referência</span><b>${money(REF.total)}</b><span>${REF.items} itens</span></div>` : ''}</div>
    ${F.budget != null ? financeHtml(eventFinance({ fee: F.budget, cost: st.cost })) : ''}
    <div class="acts"><button class="btn" id="rClose">Continuar ajustando</button>${quizActs}${freed.length
      ? '<button class="btn" id="rFases">Ver fases</button>' : '<button class="btn" id="rCareer">Ver carreira</button>'}${F.intro || F.local ? '' : `<a class="btn go" href="${OPERATION_URL}?phase=${encodeURIComponent(F.id)}" target="_blank" rel="noopener">Operar o que montou</a><a class="btn" href="${SIM_URL}" target="_blank" rel="noopener">Simulador de corte</a>`}${reportBtn}</div>`;
    if ($('rCareer')) $('rCareer').onclick = () => { $('result').classList.remove('show'); openCareer(); };
    if ($('rFases')) $('rFases').onclick = () => { $('result').classList.remove('show'); openFases(); };
  } else {
    const fails = ev.reqs.filter((r) => !r.ok);
    $('resBody').innerHTML = `<p class="cl">Teste de transmissão</p><h2 id="rT" class="big no">Ainda não dá para ir ao ar</h2>
    <p>${fails.length} ${fails.length > 1 ? 'itens do checklist ainda falham' : 'item do checklist ainda falha'}. Os cabos com sinal chegando na internet estão piscando na bancada.</p>
    <ul class="fails">${fails.map((r) => `<li><b>${esc(r.label)}</b>${r.detail ? ` (${esc(r.detail)})` : ''}${P.difficulty?.hints === false ? '' : `<span>${esc(r.hint)}</span>`}</li>`).join('')}</ul>
    ${cardBlock()}
    ${mistBlock(false)}
    <div class="acts"><button class="btn go" id="rClose">Voltar para a bancada</button>${reportBtn}</div>`;
    $('rCard').onclick = () => useHelpCard();
  }
  $('rReport').onclick = () => openReport($('rReport'));
  showModal('result'); $('rClose').focus();
  $('rClose').onclick = () => $('result').classList.remove('show');
}

/* ---------- carreira: partes comuns (modal e tela de fases) ---------- */
function careerTop(hid, kicker) {
  syncCut();
  const { level, xpInLevel, xpForNext } = levelFor(C.xp);
  const role = roleFor(C, level), hint = nextRoleHint(C, level);
  const introN = INTRO.filter((p) => C.phases?.[p.id]).length;
  const missing = hint ? hint.missing.map((id) => {
    const p = ALL_PHASES.find((x) => x.id === id);
    return p ? `${phaseLabel(p)} ${p.title.split(' · ')[1] || p.title}` : id;
  }) : [];
  const hintTxt = role === 'Assistente de montagem'
    ? `Primeiro dia: ${introN}/${INTRO.length} etapas. Conclua A8 · Avaliação do assistente para ser promovido a Operador de montagem.`
    : !hint ? 'Você está no cargo máximo da campanha.'
    : `Próximo cargo: ${hint.role}.${missing.length ? ` Faltam: ${missing.join(', ')}.` : ''}${hint.levels > 0 ? ` Suba ${hint.levels} ${hint.levels === 1 ? 'nível' : 'níveis'}.` : ''}${hint.cutRequired ? ' Faça o teste de corte com 80% de acertos em pelo menos 8 comandos.' : ''}`;
  return `<div class="cr-top"><p class="cl">${esc(role)}</p><h2 id="${hid}">${kicker}Nível ${level}</h2><div class="cash"><span>Caixa da produtora</span><b>${esc(money(C.money))}</b></div>
      <div class="bar" role="progressbar" aria-label="XP no nível" aria-valuemin="0" aria-valuemax="${xpForNext}" aria-valuenow="${xpInLevel}"><i style="width:${(xpInLevel / xpForNext) * 100}%"></i></div>
      <div class="xp">${xpInLevel} / ${xpForNext} XP para o nível ${level + 1}</div>
      <p class="cr-next">${esc(hintTxt)}</p>
      <div class="cr-cards"><span class="ci" role="img" aria-label="${esc(cardLabel(cardsOf(C)))} de ${MAX_CARDS}">${Array.from({ length: MAX_CARDS }, (_, i) => `<span class="${i < cardsOf(C) ? '' : 'off'}">${icon('helpCard', 22)}</span>`).join('')}</span>
      <b>${cardsOf(C)} de ${MAX_CARDS} cartas de ajuda</b><span>Ganhe 1 ao fechar uma fase com 3 estrelas pela primeira vez. A carta mostra o primeiro problema da montagem.</span></div></div>`;
}
const cutBox = () => {
  const cut = C.cut;
  if (cutPassed(C)) {
    return `<p class="cr-next"><b>Teste de corte aprovado:</b> ${Number(cut.bestPct)}% de acertos em ${Number(cut.scored)} comandos. O cargo de Operador de corte está liberado.</p>`;
  }
  return `<p class="cr-next"><b>Teste de corte pendente:</b> o cargo de Operador de corte exige 80% de acertos em pelo menos 8 comandos no simulador. <a href="${SIM_URL}" target="_blank" rel="noopener">Abrir simulador de corte</a>.</p>`;
};
const plays = (p) => `${p.plays} ${p.plays === 1 ? 'partida' : 'partidas'}`;
// Rodapé com "Recomeçar carreira" e confirmação na própria tela. `back` = botão de voltar (ou vazio).
let confirmWipe = false;
function wipeFoot(back) {
  return `<div class="cr-foot">${confirmWipe
    ? `<p>Apagar nível, XP, dinheiro e recordes? As montagens nas bancadas continuam.</p><div class="acts" style="margin:0"><button class="btn" id="wNo">Cancelar</button><button class="btn danger solid" id="wYes">Apagar carreira</button></div>`
    : `<div class="acts" style="margin:0">${back}<button class="btn danger" id="wWipe">Recomeçar carreira</button></div>`}</div>`;
}
function bindWipe(reopen) {
  if (confirmWipe) {
    $('wNo').onclick = () => { confirmWipe = false; reopen(); $('wWipe').focus(); };
    $('wYes').onclick = () => {
      confirmWipe = false; C = newCareer(); saveCareer(); careerBtn(); cardUI();
      // A fase atual pode ter trancado de novo: volta para a primeira liberada, sem abrir briefing.
      if (!unlocked(F)) loadPhase(ALL_PHASES.find(unlocked).id, { brief: false });
      reopen(); toast('Carreira zerada. As bancadas continuam como estavam.');
    };
    $('wNo').focus();
  } else $('wWipe').onclick = () => { confirmWipe = true; reopen(); };
}

/* ---------- carreira (modal) ---------- */
function openCareer() {
  pauseTimerForModal();
  const lv = level();
  const cards = ALL_PHASES.map((raw) => {
    const b = lf(raw);
    const p = C.phases?.[b.id], open = unlocked(b);
    return open
      ? `<li><b>${esc(b.title)}</b>${starRow(p?.bestStars || 0, 20, 'mini')}
      <span>${p ? `Melhor lucro ${esc(money(p.bestProfit))} · ${plays(p)}` : 'Ainda não testada. Monte e confira o checklist.'}</span></li>`
      : `<li class="locked"><b>${esc(b.title)}</b><span class="tag">${icon('lock', 18)}${esc(lockText(b))}</span><span>${esc(lockText(b))}</span></li>`;
  }).join('') + UPCOMING.map((u) => {
      const open = lv >= u.minLevel;
      return `<li class="${open ? '' : 'locked'}"><b>${esc(u.title)}</b>${open
        ? '<span class="tag soon">Em breve</span>'
        : `<span class="tag">${icon('lock', 18)}Nível ${esc(u.minLevel)}</span>`}
        <span>${open ? 'Você já tem nível. A fase chega numa próxima versão.' : `Libera no nível ${esc(u.minLevel)}`}</span></li>`;
    }).join('');
  const cs = certificationSummary(C);
  const certs = `<div class="certs"><div class="certs-h"><h3>Certificações internas</h3><span>${cs.earned}/${cs.total}</span></div>
    <ul>${cs.state.map((c) => `<li class="${c.earned ? 'ok' : ''}" title="${esc(c.desc)}"><b>${esc(c.name)}</b><span>${c.count}/${c.total}</span></li>`).join('')}</ul></div>`;
  $('careerBody').innerHTML = `<p class="cl">Carreira da produtora</p>${careerTop('cT', '')}
    ${cutBox()}
    ${certs}
    <ul class="phases">${cards}</ul>
    ${wipeFoot('<button class="btn go" id="cClose">Voltar para a bancada</button><button class="btn" id="cFases">Fases</button><button class="btn" id="cRecords">Recordes</button>')}`;
  showModal('career');
  bindWipe(openCareer);
  if (!confirmWipe) {
    $('cClose').onclick = closeCareer;
    $('cFases').onclick = () => { confirmWipe = false; $('career').classList.remove('show'); openFases(); };
    if ($('cRecords')) $('cRecords').onclick = () => openRecords({ career: C, phases: ALL_PHASES, certifications: certificationSummary(C).state });
    if (!document.activeElement || !$('career').contains(document.activeElement)) $('cClose').focus();
  }
}
function closeCareer() { confirmWipe = false; $('career').classList.remove('show'); resumeTimerAfterModal(); $('bCareer').focus(); }
$('bCareer').onclick = openCareer;
// Online opcional: sem Supabase configurado, abre o aviso de modo visitante.
$('bOnline').querySelector('.ic').innerHTML = icon('globe', 18);
$('bOnline').onclick = openAuth;
$('career').addEventListener('click', (e) => { if (e.target === $('career')) closeCareer(); });
careerBtn();

/* ---------- tela de fases ---------- */
function phaseCard(b) {
  const p = C.phases?.[b.id], open = unlocked(b), cur = chosen && b.id === F.id;
  const next = recommendedPhase(), rec = open && !p && next?.id === b.id;
  const [k, name] = b.title.includes(' · ') ? b.title.split(' · ') : ['', b.title];
  return `<li class="fcard${open ? '' : ' locked'}${cur ? ' cur' : ''}${rec ? ' next' : ''}">
    <div class="k"><span>${esc(k)}</span>${cur ? '<em>Na bancada</em>' : rec ? '<em class="rec">Próxima missão</em>' : ''}</div>
    <h3>${esc(name)}</h3><span class="who">${esc(b.client)}</span>
    ${b.budget != null ? `<span class="vb">Verba ${esc(money(b.budget))}</span>` : ''}
    <div class="meta">${starRow(p?.bestStars || 0, 20, 'mini')}<span>${p ? esc(plays(p)) : 'Nunca jogada'} · Rec. ${esc(diffName(recommendedDifficulty(b)))}</span></div>
    ${open ? `<button class="btn go" data-play="${esc(b.id)}" aria-label="Jogar ${esc(b.title)}">${cur ? 'Continuar' : 'Jogar'}</button>`
      : `<div class="lk">${icon('lock', 20)}${esc(lockText(b))}</div>`}</li>`;
}
function soonCard(u) {
  const open = level() >= u.minLevel;
  const [k, name] = u.title.includes(' · ') ? u.title.split(' · ') : ['', u.title];
  return `<li class="fcard locked${open ? ' soon' : ''}"><div class="k"><span>${esc(k)}</span></div><h3>${esc(name)}</h3>
    <span class="who">${open ? 'Você já tem nível. A fase chega numa próxima versão.' : 'Próxima fase da carreira.'}</span>
    <div class="lk">${icon('lock', 20)}${open ? 'Em breve' : `Libera no nível ${esc(u.minLevel)}`}</div></li>`;
}
function openFases() {
  pauseTimerForModal();
  ['brief', 'result', 'career'].forEach((m) => $(m).classList.remove('show'));
  const chapters = CHAPTERS.map((ch) => {
    const list = ALL_PHASES.filter((b) => b.chapter === ch)
      .sort((a, b) => (a.minLevel ?? 1) - (b.minLevel ?? 1) || ALL_PHASES.indexOf(a) - ALL_PHASES.indexOf(b))
      .map(lf);
    return list.length ? `<li class="fchapter">${esc(ch)}</li>` + list.map(phaseCard).join('') : '';
  }).join('');
  $('fasesBody').innerHTML = `<p class="cl">Carreira da produtora</p>${careerTop('fT', '')}${cutBox()}
    <h2 style="font-size:28px;margin:0 0 10px">Escolha a fase</h2>
    <ul class="fgrid">${chapters}${UPCOMING.length ? '<li class="fchapter">Próximas fases</li>' : ''}${UPCOMING.map(soonCard).join('')}</ul>
    <div class="fsim"><div><b>Simulador de corte</b><span>Treine o corte com o diretor dando os comandos.</span></div><a class="btn" href="${SIM_URL}" target="_blank" rel="noopener">Abrir simulador</a></div>
    <div class="acts" style="margin-top:10px"><button class="btn" id="fOnline">Conta online e rankings</button></div>
    ${wipeFoot(chosen ? '<button class="btn" id="fClose">Voltar para a bancada</button>' : '')}`;
  const wasOpen = $('fases').classList.contains('show');
  showModal('fases');
  bindWipe(openFases);
  if ($('fClose')) $('fClose').onclick = closeFases;
  if ($('fOnline')) $('fOnline').onclick = () => { $('fases').classList.remove('show'); openAuth(); };
  if (!wasOpen) { $('fases').scrollTop = 0; $('fasesBody').querySelector('.fcard.cur [data-play], [data-play]')?.focus({ preventScroll: true }); }
}
function closeFases() { if (!chosen) return; confirmWipe = false; $('fases').classList.remove('show'); resumeTimerAfterModal(); $('bFases').focus(); }
$('fasesBody').addEventListener('click', (e) => {
  const b = e.target.closest('[data-play]');
  if (!b) return;
  confirmWipe = false; $('fases').classList.remove('show');
  if (SO) exitSos({ quiet: true });
  if (A) exitAcademy({ quiet: true });
  if (SB) exitSandbox({ quiet: true });
  if (chosen && b.dataset.play === F.id) { resumeTimerAfterModal(); $('bFases').focus(); return; }
  pausedByModal = false; // troca de fase zera montagemActive; não retomar a fase anterior
  loadPhase(b.dataset.play);
});
$('fases').addEventListener('click', (e) => { if (e.target === $('fases')) closeFases(); });
$('bFases').onclick = openFases;

// Troca de fase: salva a bancada atual e carrega a da fase escolhida (briefing, verba, checklist, referência).
function loadPhase(id, { brief = true } = {}) {
  const b = ALL_PHASES.find((x) => x.id === id);
  if (!b || !unlocked(b)) return;
  if (SO) exitSos({ quiet: true });
  if (A) exitAcademy({ quiet: true });
  if (SB) exitSandbox({ quiet: true });
  if (chosen) save();
  F = lf(b); REF = refBill(F); chosen = true;
  try { localStorage.setItem(PHASE_KEY, F.id); } catch {}
  window.dispatchEvent(new CustomEvent('onair:phase', { detail: { id: F.id } }));
  pending = null; drag = null; wire = null; tempSvg.innerHTML = '';
  $('toast').classList.remove('show');
  loadBench();
  montagem?.setPhase(F.id);
  montagemActive = false; lastAssemblyMs = null;
  if (F.intro) D = DEFAULT_DIFFICULTY;
  else if (F.guided) D = recommendedDifficulty(F);
  P = phaseNow();
  flowing = new Set();
  phaseHeader(); render(); stage.scrollTo(0, 0);
  if (brief && !seen) openBrief();
  else if (brief) toast(`${F.title} na bancada.`);
}

/* ---------- reportar (e-mail ou GitHub) ---------- */
// Endereço de contato vem da meta "onair-report-mail" do index.html (um lugar só para trocar).
const REPORT_MAIL = document.querySelector('meta[name="onair-report-mail"]')?.content.trim() || '';
const ISSUE_URL = document.querySelector('meta[name="onair-report-issue"]')?.content.trim() || '';
// Relatório técnico, sem nada pessoal: fase, nível, bancada, requisitos falhando, erros, navegador, tela, data.
function reportText() {
  const ev = SB ? evaluateSandbox(CATALOG, S) : evaluate(CATALOG, S, P, { owned: ownedGear() }), fails = ev.reqs.filter((r) => !r.ok).map((r) => r.label ?? r.id);
  return ['O que aconteceu:', '', '', '', '---', 'Dados técnicos (sem dados pessoais)',
    `Modo: ${SB ? 'Sandbox (bancada livre)' : A ? `Academia (${A.id})` : `Campanha (${F.id})`}`,
    `Fase: ${SB ? 'Sandbox' : A ? A.title : `${F.title} (${F.id})`}`,
    `Nível: ${level()}`,
    `Equipamentos na bancada: ${S.devices.length}`,
    `Cabos: ${S.cables.length}`,
    `Requisitos falhando: ${fails.length ? fails.join('; ') : 'nenhum'}`,
    `Erros de conexão: ${S.mistakes || 0} (${SB ? 'modo livre, sem tolerância' : `a fase tolera ${tolerance()}`})`,
    `Cartas de ajuda: ${cardsOf(C)}`,
    `Navegador: ${navigator.userAgent}`,
    `Tela: ${innerWidth}×${innerHeight} (densidade ${devicePixelRatio || 1})`,
    `Data: ${new Date().toISOString()}`,
    `Página: ${location.origin}${location.pathname}`].join('\r\n');
}
// Copia texto; sem clipboard API tenta execCommand com o campo selecionado.
async function copyText(text, field) {
  try { await navigator.clipboard.writeText(text); return true; } catch {}
  try { field.focus(); field.select(); if (document.execCommand('copy')) return true; } catch {}
  return false;
}
let reportFrom = null;
function openReport(from) {
  reportFrom = from || document.activeElement;
  const text = reportText();
  const mailto = `mailto:${encodeURIComponent(REPORT_MAIL).replace('%40', '@')}?subject=${encodeURIComponent(`[OnAirSimulator] ${F.title}`)}&body=${encodeURIComponent(text)}`;
  $('reportBody').innerHTML = `<p class="cl">Ajude a melhorar o jogo</p><h2 id="rpT">Reportar um problema</h2>
    <p>Achou um erro, travou numa fase ou tem uma sugestão? Escolha o jeito mais fácil para você. O relatório leva só dados técnicos da partida, nada pessoal.</p>
    <div class="rp-opts">
      ${REPORT_MAIL ? `<section class="rp-opt" aria-labelledby="rpMail"><h3 id="rpMail"><span class="ic">${icon('mail', 24)}</span>Por e-mail</h3>
        <p class="who">Mais fácil, não precisa de conta.</p>
        <a class="btn go" id="rpMailto" href="${esc(mailto)}">${icon('mail', 20)}Abrir e-mail</a>
        <p class="who">Não abriu nenhum app de e-mail? Copie o endereço e o relatório e mande pelo seu e-mail.</p>
        <div class="rp-addr"><input id="rpAddr" readonly value="${esc(REPORT_MAIL)}" aria-label="Endereço de e-mail"><button class="btn" id="rpCopyAddr">${icon('copy', 18)}Copiar</button></div>
        <button class="btn" id="rpCopyText">${icon('copy', 20)}Copiar relatório</button>
        <p class="ok" id="rpMailOk" role="status"></p></section>`
      // Sem endereço configurado (meta vazia): sem opção de e-mail, só copiar o relatório.
      : `<section class="rp-opt" aria-labelledby="rpCopyH"><h3 id="rpCopyH"><span class="ic">${icon('copy', 24)}</span>Copiar o relatório</h3>
        <p class="who">Copia os dados técnicos para você colar onde preferir.</p>
        <button class="btn" id="rpCopyText">${icon('copy', 20)}Copiar relatório</button>
        <p class="ok" id="rpMailOk" role="status"></p></section>`}
      ${ISSUE_URL ? `<section class="rp-opt" aria-labelledby="rpGh"><h3 id="rpGh"><span class="ic">${icon('code', 24)}</span>Pelo GitHub</h3>
        <p class="who">Para quem já usa GitHub. Abre uma issue no repositório do jogo.</p>
        <a class="btn" id="rpIssue" href="${esc(ISSUE_URL)}" target="_blank" rel="noopener">${icon('code', 20)}Abrir issue no GitHub</a>
        <p class="who">Ao abrir, o relatório é copiado: cole na issue.</p>
        <p class="ok" id="rpGhOk" role="status"></p></section>` : ''}
    </div>
    <details class="rp-raw" id="rpRaw"><summary>Ver o relatório</summary><textarea id="rpText" readonly aria-label="Relatório técnico">${esc(text)}</textarea></details>
    <div class="acts"><button class="btn" id="rpClose">Fechar</button></div>`;
  const field = $('rpText');
  const copied = async (okId, msg) => {
    const ok = await copyText(text, field);
    if (!ok) { $('rpRaw').open = true; field.focus(); field.select(); }
    $(okId).textContent = ok ? msg : 'Não deu para copiar sozinho: o relatório está selecionado abaixo. Copie com Ctrl+C (no celular, segure e copie).';
  };
  if ($('rpCopyAddr')) $('rpCopyAddr').onclick = async () => {
    let ok = false;
    try { await navigator.clipboard.writeText(REPORT_MAIL); ok = true; } catch {}
    if (!ok) { $('rpAddr').focus(); $('rpAddr').select(); try { ok = document.execCommand('copy'); } catch {} }
    $('rpMailOk').textContent = ok ? 'Endereço copiado.' : 'Endereço selecionado: copie com Ctrl+C.';
  };
  $('rpCopyText').onclick = () => copied('rpMailOk', REPORT_MAIL ? 'Relatório copiado. Cole no corpo do e-mail.' : 'Relatório copiado.');
  // Não bloqueia a navegação: o link abre a issue em nova aba enquanto o relatório é copiado.
  if ($('rpIssue')) $('rpIssue').onclick = () => { copied('rpGhOk', 'Relatório copiado. Cole na issue.'); };
  $('rpClose').onclick = closeReport;
  showModal('report'); $('report').scrollTop = 0;
  $('reportBody').focus();
}
function closeReport() {
  if (!$('report').classList.contains('show')) return;
  $('report').classList.remove('show');
  if (reportFrom?.isConnected && reportFrom.offsetParent !== null) reportFrom.focus(); else $('bReport').focus();
}
$('bReport').querySelector('.ic').innerHTML = icon('report', 22);
$('bReport').onclick = () => openReport($('bReport'));
$('report').addEventListener('click', (e) => { if (e.target === $('report')) closeReport(); });

addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (slidesOpen()) { closeSlides(); return; }
  if (quizOpen()) { closeQuiz(); return; }
  if (sandboxOpen()) { closeSandbox(); return; }
  if (sosOpen()) { closeSos(); return; }
  if (academyOpen()) { closeAcademy(); return; }
  if (encyclopediaOpen()) { closeEncyclopedia(); return; }
  if ($('report').classList.contains('show')) { closeReport(); return; }
  if ($('fases').classList.contains('show')) { closeFases(); return; }
  if ($('career').classList.contains('show')) closeCareer();
  if ($('result').classList.contains('show')) { $('result').classList.remove('show'); $('bTest').focus({ preventScroll: true }); return; }
  if ($('brief').classList.contains('show')) closeBrief();
});
addEventListener('resize', redrawSoon);

initLanguage();
// Troca de idioma re-renderiza a fase atual e a tela aberta, sem recarregar.
document.addEventListener('onair:shop-purchase', (e) => {
  const bought = e.detail?.career;
  if (!bought || typeof bought !== 'object') return;
  // A loja grava no storage; mantém o objeto em memória coerente para o próximo save não desfazer a compra.
  C = { ...C, ...bought };
  saveCareer();
  careerBtn();
});
document.addEventListener('onair:lang', () => {
  const base = ALL_PHASES.find((x) => x.id === F.id);
  if (!base) return;
  F = lf(base);
  REF = refBill(F);
  phaseHeader();
  render();
  if ($('fases').classList.contains('show')) openFases();
  else if ($('brief').classList.contains('show')) openBrief();
});
montagem = createAssemblyTimer({ phaseId: F.id });
montagem.mount($('boardBar'));
montagem.startTicking();
document.addEventListener('visibilitychange', () => {
  // syncTimerVisibility respeita as duas causas: aba oculta e modal aberto.
  syncTimerVisibility();
});
addEventListener('beforeunload', () => montagem?.save());

render();
if (!chosen) openFases();
else if (!seen) openBrief();
document.fonts?.ready.then(() => drawWires());
