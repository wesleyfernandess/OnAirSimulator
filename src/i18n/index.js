// Infraestrutura de idioma (issue #10): funções puras, sem DOM e sem dependências.
// A interface de storage é mínima (getItem/setItem) para rodar no navegador e em testes.
// Fallback padrão de texto: idioma pedido -> inglês -> chave.
import pt from './pt.js';
import en from './en.js';
import es from './es.js';
import REQUIREMENTS_EN from './requirements-en.js';
import REQUIREMENTS_ES from './requirements-es.js';
import STRINGS from './strings.js';
import { resolveKey } from './aliases.js';

export const SUPPORTED = Object.freeze(['pt', 'en', 'es']);
export const DEFAULT_LANGUAGE = 'en';
export const STORAGE_KEY = 'onair-lang';
// Compatibilidade com o sistema incorporado pelo PR #38 na main (`onair-idioma-v1`).
export const LEGACY_STORAGE_KEY = 'onair-idioma-v1';

const DICTIONARIES = Object.freeze({ pt, en, es });
const REQUIREMENT_MAPS = Object.freeze({ en: REQUIREMENTS_EN, es: REQUIREMENTS_ES });

let currentLanguage = 'pt';
export function setCurrentLanguage(lang) { currentLanguage = normalizeLanguage(lang) || DEFAULT_LANGUAGE; return currentLanguage; }
export function getCurrentLanguage() { return currentLanguage; }

// tx: lê um campo multilíngue (objeto {pt,en,es}) com fallback en → pt.
// Textos antigos em string simples continuam funcionando.
export function tx(field, lang = currentLanguage) {
  if (field == null) return field;
  if (typeof field === 'string') return field;
  if (typeof field !== 'object') return String(field);
  const wanted = normalizeLanguage(lang);
  const value = field[wanted];
  if (isText(value)) return value;
  if (isText(field.en)) return field.en;
  if (isText(field.pt)) return field.pt;
  const first = Object.values(field).find(isText);
  return first || '';
}

// HTML lang usa BCP 47: português brasileiro é pt-BR, inglês e espanhol não precisam de região.
const DOCUMENT_LANGUAGE = Object.freeze({ pt: 'pt-BR', en: 'en', es: 'es' });

// Categorias do catálogo continuam em PT nos dados; o slug é a chave independente de idioma.
const CATEGORY_KEYS = Object.freeze({
  'Vídeo': 'video',
  'Computadores': 'computers',
  'Áudio': 'audio',
  'Rede': 'network',
  'Energia': 'power',
  'Suporte e equipe': 'support',
  'Iluminação': 'lighting',
  'Local': 'local'
});

// Capítulos dos briefings também são dados em PT; a tradução é global por capítulo.
const CHAPTER_KEYS = Object.freeze({
  'Assistente de montagem': 'assistant',
  'Operador de montagem': 'operator',
  'Fundamentos': 'fundamentals',
  'Pequenas produções': 'smallProductions',
  'Eventos sociais e corporativos': 'corporate',
  'Música e entretenimento': 'music',
  'Esportes': 'sports',
  'Televisão': 'television'
});

const hasOwn = (object, key) => Object.prototype.hasOwnProperty.call(object, key);
const isText = (value) => typeof value === 'string' && value.trim().length > 0;

// 'pt-BR', 'PT_br', 'pt' -> 'pt'; tags vazias ou não textuais -> ''.
function baseTag(value) {
  if (typeof value !== 'string') return '';
  const tag = value.trim().toLowerCase().replace(/_/g, '-');
  return tag ? tag.split('-')[0] : '';
}

// Acesso por caminho pontuado, sem atravessar protótipo.
function lookup(dictionary, key) {
  if (!isText(key)) return undefined;
  let node = dictionary;
  for (const part of key.split('.')) {
    if (node == null || typeof node !== 'object' || !hasOwn(node, part)) return undefined;
    node = node[part];
  }
  return node;
}

// Valor do idioma pedido ou do inglês. Não faz fallback para a chave: quem chama decide.
function localizedValue(lang, key) {
  const language = normalizeLanguage(lang);
  const own = lookup(DICTIONARIES[language], key);
  if (own !== undefined) return own;
  if (language !== DEFAULT_LANGUAGE) return lookup(DICTIONARIES[DEFAULT_LANGUAGE], key);
  return undefined;
}

function translatedText(lang, key, fallback) {
  const value = localizedValue(lang, key);
  return isText(value) ? value : fallback;
}

function interpolate(template, vars) {
  return template.replace(/\{(\w+)\}/g, (match, name) => {
    if (!vars || typeof vars !== 'object' || !hasOwn(vars, name)) return match;
    const value = vars[name];
    return value === undefined || value === null ? match : String(value);
  });
}

