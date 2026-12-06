// Home do OnAirSimulator — nova arquitetura de informação (P0/P1).
// Módulo puro até mountHome(): nenhum efeito no DOM na importação. A integração
// liga onStart/onDemo/onModule aos módulos reais; esta camada publica ações,
// idioma e métricas verificáveis. NÃO há login e NÃO há menu de ferramentas.
//
// Idos estáveis de onModule:
//   area:carreira | area:academia | area:simuladores | area:produtora | area:livre
//   secondary:perfil | secondary:config | secondary:idioma | secondary:ranking | secondary:ajuda
// Os IDs antigos continuam como aliases ONLY para o roteador legado de extras.js.
import {
  SUPPORTED, detectLanguage, loadLanguage, normalizeLanguage,
  saveLanguage, t
} from '../i18n/index.js';
import { icon } from './icons.js';

// Espelha homologacao/data.json e src/ui/operation-stations.js. Nada inventado.
export const METRICS = Object.freeze({ phases: 61, items: 420, stations: 7 });

export const AREA_IDS = Object.freeze([
  'area:carreira', 'area:academia', 'area:simuladores', 'area:produtora', 'area:livre'
]);
export const SECONDARY_IDS = Object.freeze([
  'secondary:perfil', 'secondary:config', 'secondary:idioma',
  'secondary:ranking', 'secondary:ajuda'
]);

// Contrato antigo (11 ações) preservado como aliases de compatibilidade.
export const LEGACY_ACTION_IDS = Object.freeze([
  'career-continue', 'career-new', 'free', 'academy', 'operation',
  'sandbox', 'sos', 'encyclopedia', 'profile', 'settings', 'language'
]);

// Ações públicas da home: 5 áreas + 5 secundários + CTA + demo.
export const ACTION_IDS = Object.freeze([
  ...AREA_IDS, ...SECONDARY_IDS, 'career-continue', 'demo'
]);

const ROOT_ID = 'onair-home';
const CSS_HREF = new URL('./home.css', import.meta.url).href;
const BRAND_LOGO = new URL('../../assets/brand/logo.svg', import.meta.url).href;
const BRAND_MARK = new URL('../../assets/brand/logo-mark.svg', import.meta.url).href;
const CAREER_KEY = 'onair-carreira-v1';

const AREAS = Object.freeze([
  { area: 'carreira', glyph: 'phases' },
  { area: 'academia', glyph: 'academy' },
  { area: 'simuladores', glyph: 'switcher' },
  { area: 'produtora', glyph: 'pc' },
  { area: 'livre', glyph: 'sandbox' }
]);

const SECONDARY = Object.freeze([
  { id: 'secondary:perfil', glyph: 'person', key: 'home.secondary.perfil' },
  { id: 'secondary:config', glyph: 'mixer', key: 'home.secondary.config' },
  { id: 'secondary:ranking', glyph: 'star', key: 'home.secondary.ranking' },
  { id: 'secondary:ajuda', glyph: 'book', key: 'home.secondary.ajuda' },
  { id: 'secondary:idioma', glyph: 'globe', key: 'home.secondary.idioma' }
]);

// Ponte com extras.js: só o roteador nomeado recebe os IDs legados. Callbacks
// novos ouvem apenas os IDs canônicos — não há duplicação de eventos por clique.
const LEGACY_ALIAS = Object.freeze({
  // 'area:carreira' já é atendido por onStart() (bFases). Não emitir alias aqui.
  'area:academia': 'academy',
  'area:simuladores': 'operation',
  'area:produtora': null,
  'area:livre': 'free',
  'secondary:perfil': 'profile',
  'secondary:config': 'settings',
  'secondary:idioma': 'language',
  'secondary:ranking': 'settings', // painel Conta online e rankings
  'secondary:ajuda': null
});

