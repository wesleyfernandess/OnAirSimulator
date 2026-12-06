// Extras opcionais: painel do dia, loja da produtora, gestão (#P5) e ensaio de estabilidade.
// Carregados depois do app principal para não acoplar esses módulos ao núcleo.
import { mountDayPanel } from './day-panel.js';
import { mountShop } from './shop.js';
import { mountProduction } from './production.js';
import { mountRehearsalPanel } from './rehearsal-panel.js';
import { mountPlan } from './plan.js';
import { mountComparator } from './comparator.js';
import { mountEditor } from './editor.js';
import { mountReplayHost } from './replay-host.js';
import { mountSignalMonitor } from './signal-monitor.js';
import { mountAssessments } from './assessments.js';
import { mountEventCycle } from './event-cycle.js';
import { CATALOG } from '../data/equipment.js';
import { coverFor } from '../data/covers.js';
import { ALL_PHASES } from '../data/briefings.js';
import { REFERENCES } from '../data/solutions.js';
import { renderReplayHost } from './replay-host.js';
import { mountIntegratedProduction } from './production-flow.js';
import { mountProductionPlay } from './production-play.js';
import { mountHome } from './home.js';
import { mountSportsDemo } from './sports-demo.js';

function phaseId() {
  try { return localStorage.getItem('onair-fase-atual') || 'f1-forum'; } catch { return 'f1-forum'; }
}

let dayApi = null;
let productionApi = null;
let moduleApi = null;
let openModuleName = null;

function currentBench() {
  try { return JSON.parse(localStorage.getItem(`onair-bancada-${phaseId()}`) || 'null')?.state || { devices: [], cables: [] }; }
  catch { return { devices: [], cables: [] }; }
}

function currentPhase() {
  return ALL_PHASES.find((p) => p.id === phaseId()) || ALL_PHASES[0];
}

// Comparador: soluções de referência só aparecem depois de concluir a fase ou em
// material de treino. Isso evita entregar a resposta de uma fase competitiva.
function comparableSolutions() {
  const phase = currentPhase();
  const career = (() => { try { return JSON.parse(localStorage.getItem('onair-carreira-v1') || '{}'); } catch { return {}; } })();
  const done = Boolean(career.phases?.[phase.id] || (Array.isArray(career.phases) && career.phases.includes(phase.id)));
  if (!done && !phase.intro && !phase.guided) return [];
  return Object.entries(REFERENCES)
    .filter(([id, fn]) => typeof fn === 'function')
    .map(([id, fn]) => { try { return { name: id, bench: fn(), briefing: phase }; } catch { return null; } })
    .filter(Boolean);
}

// Editor: "Testar cenário" passa a aplicar a bancada validada à fase atual,
// sem tocar em XP/dinheiro/estrelas. O recarregamento é uma ação explícita.
function applyEditorScenario(payload) {
  const id = phaseId();
  try {
    localStorage.setItem(`onair-bancada-${id}`, JSON.stringify({
      state: payload.reference, seen: true,
      scenario: payload.scenario?.id || null, noCareer: true,
    }));
  } catch {}
  document.dispatchEvent(new CustomEvent('onair:editor-test', { detail: payload }));
  const notice = document.createElement('aside');
  notice.setAttribute('role', 'status');
  notice.textContent = 'Cenário aplicado à bancada desta fase, sem recompensa oficial. ';
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = 'Recarregar para jogar';
  button.onclick = () => location.reload();
  notice.appendChild(button);
  document.body.appendChild(notice);
  return { ok: true, phaseId: id, noCareer: true };
}

function addLink(id, label, title, href) {
  const host = document.querySelector('.catlinks');
  if (!host || document.getElementById(id)) return null;
  const el = document.createElement('a');
  el.className = 'catency';
  el.id = id;
  el.href = href;
  el.title = title;
  el.style.textDecoration = 'none';
  el.innerHTML = `<span class="ic" aria-hidden="true">▸</span><span>${label}</span>`;
  host.appendChild(el);
  return el;
}