/** Normaliza uma tag de idioma para um dos códigos suportados; desconhecido vira 'en'. */
export function normalizeLanguage(lang) {
  const base = baseTag(lang);
  return SUPPORTED.includes(base) ? base : DEFAULT_LANGUAGE;
}

/**
 * Detecta o idioma do navegador. Aceita string ou lista (navigator.languages).
 * pt-BR/pt-PT -> 'pt'; es-* -> 'es'; en-* -> 'en'; qualquer outro/ausente -> 'en'.
 */
export function detectLanguage(navigatorLanguage) {
  const candidates = Array.isArray(navigatorLanguage) ? navigatorLanguage : [navigatorLanguage];
  for (const candidate of candidates) {
    const base = baseTag(candidate);
    if (SUPPORTED.includes(base)) return base;
  }
  return DEFAULT_LANGUAGE;
}

/**
 * Lê a preferência salva. Devolve um código suportado ou null quando não há
 * preferência válida — o chamador então usa detectLanguage() como fallback.
 */
export function loadLanguage(storage) {
  if (!storage || typeof storage.getItem !== 'function') return null;
  try {
    const stored = storage.getItem(STORAGE_KEY) ?? storage.getItem(LEGACY_STORAGE_KEY);
    const base = baseTag(stored);
    return SUPPORTED.includes(base) ? base : null;
  } catch {
    return null;
  }
}

/** Salva a preferência normalizada e devolve o código efetivamente gravado. */
export function saveLanguage(storage, lang) {
  const language = normalizeLanguage(lang);
  if (storage && typeof storage.setItem === 'function') {
    try {
      storage.setItem(STORAGE_KEY, language);
      storage.setItem(LEGACY_STORAGE_KEY, language);
    } catch {
      // Storage bloqueado (modo privado/cota cheia) não pode derrubar a UI.
    }
  }
  return language;
}

/**
 * Traduz uma chave com interpolação. Fallback: idioma -> inglês -> a própria chave.
 * Placeholders sem variável correspondente são preservados.
 */
const LANGUAGE_ARG = /^[a-zA-Z][a-zA-Z_-]{0,8}$/;

// Aceita as duas assinaturas em uso no projeto:
//   t('pt', 'chave', vars)  — contrato anterior da homologação
//   t('chave', vars)        — contrato incorporado pelo PR #38 na main
export function t(langOrKey, keyOrVars, vars = {}) {
  const explicitLanguage = typeof keyOrVars === 'string' && LANGUAGE_ARG.test(String(langOrKey));
  const language = explicitLanguage ? normalizeLanguage(langOrKey) : currentLanguage;
  const key = resolveKey(explicitLanguage ? keyOrVars : String(langOrKey));
  const values = explicitLanguage ? vars : (keyOrVars && typeof keyOrVars === 'object' ? keyOrVars : {});
  const entry = STRINGS[key];
  if (entry) {
    const value = isText(entry[language]) ? entry[language]
      : isText(entry.en) ? entry.en
        : isText(entry.pt) ? entry.pt : '';
    if (value) return interpolate(value, values);
  }
  const value = localizedValue(language, key);
  if (!isText(value)) return key;
  return interpolate(value, values);
}

/** Cria uma função t(key, vars) presa a um idioma já normalizado. */
export function translator(lang) {
  const language = normalizeLanguage(lang);
  const translate = (key, vars) => t(language, key, vars);
  translate.lang = language;
  return translate;
}

function localizeCategory(lang, category) {
  const slug = CATEGORY_KEYS[category];
  return slug ? translatedText(lang, `categories.${slug}`, category) : category;
}

function localizeChapter(lang, chapter) {
  const slug = CHAPTER_KEYS[chapter];
  return slug ? translatedText(lang, `chapters.${slug}`, chapter) : chapter;
}

function localizeRundownItem(item, translation) {
  if (Array.isArray(item)) {
    // Formato dos briefings: [horário, título, descrição]. O horário não é traduzido.
    return item.map((value, index) =>
      index > 0 && Array.isArray(translation) && isText(translation[index]) ? translation[index] : value
    );
  }
  if (item && typeof item === 'object') {
    if (!translation || typeof translation !== 'object' || Array.isArray(translation)) return { ...item };
    const out = { ...item };
    for (const field of ['title', 'desc', 'description', 'label']) {
      if (isText(translation[field])) out[field] = translation[field];
    }
    return out;
  }
  return item;
}

/**
 * Copia um equipamento traduzindo name, desc e cat quando o id tem entrada no
 * dicionário. Itens sem entrada mantêm name/desc/cat em PT (fallback explícito).
 * id, ports, price e roles nunca são alterados.
 */
