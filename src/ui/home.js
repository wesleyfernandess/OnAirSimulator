// Home do OnAirSimulator: entrada de simulador profissional, não janela administrativa.
// Módulo puro até mountHome(): não toca no DOM na importação e não é integrado no app.
// O orquestrador liga onStart/onDemo/onModule aos módulos reais;
// esta camada apenas publica ações, idioma e métricas verificáveis.
import {
  SUPPORTED, detectLanguage, loadLanguage, normalizeLanguage,
  saveLanguage, t
} from '../i18n/index.js';
import { icon } from './icons.js';

// Espelha homologacao/data.json (counts.phases, counts.equipment) e
// src/ui/operation-stations.js (STATIONS.length). Nada é inventado aqui.
export const METRICS = Object.freeze({ phases: 61, items: 420, stations: 7 });

// As 11 ações públicas. A ordem é a do contrato de entrega.
export const ACTION_IDS = Object.freeze([
  'career-continue', 'career-new', 'free', 'academy', 'operation',
  'sandbox', 'sos', 'encyclopedia', 'profile', 'settings', 'language'
]);

const ROOT_ID = 'onair-home';
const CSS_HREF = new URL('./home.css', import.meta.url).href;
const BRAND_LOGO = new URL('../../assets/brand/logo.svg', import.meta.url).href;
const BRAND_MARK = new URL('../../assets/brand/logo-mark.svg', import.meta.url).href;

// Textos novos da home ficam aqui, uma única vez por idioma (sem duplicação
// entre PT/EN/ES). Todo texto que já existe no i18n é lido via t() abaixo.
// Quando a home for integrada, este mapa pode migrar para src/i18n/strings.js.
const HOME_COPY = Object.freeze({
  'home.tagline': {
    pt: 'Da primeira conexão ao vivo.',
    en: 'From the first connection to live.',
    es: 'De la primera conexión al directo.'
  },
  'home.creed': {
    pt: 'Aprenda. Monte. Opere. Evolua.',
    en: 'Learn. Build. Operate. Evolve.',
    es: 'Aprende. Monta. Opera. Evoluciona.'
  },
  'home.action.continue': {
    pt: 'Continuar carreira', en: 'Continue career', es: 'Continuar carrera'
  },
  'home.action.new': {
    pt: 'Nova carreira', en: 'New career', es: 'Nueva carrera'
  },
  'home.action.free': {
    pt: 'Modo Livre', en: 'Free mode', es: 'Modo libre'
  },
  'home.action.profile': {
    pt: 'Perfil', en: 'Profile', es: 'Perfil'
  },
  'home.action.settings': {
    pt: 'Configurações', en: 'Settings', es: 'Configuración'
  },
  'home.demo': {
    pt: 'Demonstração', en: 'Demo', es: 'Demostración'
  },
  'home.demo.title': {
    pt: 'Veja o produto em ação',
    en: 'Watch the product in action',
    es: 'Mira el producto en acción'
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
    pt: 'Demonstração aberta: sem login, sem recompensa. Nada é salvo na sua carreira.',
    en: 'Open demo: no sign-in, no reward. Nothing is saved to your career.',
    es: 'Demostración abierta: sin inicio de sesión, sin recompensa. Nada se guarda en tu carrera.'
  },
  'home.cta.start': {
    pt: 'Começar treinamento', en: 'Start training', es: 'Comenzar entrenamiento'
  },
  'home.tools': {
    pt: 'Ferramentas', en: 'Tools', es: 'Herramientas'
  },
  'home.metrics.label': {
    pt: 'Números do OnAirSimulator',
    en: 'OnAirSimulator by the numbers',
    es: 'OnAirSimulator en números'
  },
  'home.metric.phases': { pt: 'fases', en: 'phases', es: 'fases' },
  'home.metric.items': { pt: 'itens', en: 'items', es: 'elementos' },
  'home.metric.stations': { pt: 'estações', en: 'stations', es: 'estaciones' },
  'home.tools.label': {
    pt: 'Ferramentas adicionais', en: 'Additional tools', es: 'Herramientas adicionales'
  },
  'home.lang.label': {
    pt: 'Escolher idioma', en: 'Choose language', es: 'Elegir idioma'
  }
});

// Chaves canônicas: reaproveita o i18n existente sempre que a palavra já existe.
const LABEL_KEYS = Object.freeze({
  'career-continue': 'home.action.continue',
  'career-new': 'home.action.new',
  free: 'home.action.free',
  academy: 'ui.nav.academy',
  operation: 'ui.actions.operation',
  sandbox: 'ui.nav.sandbox',
  sos: 'ui.nav.sos',
  encyclopedia: 'ui.nav.encyclopedia',
  profile: 'home.action.profile',
  settings: 'home.action.settings',
  language: 'ui.actions.language',
  tools: 'home.tools',
  start: 'home.cta.start',
  demo: 'home.demo.button'
});

