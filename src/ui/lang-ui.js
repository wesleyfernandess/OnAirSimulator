// Seletor de idioma (issue #10): monta o controle no cabeçalho, persiste a escolha
// e traduz os rótulos estáticos marcados. O conteúdo editorial completo continua
// nos dicionários de src/i18n e nos fallbacks documentados.
import {
  SUPPORTED, DEFAULT_LANGUAGE, detectLanguage, normalizeLanguage,
  loadLanguage, saveLanguage, t, applyDocumentLanguage, setCurrentLanguage,
} from '../i18n/index.js';

const LABELS = [
  ['#bFases .lbl', 'ui.nav.phases'],
  ['#bBrief', 'ui.actions.briefing'],
  ['#bOnline .lbl', 'ui.actions.online'],
  ['#bReport .lbl', 'ui.actions.report'],
  ['#bDiff .lbl', 'ui.actions.difficulty'],
];

export function initLanguage({ storage = null, doc = document } = {}) {
  let store = storage;
  if (!store) {
    try { store = window.localStorage; } catch { store = null; }
  }
  const saved = loadLanguage(store);
  const initial = saved || detectLanguage(globalThis.navigator?.language);
  let lang = normalizeLanguage(initial);

  const apply = (next, { save = true } = {}) => {
    lang = normalizeLanguage(next);
    setCurrentLanguage(lang);
    if (save) saveLanguage(store, lang);
    applyDocumentLanguage(lang, doc);
    for (const [selector, key] of LABELS) {
      const el = doc.querySelector(selector);
      if (el) el.textContent = t(lang, key);
    }
    const reset = doc.querySelector('#bReset .full');
    if (reset) reset.textContent = t(lang, 'ui.actions.reset');
    const select = doc.getElementById('bLang');
    if (select) select.value = lang;
    doc.dispatchEvent?.(new CustomEvent('onair:lang', { detail: { lang } }));
    return lang;
  };

  const parent = doc.querySelector('.top') || doc.body;
  if (parent && !doc.getElementById('bLang')) {
    const label = doc.createElement('label');
    label.className = 'btn langsel';
    label.title = t(lang, 'ui.actions.language');
    label.innerHTML = `<span class="lbl">${t(lang, 'ui.actions.language')}</span>
      <select id="bLang" aria-label="${t(lang, 'ui.actions.language')}">
        ${SUPPORTED.map((code) => `<option value="${code}">${code.toUpperCase()}</option>`).join('')}
      </select>`;
    const select = label.querySelector('select');
    select.value = lang;
    select.addEventListener('change', () => apply(select.value));
    const before = doc.getElementById('bTest');
    parent.insertBefore(label, before || null);
  }

  apply(lang, { save: false });
  return { get lang() { return lang; }, setLanguage: (next) => apply(next), t: (key, vars) => t(lang, key, vars) };
}

export { DEFAULT_LANGUAGE, SUPPORTED, t };