function addButton(id, label, title, onClick) {
  const host = document.querySelector('.catlinks');
  if (!host || document.getElementById(id)) return null;
  const el = document.createElement('button');
  el.className = 'catency';
  el.id = id;
  el.type = 'button';
  el.title = title;
  el.innerHTML = `<span class="ic" aria-hidden="true">▸</span><span>${label}</span>`;
  el.onclick = onClick;
  host.appendChild(el);
  return el;
}

function openModule(name, build) {
  moduleApi?.destroy?.();
  moduleApi = null;
  openModuleName = name;
  let host = document.getElementById('onair-extra-module');
  if (!host) {
    host = document.createElement('section');
    host.id = 'onair-extra-module';
    host.style.cssText = 'position:fixed;inset:60px 0 0 0;z-index:70;overflow:auto;background:#0d0f12f5;padding:14px';
    const close = document.createElement('button');
    close.type = 'button';
    close.textContent = '× Fechar';
    close.setAttribute('aria-label', 'Fechar módulo');
    close.style.cssText = 'min-height:40px;padding:0 12px;border-radius:8px;border:1px solid #47505c;background:#15181d;color:#fff;margin-bottom:8px';
    close.onclick = () => { moduleApi?.destroy?.(); moduleApi = null; openModuleName = null; host.remove(); };
    host.appendChild(close);
    document.body.appendChild(host);
  }
  host.querySelectorAll(':scope > :not(:first-child)').forEach((n) => n.remove());
  const body = document.createElement('div');
  body.id = 'onair-extra-body';
  host.appendChild(body);
  moduleApi = build(body);
}

function mountDay(id = phaseId()) {
  try {
    dayApi?.destroy?.();
    dayApi = mountDayPanel({ phaseId: id, collapsed: true });
  } catch (err) { console.warn('Dia do evento indisponível', err); }
}

// Frente Operação (P3): abre as sete estações na pasta operacao/, sem acoplar ao app.js.
function mountStationsLauncher() {
  const host = document.querySelector('.catlinks');
  if (!host || document.getElementById('bEstacoes')) return;
  const link = document.createElement('a');
  link.className = 'catency';
  link.id = 'bEstacoes';
  link.href = 'operacao/estacoes.html';
  link.title = 'Estações de operação: Cortar, Replay, GC, Áudio, Streaming, PTZ e Diretor';
  link.style.textDecoration = 'none';
  link.innerHTML = '<span class="ic" aria-hidden="true">▸</span><span>Estações</span>';
  host.appendChild(link);
}

// A home é uma entrada explícita (?home=1 ou botão Início). Não abrimos
// automaticamente na primeira visita para não quebrar a jornada existente.
function closeExtraModule() {
  const host = document.getElementById('onair-extra-module');
  host?.querySelector(':scope > button')?.click();
}

function routeHomeAction(id) {
  const targets = {
    'career-continue': 'bFases',
    'career-new': 'bFases',
    free: 'bSandbox',
    academy: 'bAcademy',
    operation: 'bEstacoes',
    sandbox: 'bSandbox',
    sos: 'bSos',
    encyclopedia: 'bEncy',
    profile: 'bCareer',
    settings: 'bOnline',
  };
  closeExtraModule();
  const target = document.getElementById(targets[id]);
  if (target) target.click();
  return Boolean(target);
}

function openSportsDemo() {
  return openModule('sports-demo', (host) => mountSportsDemo({ host, seed: 'demo-local' }));
}

function openHome() {
  return openModule('home', (host) => mountHome({
    host,
    storage: localStorage,
    onStart: () => { closeExtraModule(); document.getElementById('bFases')?.click(); },
    onDemo: () => openSportsDemo(),
    onModule: routeHomeAction,
  }));
}