const esc = (value) => String(value ?? '').replace(/[&<>"']/g,
  (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

function actionButton(action, glyph, extraClass = '') {
  const key = LABEL_KEYS[action];
  return `<button type="button" class="oah-btn ${extraClass}" data-action="${esc(action)}"
    data-home-i18n-aria="${esc(key)}">
    <span class="oah-ic" aria-hidden="true">${icon(glyph, 20)}</span>
    <span data-home-i18n="${esc(key)}"></span>
  </button>`;
}

function template() {
  const glyphs = {
    'career-continue': 'phases', 'career-new': 'star', free: 'sandbox',
    academy: 'academy', operation: 'switcher', sandbox: 'conv', sos: 'sos',
    encyclopedia: 'book', profile: 'person', settings: 'mixer',
    language: 'globe', start: 'phases', demo: 'switcher'
  };
  const advanced = ['operation', 'sandbox', 'sos', 'encyclopedia', 'profile', 'settings'];
  const metric = (value, key) => `<div class="oah-metric"><b>${value}</b><span data-home-i18n="${key}"></span></div>`;

  return `
  <header class="oah-top">
    <picture class="oah-brand">
      <source media="(max-width:640px)" srcset="${esc(BRAND_MARK)}">
      <img class="oah-logo" src="${esc(BRAND_LOGO)}" alt="OnAirSimulator" width="220" height="42">
    </picture>
    <span class="oah-top-sp"></span>
    <div class="oah-lang">
      ${actionButton('language', glyphs.language)}
      <div class="oah-langs" id="oah-langs" hidden role="group" data-home-i18n-aria="home.lang.label">
        ${SUPPORTED.map((code) => `<button type="button" data-lang-set="${esc(code)}" aria-pressed="false">${esc(code.toUpperCase())}</button>`).join('')}
      </div>
    </div>
  </header>
  <main class="oah-main">
    <section class="oah-hero" aria-labelledby="oah-title">
      <p class="oah-eyebrow" data-home-i18n="home.creed"></p>
      <h1 id="oah-title" data-home-i18n="home.tagline"></h1>
      <p class="oah-lede" data-home-i18n="ui.meta.description"></p>
      <div class="oah-actions">
        ${actionButton('start', glyphs.start, 'go')}
        ${actionButton('career-continue', glyphs['career-continue'])}
        ${actionButton('career-new', glyphs['career-new'])}
        ${actionButton('free', glyphs.free)}
        ${actionButton('academy', glyphs.academy)}
      </div>
    </section>
    <aside class="oah-demo" aria-labelledby="oah-demo-title">
      <span class="oah-chip" data-home-i18n="home.demo"></span>
      <h2 id="oah-demo-title" data-home-i18n="home.demo.title"></h2>
      <p data-home-i18n="home.demo.desc"></p>
      ${actionButton('demo', glyphs.demo)}
      <p class="oah-note" data-home-i18n="home.demo.note"></p>
    </aside>
    <section class="oah-metrics" aria-label="Números do produto" data-home-i18n-aria="home.metrics.label">
      ${metric(METRICS.phases, 'home.metric.phases')}
      ${metric(METRICS.items, 'home.metric.items')}
      ${metric(METRICS.stations, 'home.metric.stations')}
    </section>
    <details class="oah-tools" id="oah-tools">
      <summary data-action="tools" data-home-i18n="home.tools"></summary>
      <div class="oah-tools-grid" id="oah-tools-grid" role="group" data-home-i18n-aria="home.tools.label">
        ${advanced.map((id) => actionButton(id, glyphs[id])).join('')}
      </div>
    </details>
  </main>`;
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
    for (const el of root.querySelectorAll('[data-home-i18n-aria]')) {
      el.setAttribute('aria-label', tr(el.dataset.homeI18nAria));
    }
    for (const btn of root.querySelectorAll('[data-lang-set]')) {
      btn.setAttribute('aria-pressed', String(btn.dataset.langSet === currentLang));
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
        // Documento mínimo sem suporte a CustomEvent: o idioma já foi aplicado.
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
  const langButton = root.querySelector('[data-action="language"]');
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

  const emitModule = (action, extra = {}) => {
    if (typeof onModule === 'function') {
      onModule(action, { id: action, source: 'home', lang: currentLang, root, ...extra });
    }
  };

  function onClick(event) {
    const target = event.target;
    if (!target?.closest) return;

    const option = target.closest('[data-lang-set]');
    if (option && root.contains(option)) {
      const chosen = setLanguage(option.dataset.langSet);
      closeLanguage();
      emitModule('language', { lang: chosen });
      return;
    }

    const button = target.closest('[data-action]');
    if (!button || !root.contains(button)) return;
    const action = button.dataset.action;

    if (action === 'language') { toggleLanguage(); emitModule('language', { event: 'open' }); return; }
    if (action === 'tools') { return; } // <details> abre/fecha nativamente.
    if (action === 'start') { if (typeof onStart === 'function') onStart(); return; }
    if (action === 'demo') { if (typeof onDemo === 'function') onDemo(); return; }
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