// Textos novos da home, uma única vez por idioma (sem duplicação PT/EN/ES).
const HOME_COPY = Object.freeze({
  'home.tagline': {
    pt: 'Da primeira conexão ao vivo.',
    en: 'From the first connection to live.',
    es: 'De la primera conexión al directo.'
  },
  'home.headline': {
    pt: 'Sua próxima produção começa aqui.',
    en: 'Your next production starts here.',
    es: 'Tu próxima producción empieza aquí.'
  },
  'home.creed': {
    pt: 'Aprenda. Monte. Opere. Evolua.',
    en: 'Learn. Build. Operate. Evolve.',
    es: 'Aprende. Monta. Opera. Evoluciona.'
  },
  'home.action.continue': {
    pt: 'Continuar carreira', en: 'Continue career', es: 'Continuar carrera'
  },
  'home.area.carreira.kicker': {
    pt: '01 · Sua jornada', en: '01 · Your journey', es: '01 · Tu recorrido'
  },
  'home.area.carreira.title': {
    pt: 'Carreira', en: 'Career', es: 'Carrera'
  },
  'home.area.carreira.desc': {
    pt: 'Fases guiadas, competências e progressão do primeiro dia ao ar.',
    en: 'Guided phases, competencies and progress from day one to air.',
    es: 'Fases guiadas, competencias y progreso del primer día al directo.'
  },
  'home.area.academia.kicker': {
    pt: '02 · Aprenda', en: '02 · Learn', es: '02 · Aprende'
  },
  'home.area.academia.title': {
    pt: 'Academia', en: 'Academy', es: 'Academia'
  },
  'home.area.academia.desc': {
    pt: 'Exercícios curtos, slides, quizzes, plantão SOS e enciclopédia.',
    en: 'Short drills, slides, quizzes, SOS duty and the encyclopedia.',
    es: 'Ejercicios cortos, diapositivas, cuestionarios, SOS y enciclopedia.'
  },
  'home.area.simuladores.kicker': {
    pt: '03 · Opere', en: '03 · Operate', es: '03 · Opera'
  },
  'home.area.simuladores.title': {
    pt: 'Simuladores', en: 'Simulators', es: 'Simuladores'
  },
  'home.area.simuladores.desc': {
    pt: 'Corte, replay, GC, áudio, streaming, PTZ e direção nas sete estações.',
    en: 'Cut, replay, graphics, audio, streaming, PTZ and direction in seven stations.',
    es: 'Corte, repetición, gráficos, audio, streaming, PTZ y dirección en siete estaciones.'
  },
  'home.area.produtora.kicker': {
    pt: '04 · Gerencie', en: '04 · Manage', es: '04 · Gestiona'
  },
  'home.area.produtora.title': {
    pt: 'Produtora', en: 'Production company', es: 'Productora'
  },
  'home.area.produtora.desc': {
    pt: 'Contratos, agenda, equipe, patrimônio, estoque e finanças do evento.',
    en: 'Contracts, schedule, crew, assets, inventory and event finances.',
    es: 'Contratos, agenda, equipo, patrimonio, inventario y finanzas del evento.'
  },
  'home.area.livre.kicker': {
    pt: '05 · Experimente', en: '05 · Experiment', es: '05 · Experimenta'
  },
  'home.area.livre.title': {
    pt: 'Modo Livre', en: 'Free mode', es: 'Modo libre'
  },
  'home.area.livre.desc': {
    pt: 'Bancada aberta, editor de cenários, planta e presets sem mexer na carreira.',
    en: 'Open bench, scenario editor, floor plan and presets without touching your career.',
    es: 'Bancada abierta, editor de escenarios, planta y presets sin tocar tu carrera.'
  },
  'home.area.open': {
    pt: 'Abrir', en: 'Open', es: 'Abrir'
  },
  'home.secondary.perfil': {
    pt: 'Perfil', en: 'Profile', es: 'Perfil'
  },
  'home.secondary.config': {
    pt: 'Configurações', en: 'Settings', es: 'Configuración'
  },
  'home.secondary.idioma': {
    pt: 'Idioma', en: 'Language', es: 'Idioma'
  },
  'home.secondary.ranking': {
    pt: 'Rankings', en: 'Rankings', es: 'Clasificaciones'
  },
  'home.secondary.ajuda': {
    pt: 'Ajuda', en: 'Help', es: 'Ayuda'
  },
  'home.goals.title': {
    pt: 'Próximos objetivos', en: 'Next goals', es: 'Próximos objetivos'
  },
  'home.goals.1': {
    pt: 'Conclua uma fase guiada da carreira',
    en: 'Finish a guided career phase',
    es: 'Termina una fase guiada de carrera'
  },
  'home.goals.2': {
    pt: 'Faça um exercício curto na Academia',
    en: 'Do a short drill in the Academy',
    es: 'Haz un ejercicio corto en la Academia'
  },
  'home.goals.3': {
    pt: 'Leve uma montagem ao ar no Modo Livre',
    en: 'Take a free-mode build on air',
    es: 'Lleva una montura al aire en Modo libre'
  },
  'home.goals.progress': {
    pt: 'Fases concluídas: {n}', en: 'Phases completed: {n}', es: 'Fases completadas: {n}'
  },
  'home.demo': {
    pt: 'Demonstração', en: 'Demo', es: 'Demostración'
  },
  'home.demo.title': {
    pt: 'Veja o produto em ação', en: 'Watch the product in action', es: 'Mira el producto en acción'
  },
  'home.demo.desc': {
    pt: 'Monte uma transmissão esportiva completa, sem precisar criar carreira.',
    en: 'Build a complete sports broadcast without creating a career.',
    es: 'Monta una transmisión deportiva completa sin crear una carrera.'
  },
  'home.demo.button': {
    pt: 'Ver demonstração', en: 'Watch demo', es: 'Ver demostración'
  },
  'home.demo.note': {
    pt: 'Demonstração opcional: sem login, sem recompensa. Nada é salvo na sua carreira.',
    en: 'Optional demo: no sign-in, no reward. Nothing is saved to your career.',
    es: 'Demostración opcional: sin inicio de sesión, sin recompensa. Nada se guarda en tu carrera.'
  },
  'home.metrics.label': {
    pt: 'Números do OnAirSimulator', en: 'OnAirSimulator by the numbers', es: 'OnAirSimulator en números'
  },
  'home.metric.phases': { pt: 'fases', en: 'phases', es: 'fases' },
  'home.metric.items': { pt: 'itens', en: 'items', es: 'elementos' },
  'home.metric.stations': { pt: 'estações', en: 'stations', es: 'estaciones' },
  'home.lang.label': {
    pt: 'Escolher idioma', en: 'Choose language', es: 'Elegir idioma'
  },
  'home.secondary.label': {
    pt: 'Acessos secundários', en: 'Secondary access', es: 'Accesos secundarios'
  },
  'home.areas.label': {
    pt: 'Áreas principais', en: 'Main areas', es: 'Áreas principales'
  }
});