function boot() {
  mountDay();
  try { mountShop(); } catch (err) { console.warn('Loja indisponível', err); }
  try { productionApi?.destroy?.(); productionApi = mountProduction(); } catch (err) { console.warn('Produtora indisponível', err); }
  try { mountRehearsalPanel(); } catch (err) { console.warn('Ensaio indisponível', err); }
  try { mountStationsLauncher(); } catch (err) { console.warn('Estações indisponíveis', err); }
  try { addLink('bFontes', 'Fontes', 'Saídas de browser para OBS/vMix (sessão local)', 'operacao/fontes.html'); } catch {}
  try {
    addButton('bHome', 'Início', 'Tela inicial do OnAirSimulator', openHome);
    addButton('bSportsDemo', 'Demo esportiva', 'Partida local do Sports Engine com câmeras e replay', openSportsDemo);
    addButton('bPlanta', 'Planta', 'Planta 2D, visita técnica, documentação e presets', () => openModule('planta', (host) => mountPlan({ host, phase: phaseId(), getBench: currentBench })));
    addButton('bComparador', 'Comparar', 'Comparar duas soluções de montagem', () => openModule('comparador', (host) => mountComparator({ host, getBench: currentBench, getSolutions: comparableSolutions, briefing: currentPhase() })));
    addButton('bEditor', 'Editor', 'Editor declarativo de cenários e treinamento', () => openModule('editor', (host) => mountEditor({ host, onTest: applyEditorScenario })));
    addButton('bReplayHost', 'Replay', 'Ponte com a frente externa de replay/simulação esportiva', () => openModule('replay', (host) => {
      // D03: sonda assíncrona não pode reaparecer depois da troca de módulo.
      let cancelled = false;
      host.replaceChildren?.();
      const api = { destroy: () => { cancelled = true; host.replaceChildren?.(); } };
      mountReplayHost().then((view) => {
        if (!cancelled) renderReplayHost(host, view, { document });
      }).catch(() => {});
      return api;
    }));
    addButton('bSinal', 'Sinal', 'Monitor visual de sinal da bancada', () => openModule('sinal', (host) => mountSignalMonitor({ host, catalog: CATALOG, getState: currentBench, getPhase: () => phaseId() })));
    addButton('bCompetencias', 'Competências', 'Avaliações por capítulo e competências', () => openModule('competencias', (host) => mountAssessments({ host })));
    addButton('bCiclo', 'Ciclo', 'Ciclo completo do evento', () => openModule('ciclo', (host) => {
      const phase = currentPhase();
      const api = mountEventCycle({ host, phaseId: phase.id, chapter: phase.chapter, seed: 1 });
      return api;
    }));
    const playSport = () => (/futsal/i.test(phaseId()) ? 'futsal' : 'futebol');
    addButton('bProducaoJogavel', 'Jogar produção', 'Produção de futebol/futsal executada pelo jogador', () => {
      const sport = playSport();
      return openModule('producao-jogavel', (host) => mountProductionPlay({
        host, sport, seed: 1, getBench: currentBench, storage: localStorage,
      }));
    });
    addButton('bProducao', 'Demonstração', 'Demonstração automática integrada de futebol/futsal', () => {
      return openModule('producao', (host) => mountIntegratedProduction({ host, sport: playSport() }));
    });
    addButton('bCapa', 'Capa', 'Capa da fase atual', () => openModule('capa', (host) => {
      const src = coverFor(phaseId());
      if (!src) { host.textContent = 'Sem capa para esta fase.'; return { destroy: () => {} }; }
      const img = document.createElement('img');
      img.src = src; img.alt = 'Capa da fase';
      img.style.cssText = 'width:100%;max-width:1280px;border-radius:10px';
      host.appendChild(img);
      return { destroy: () => {} };
    }));
  } catch (err) { console.warn('Módulos avançados indisponíveis', err); }
  const params = new URLSearchParams(window.location.search);
  if (params.get('home') === '1') openHome();
  if (params.get('demo') === 'production') openSportsDemo();
  document.addEventListener('onair:phase', (e) => {
    const id = e.detail?.id || phaseId();
    mountDay(id);
    const body = document.getElementById('onair-extra-body');
    if (openModuleName === 'ciclo' && body) {
      const phase = ALL_PHASES.find((p) => p.id === id) || currentPhase();
      moduleApi?.destroy?.();
      moduleApi = mountEventCycle({ host: body, phaseId: phase.id, chapter: phase.chapter, seed: 1 });
    }
  });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
else boot();
