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
import { mountContextTools } from './context-tools.js';
import { mountScene3d } from './scene3d.js';
import { createSceneState, syncFrom2D } from '../data/scene-state.js';
import { mountStadium3d } from './stadium3d.js';
import { createMatchBridge } from '../data/sports-engine-bridge.js';
import { mountStudio3d } from './studio3d.js';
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

function sportForPhase() {
  return /futsal/i.test(phaseId()) ? 'futsal' : 'futebol';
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

// Navegação centralizada: o catálogo não é menu de sistema.
const NAV_GROUP = Object.freeze({
  bHome: 'Navegação', bFases: 'Carreira', bCompetencias: 'Carreira',
  bAcademy: 'Academia', bSos: 'Academia', bEncy: 'Academia',
  bEstacoes: 'Simuladores', bReplayHost: 'Simuladores', bSportsDemo: 'Simuladores', bFluxo: 'Simuladores', bEstadio3d: 'Simuladores',
  bProducaoJogavel: 'Simuladores', bProducao: 'Produtora', bCiclo: 'Produtora',
  bSandbox: 'Modo Livre', bEditor: 'Modo Livre', bPlanta: 'Montagem',
  bComparador: 'Montagem', bSinal: 'Montagem', bCena3d: 'Montagem', bEstudio3d: 'Montagem', bFontes: 'Operação', bCapa: 'Uso interno',
});
const NAV_ORDER = ['Navegação', 'Carreira', 'Academia', 'Simuladores', 'Produtora', 'Modo Livre', 'Montagem', 'Operação', 'Uso interno', 'Outros'];

function navHost(group = 'Outros') {
  const list = document.getElementById('onair-nav-list');
  if (!list) return document.querySelector('.catlinks');
  let section = list.querySelector(`[data-nav-group="${group}"]`);
  if (!section) {
    section = document.createElement('section');
    section.className = 'onair-nav__group';
    section.dataset.navGroup = group;
    const title = document.createElement('h3');
    title.textContent = group;
    section.appendChild(title);
    const holder = document.createElement('div');
    holder.className = 'onair-nav__items';
    section.appendChild(holder);
    list.appendChild(section);
    const order = NAV_ORDER.indexOf(group);
    section.style.order = String(order < 0 ? NAV_ORDER.length : order);
    list.style.display = 'flex';
    list.style.flexDirection = 'column';
  }
  return section.querySelector('.onair-nav__items');
}

function closeNav() {
  const drawer = document.getElementById('onair-nav-drawer');
  if (!drawer || drawer.hidden) return;
  drawer.hidden = true;
  document.getElementById('bFerramentas')?.setAttribute('aria-expanded', 'false');
}

function openNav() {
  const drawer = document.getElementById('onair-nav-drawer');
  if (!drawer) return;
  drawer.hidden = false;
  document.getElementById('bFerramentas')?.setAttribute('aria-expanded', 'true');
  drawer.querySelector('#onair-nav-close')?.focus({ preventScroll: true });
}

function relocateLegacyLinks() {
  for (const id of ['bAcademy', 'bSandbox', 'bSos', 'bEncy']) {
    const el = document.getElementById(id);
    if (el && el.parentElement?.classList.contains('catlinks')) navHost(NAV_GROUP[id]).appendChild(el);
  }
}

function addLink(id, label, title, href) {
  if (document.getElementById(id)) return document.getElementById(id);
  const el = document.createElement('a');
  el.className = 'onair-nav__item';
  el.id = id;
  el.href = href;
  el.title = title;
  el.textContent = label;
  el.addEventListener('click', closeNav);
  navHost(NAV_GROUP[id]).appendChild(el);
  return el;
}

function addButton(id, label, title, onClick) {
  if (document.getElementById(id)) return document.getElementById(id);
  const el = document.createElement('button');
  el.className = 'onair-nav__item';
  el.id = id;
  el.type = 'button';
  el.title = title;
  el.textContent = label;
  el.onclick = (event) => { closeNav(); return onClick(event); };
  navHost(NAV_GROUP[id]).appendChild(el);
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
    // IDs canônicos da nova home.
    'area:carreira': 'bFases',
    'area:academia': 'bAcademy',
    'area:simuladores': 'bEstacoes',
    'area:produtora': 'bProducao',
    'area:livre': 'bSandbox',
    'secondary:perfil': 'bCareer',
    'secondary:config': 'bOnline',
    'secondary:idioma': 'bLang',
    'secondary:ranking': 'bOnline',
    'secondary:ajuda': 'bReport',
    'career-continue': 'bFases',
    'career-new': 'bFases',
    // aliases legados usados pelo roteador nomeado da home.
    free: 'bSandbox',
    academy: 'bAcademy',
    operation: 'bEstacoes',
    sandbox: 'bSandbox',
    sos: 'bSos',
    encyclopedia: 'bEncy',
    profile: 'bCareer',
    settings: 'bOnline',
    language: 'bLang',
  };
  closeExtraModule();
  const target = document.getElementById(targets[id]);
  if (!target) return false;
  if (targets[id] === 'bLang') target.focus({ preventScroll: true });
  else target.click();
  return true;
}