export function localizeEquipment(lang, equipment) {
  if (!equipment || typeof equipment !== 'object') return equipment;
  const entry = typeof equipment.id === 'string'
    ? localizedValue(lang, `equipment.${equipment.id}`)
    : undefined;
  const translated = entry && typeof entry === 'object';
  const out = { ...equipment };
  out.name = translated && isText(entry.name) ? entry.name : equipment.name;
  out.desc = translated && isText(entry.desc) ? entry.desc : equipment.desc;
  out.cat = translated ? localizeCategory(lang, equipment.cat) : equipment.cat;
  return out;
}

/**
 * Copia uma fase traduzindo title, summary, client, chapter, notes e rundown
 * quando o id tem entrada em phases.*. O capítulo usa o valor do mapa (já
 * traduzido) e, se ele faltar, cai em chapters.*. Fases sem entrada no mapa
 * ficam inteiras em PT, inclusive o capítulo (fallback explícito). id e
 * requirements permanecem intactos; o objeto original nunca é mutado.
 * notes/rundown são parciais: índices sem tradução preservam o texto PT.
 */
export function localizePhase(lang, phase) {
  if (!phase || typeof phase !== 'object') return phase;
  const entry = typeof phase.id === 'string'
    ? localizedValue(lang, `phases.${phase.id}`)
    : undefined;
  const translated = entry && typeof entry === 'object';
  const pick = (field, fallback) => (translated && isText(entry[field]) ? entry[field] : fallback);

  const out = { ...phase };
  out.title = pick('title', phase.title);
  out.summary = pick('summary', phase.summary);
  out.client = pick('client', phase.client);
  out.chapter = translated && isText(entry.chapter)
    ? entry.chapter
    : translated
      ? localizeChapter(lang, phase.chapter)
      : phase.chapter;

  out.notes = Array.isArray(phase.notes)
    ? phase.notes.map((note, index) =>
      translated && Array.isArray(entry.notes) && isText(entry.notes[index]) ? entry.notes[index] : note
    )
    : phase.notes;

  out.rundown = Array.isArray(phase.rundown)
    ? phase.rundown.map((item, index) =>
      localizeRundownItem(item, translated && Array.isArray(entry.rundown) ? entry.rundown[index] : undefined)
    )
    : phase.rundown;

  // Checklist: traduz label/hint sem tocar em id/check/reference da fase original.
  const language = normalizeLanguage(lang);
  const reqMap = REQUIREMENT_MAPS[language]?.[phase.id];
  if (reqMap && Array.isArray(phase.requirements)) {
    out.requirements = phase.requirements.map((r) => {
      const tr = r && typeof r.id === 'string' ? reqMap[r.id] : null;
      if (!tr) return r;
      return {
        ...r,
        label: isText(tr.label) ? tr.label : r.label,
        hint: isText(tr.hint) ? tr.hint : r.hint,
      };
    });
  }

  return out;
}

/**
 * Traduz um erro do motor. Códigos previstos: wrong_type, busy, missing_power,
 * no_signal, phantom_required e poe_required. Código desconhecido usa errors.unknown.
 */
export function localizeError(lang, code, vars = {}) {
  const codeLabel = isText(code) ? code : 'unknown';
  const safeVars = vars && typeof vars === 'object' ? vars : {};
  const message = localizedValue(lang, `errors.${codeLabel}`);
  if (isText(message)) return interpolate(message, { code: codeLabel, ...safeVars });
  return interpolate(t(lang, 'errors.unknown'), { code: codeLabel, ...safeVars });
}

/**
 * Aplica idioma, título e meta description no documento. Aceita um Document real
 * ou um objeto mínimo de teste; nunca lança quando falta documentElement/head/meta.
 */
export function applyDocumentLanguage(lang, doc) {
  const language = normalizeLanguage(lang);
  if (!doc || (typeof doc !== 'object' && typeof doc !== 'function')) return language;

  try {
    if (doc.documentElement && typeof doc.documentElement === 'object') {
      doc.documentElement.lang = DOCUMENT_LANGUAGE[language];
    }
  } catch {
    // Documento fake com propriedade somente leitura: segue para título/descrição.
  }

  try {
    doc.title = t(language, 'ui.meta.title');
  } catch {
    // Ignora documento sem title gravável.
  }

  try {
    const description = t(language, 'ui.meta.description');
    const meta = typeof doc.querySelector === 'function'
      ? doc.querySelector('meta[name="description"]')
      : null;
    if (meta) {
      meta.content = description;
      if (!meta.name) meta.name = 'description';
    } else if (doc.head && typeof doc.createElement === 'function' && typeof doc.head.appendChild === 'function') {
      const created = doc.createElement('meta');
      created.name = 'description';
      created.content = description;
      doc.head.appendChild(created);
    }
  } catch {
    // Documento mínimo sem meta/head: não é motivo para quebrar a troca de idioma.
  }

  return language;
}