const esc = (value) => String(value ?? '').replace(/[&<>"']/g,
  (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

function areaCard({ area, glyph }) {
  const key = `home.area.${area}`;
  const primary = area === 'carreira';
  const action = primary ? 'career-continue' : `area:${area}`;
  const label = primary ? 'home.action.continue' : 'home.area.open';
  return `<article class="oah-card${primary ? ' oah-card--primary' : ''}" data-area="${esc(area)}">
    <span class="oah-card-ic" aria-hidden="true">${icon(glyph, 26)}</span>
    <span class="oah-card-kicker" data-home-i18n="${key}.kicker"></span>
    <h3 data-home-i18n="${key}.title"></h3>
    <p data-home-i18n="${key}.desc"></p>
    <button type="button" class="oah-card-btn${primary ? ' go' : ''}"
      data-action="${esc(action)}" data-home-i18n="${esc(label)}"></button>
  </article>`;
}

function secondaryButton({ id, glyph, key }) {
  return `<button type="button" class="oah-sec-btn" data-action="${esc(id)}"
    title="" data-home-i18n-title="${esc(key)}" aria-label="" data-home-i18n-aria="${esc(key)}">
    <span class="oah-ic" aria-hidden="true">${icon(glyph, 17)}</span>
    <span class="oah-sec-label" data-home-i18n="${esc(key)}"></span>
  </button>`;
}

function template() {
  const metric = (value, key) => `<div class="oah-metric"><b>${value}</b><span data-home-i18n="${key}"></span></div>`;
  const goals = [1, 2, 3].map((n) => `<li class="oah-goal"><span class="oah-goal-n" aria-hidden="true">0${n}</span><span data-home-i18n="home.goals.${n}"></span></li>`).join('');

  return `
  <header class="oah-top">
    <picture class="oah-brand">
      <source media="(max-width:640px)" srcset="${esc(BRAND_MARK)}">
      <img class="oah-logo" src="${esc(BRAND_LOGO)}" alt="OnAirSimulator" width="220" height="42">
    </picture>
    <span class="oah-top-sp"></span>
    <nav class="oah-secondary" aria-label="Acessos secundários" data-home-i18n-aria="home.secondary.label">
      ${SECONDARY.filter((s) => s.id !== 'secondary:idioma').map(secondaryButton).join('')}
      <div class="oah-lang">
        ${secondaryButton(SECONDARY.find((s) => s.id === 'secondary:idioma'))}
        <div class="oah-langs" id="oah-langs" hidden role="group" data-home-i18n-aria="home.lang.label">
          ${SUPPORTED.map((code) => `<button type="button" data-lang-set="${esc(code)}" aria-pressed="false">${esc(code.toUpperCase())}</button>`).join('')}
        </div>
      </div>
    </nav>
  </header>
  <main class="oah-main">
    <section class="oah-hero" aria-labelledby="oah-title">
      <p class="oah-eyebrow" data-home-i18n="home.tagline"></p>
      <h1 id="oah-title" data-home-i18n="home.headline"></h1>
      <p class="oah-lede" data-home-i18n="ui.meta.description"></p>
      <p class="oah-creed" data-home-i18n="home.creed"></p>
    </section>
    <section class="oah-areas" aria-label="Áreas principais" data-home-i18n-aria="home.areas.label">
      ${AREAS.map(areaCard).join('')}
    </section>
    <div class="oah-lower">
      <section class="oah-goals" aria-labelledby="oah-goals-title">
        <h2 id="oah-goals-title" data-home-i18n="home.goals.title"></h2>
        <ul>${goals}</ul>
        <p class="oah-goal-progress" data-home-progress aria-live="polite"></p>
      </section>
      <aside class="oah-demo" aria-labelledby="oah-demo-title">
        <span class="oah-chip" data-home-i18n="home.demo"></span>
        <h2 id="oah-demo-title" data-home-i18n="home.demo.title"></h2>
        <p data-home-i18n="home.demo.desc"></p>
        <button type="button" class="oah-demo-btn" data-action="demo" data-home-i18n="home.demo.button"></button>
        <p class="oah-note" data-home-i18n="home.demo.note"></p>
      </aside>
    </div>
    <section class="oah-metrics" aria-label="Números do produto" data-home-i18n-aria="home.metrics.label">
      ${metric(METRICS.phases, 'home.metric.phases')}
      ${metric(METRICS.items, 'home.metric.items')}
      ${metric(METRICS.stations, 'home.metric.stations')}
    </section>
  </main>`;
}

function completedPhases(store) {
  try {
    const raw = JSON.parse(store?.getItem?.(CAREER_KEY) || 'null');
    const phases = raw?.phases;
    if (Array.isArray(phases)) return phases.length;
    if (phases && typeof phases === 'object') return Object.keys(phases).length;
  } catch { /* storage ausente ou corrompido: progresso zero */ }
  return 0;
}

/**
 * Monta a home dentro de `host` (ou cria um root em doc.body).
 * @returns {{root: Element, destroy: Function, setLanguage: Function}}
 */
export function mountHome({
  doc = globalThis.document,
  win = globalThis.window,
  host = null,
  storage = null,
  onStart = null,
  onDemo = null,
  onModule = null,
  lang = null
} = {}) {
  const inert = { root: null, destroy() {}, setLanguage() {} };
  if (!doc || typeof doc.createElement !== 'function') return inert;

  const ownsRoot = !host;
  const root = ownsRoot ? doc.createElement('div') : host;
  root.id = ROOT_ID;
  root.classList.add('oah');
  root.innerHTML = template();

  let styleLink = null;
  try {
    if (!doc.querySelector('link[data-onair-home-css]')) {
      styleLink = doc.createElement('link');
      styleLink.rel = 'stylesheet';
      styleLink.href = CSS_HREF;
      styleLink.setAttribute('data-onair-home-css', '');
      (doc.head || doc.documentElement || root).appendChild(styleLink);
    }
  } catch {
    styleLink = null;
  }

  let store = storage;
  if (!store) {
    try { store = win?.localStorage || null; } catch { store = null; }
  }

  let currentLang = normalizeLanguage(
    lang || loadLanguage(store) || detectLanguage(win?.navigator?.language) || 'pt'
  );

  const tr = (key, vars) => {
    const copy = HOME_COPY[key];
    if (copy) return copy[currentLang] ?? copy.en ?? copy.pt ?? key;
    return t(currentLang, key, vars);
  };

  function applyLanguage() {
    root.dataset.lang = currentLang;
    root.setAttribute('lang', currentLang === 'pt' ? 'pt-BR' : currentLang);
    for (const el of root.querySelectorAll('[data-home-i18n]')) {
      el.textContent = tr(el.dataset.homeI18n);
    }
    for (const el of root.querySelectorAll('[data-home-i18n-title]')) {
      el.setAttribute('title', tr(el.dataset.homeI18nTitle));
    }
    for (const el of root.querySelectorAll('[data-home-i18n-aria]')) {
      el.setAttribute('aria-label', tr(el.dataset.homeI18nAria));
    }
    for (const btn of root.querySelectorAll('[data-lang-set]')) {
      btn.setAttribute('aria-pressed', String(btn.dataset.langSet === currentLang));
    }
    const progress = root.querySelector('[data-home-progress]');
    if (progress) {
      progress.textContent = tr('home.goals.progress').replace('{n}', String(completedPhases(store)));
    }
  }

  function setLanguage(next, { save = true, notify = true } = {}) {
    currentLang = normalizeLanguage(next);
    if (save) saveLanguage(store, currentLang);
    applyLanguage();
    if (notify && doc.dispatchEvent && win?.CustomEvent) {
      try {
        doc.dispatchEvent(new win.CustomEvent('onair:lang', { detail: { lang: currentLang } }));
      } catch {
        // Documento mínimo sem CustomEvent: o idioma já foi aplicado.
      }
    }
    return currentLang;
  }

  function onExternalLanguage(event) {
    const next = event?.detail?.lang;
    if (next && normalizeLanguage(next) !== currentLang) {
      setLanguage(next, { save: false, notify: false });
    }
  }

  const langPanel = root.querySelector('#oah-langs');
  const langButton = root.querySelector('[data-action="secondary:idioma"]');
  const closeLanguage = () => {
    if (langPanel) langPanel.hidden = true;
    if (langButton) langButton.setAttribute('aria-expanded', 'false');
  };
  const toggleLanguage = () => {
    if (!langPanel) return;
    const opening = langPanel.hidden;
    langPanel.hidden = !opening;
    if (langButton) langButton.setAttribute('aria-expanded', String(opening));
  };

  const emitModule = (id, extra = {}) => {
    if (typeof onModule !== 'function') return;
    const detail = { id, source: 'home', lang: currentLang, root, ...extra };
    onModule(id, detail);
    // Alias de compatibilidade: apenas o roteador nomeado de extras.js.
    // area:carreira é atendido por onStart(); não emite alias duplicado.
    const alias = LEGACY_ALIAS[id];
    if (alias && onModule.name === 'routeHomeAction') {
      onModule(alias, { ...detail, id: alias, canonical: id, compatibility: true });
    }
  };

  function onClick(event) {
    const target = event.target;
    if (!target?.closest) return;

    const option = target.closest('[data-lang-set]');
    if (option && root.contains(option)) {
      const chosen = setLanguage(option.dataset.langSet);
      closeLanguage();
      emitModule('secondary:idioma', { event: 'select', lang: chosen });
      return;
    }

    const button = target.closest('[data-action]');
    if (!button || !root.contains(button)) return;
    const action = button.dataset.action;

    if (action === 'secondary:idioma') {
      toggleLanguage();
      emitModule(action, { event: 'open' });
      return;
    }
    if (action === 'career-continue') {
      if (typeof onStart === 'function') onStart();
      emitModule('area:carreira', { via: 'start' });
      return;
    }
    if (action === 'demo') {
      if (typeof onDemo === 'function') onDemo();
      return;
    }
    emitModule(action);
  }

  function onOutsideClick(event) {
    if (langPanel && !langPanel.hidden && !event.target?.closest?.('.oah-lang')) {
      closeLanguage();
    }
  }

  root.addEventListener('click', onClick);
  doc.addEventListener('click', onOutsideClick);
  win?.addEventListener?.('onair:lang', onExternalLanguage);
  if (ownsRoot) {
    (doc.body || doc.documentElement).appendChild(root);
  }

  applyLanguage();
  if (langButton) langButton.setAttribute('aria-expanded', 'false');

  let destroyed = false;
  function destroy() {
    if (destroyed) return;
    destroyed = true;
    root.removeEventListener('click', onClick);
    doc.removeEventListener('click', onOutsideClick);
    win?.removeEventListener?.('onair:lang', onExternalLanguage);
    if (ownsRoot) root.remove?.();
    else root.innerHTML = '';
    if (styleLink?.parentNode) styleLink.parentNode.removeChild(styleLink);
  }

  return { root, destroy, setLanguage };
}

export default mountHome;