// Ponte das ferramentas contextuais com os módulos existentes.
function contextAction(toolId, payload = {}) {
  const open = (name, build) => openModule(name, build);
  const click = (id) => document.getElementById(id)?.click();
  const map = {
    briefing: () => click('bBrief'),
    cronometro: () => document.getElementById('assemblyTimer')?.focus?.(),
    planta: () => open('planta', (host) => mountPlan({ host, phase: payload.phaseId, getBench: currentBench })),
    comparador: () => open('comparador', (host) => mountComparator({ host, getBench: currentBench, getSolutions: comparableSolutions, briefing: currentPhase() })),
    ambiente3d: () => openScene3d(),
    estudio3d: () => openStudio3d(),
    presets: () => open('planta', (host) => mountPlan({ host, phase: payload.phaseId, getBench: currentBench })),
    inspector: () => document.querySelector('.dev.sel .info')?.click(),
    monitor: () => open('sinal', (host) => mountSignalMonitor({ host, catalog: CATALOG, getState: currentBench, getPhase: () => phaseId() })),
    checklist: () => document.getElementById('sideBody')?.scrollIntoView?.({ block: 'nearest' }),
    ensaio: () => open('ensaio', (host) => mountRehearsalPanel({ host })),
    diagnostico: () => click('mist'),
    estacoes: () => click('bEstacoes'),
    replay: () => openSportsDemo(),
    gc: () => openSportsDemo(),
    direcao: () => click('bEstacoes'),
    relatorio: () => click('bCareer'),
    avaliacao: () => open('competencias', (host) => mountAssessments({ host })),
  };
  try { map[toolId]?.(); } catch (err) { console.warn('Ferramenta indisponível', toolId, err); }
}

function openStudio3d() {
  return openModule('estudio3d', (host) => {
    const bench = currentBench();
    const state = syncFrom2D(createSceneState({ bench, catalog: CATALOG }), bench);
    return mountStudio3d({ host, state, catalog: CATALOG, onAction: contextAction });
  });
}

function openStadium3d() {
  return openModule('estadio3d', (host) => mountStadium3d({
    host,
    bridge: createMatchBridge({ seed: 'estadio-local', phaseId: phaseId(), sport: sportForPhase() }),
    state: syncFrom2D(createSceneState({ bench: currentBench(), catalog: CATALOG }), currentBench()),
  }));
}

function openScene3d() {
  return openModule('cena3d', (host) => {
    const bench = currentBench();
    const state = syncFrom2D(createSceneState({ bench, venue: currentPhase()?.venue || null, catalog: CATALOG }), bench);
    return mountScene3d({ host, state, profile: 'equilibrado' });
  });
}

function openProductionFlow() {
  return openModule('fluxo-producao', (host) => {
    const tools = mountContextTools({ host, stepId: 'briefing', phaseId: phaseId(), onAction: contextAction });
    const panel = document.createElement('div');
    host.appendChild(panel);
    const play = mountProductionPlay({ host: panel, sport: sportForPhase(), seed: 1, getBench: currentBench, storage: localStorage });
    // Cada etapa concluída na produção atualiza as ferramentas contextuais.
    const timer = setInterval(() => {
      const step = play.session()?.steps?.find((s) => s.status === 'ready');
      if (step) tools.setStep(step.id);
    }, 400);
    return {
      setStep: (id) => tools.setStep(id),
      root: tools.root,
      destroy: () => { clearInterval(timer); tools.destroy(); play.destroy?.(); },
    };
  });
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
  relocateLegacyLinks();
  document.getElementById('bFerramentas')?.addEventListener('click', () => {
    const drawer = document.getElementById('onair-nav-drawer');
    if (!drawer) return;
    if (drawer.hidden) openNav(); else closeNav();
  });
  document.getElementById('onair-nav-close')?.addEventListener('click', closeNav);
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape') closeNav(); });
  mountDay();
  try { mountShop(); } catch (err) { console.warn('Loja indisponível', err); }
  try { productionApi?.destroy?.(); productionApi = mountProduction(); } catch (err) { console.warn('Produtora indisponível', err); }
  try { mountRehearsalPanel(); } catch (err) { console.warn('Ensaio indisponível', err); }
  try { mountStationsLauncher(); } catch (err) { console.warn('Estações indisponíveis', err); }
  try { addLink('bFontes', 'Fontes', 'Saídas de browser para OBS/vMix (sessão local)', 'operacao/fontes.html'); } catch {}
  try {
    addButton('bHome', 'Início', 'Tela inicial do OnAirSimulator', openHome);
    addButton('bSportsDemo', 'Demo esportiva', 'Partida local do Sports Engine com câmeras e replay', openSportsDemo);
    addButton('bFluxo', 'Fluxo de produção', 'Produção com ferramentas contextuais por etapa', openProductionFlow);
    addButton('bEstadio3d', 'Estádio 3D', 'Partida esportiva em ambiente tridimensional', openStadium3d);
    addButton('bCena3d', 'Ambiente 3D', 'Visualização espacial da mesma montagem 2D', openScene3d);
    addButton('bEstudio3d', 'Estúdio 3D', 'Estúdio de podcast interativo sincronizado com a bancada', openStudio3d);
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
