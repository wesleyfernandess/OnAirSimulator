// Idiomas da interface (contrato docs/contratos/i18n.md).
// Adicionar um idioma = acrescentar em LANGS e preencher a nova coluna em strings.js (e, na Etapa 2, nos dados).
// Nada no resto do código fixa pt/en/es: seletor, testes e voz do diretor leem desta lista.
//   code: chave da coluna em strings.js e nos campos { pt, en, ... } dos dados
//   name: nome no próprio idioma (aparece no seletor)
//   htmlLang: <html lang>, formatação de número (Intl) e fala do navegador (speechSynthesis)
//   voice: tem voz gravada do diretor em assets/voz/<code>/ (sem isso, o simulador usa a fala do navegador)
import { STRINGS } from './strings.js';

export const LANGS = [
  { code: 'pt', name: 'Português', htmlLang: 'pt-BR', voice: true },
  { code: 'en', name: 'English', htmlLang: 'en', voice: true },
  { code: 'es', name: 'Español', htmlLang: 'es', voice: true }
];
export const BASE_LANG = 'pt';      // idioma de origem: toda chave tem
export const FALLBACK_LANG = 'en';  // segunda opção para idiomas sem tradução completa
export const LANG_KEY = 'onair-idioma-v1';

const codes = () => LANGS.map((l) => l.code);
export const langDef = (code = cur) => LANGS.find((l) => l.code === code) || LANGS.find((l) => l.code === BASE_LANG);
// Cadeia de fallback: escolhido → en → pt (pt só usa pt).
export const chain = (code = cur) => [...new Set([code, ...(code === BASE_LANG ? [] : [FALLBACK_LANG]), BASE_LANG])];

let cur = BASE_LANG;
try { const s = globalThis.localStorage?.getItem(LANG_KEY); if (codes().includes(s)) cur = s; } catch {}
const syncHtml = () => { if (globalThis.document?.documentElement) document.documentElement.lang = langDef().htmlLang; };
syncHtml();

export const lang = () => cur;

// Troca o idioma, salva e avisa quem precisa re-renderizar (evento 'onair:lang' no window).
export function setLang(code) {
  if (!codes().includes(code) || code === cur) return false;
  cur = code;
  try { globalThis.localStorage?.setItem(LANG_KEY, code); } catch {}
  syncHtml();
  try { globalThis.dispatchEvent?.(new CustomEvent('onair:lang', { detail: { lang: code } })); } catch {}
  return true;
}

// Resolve um texto que pode ser string (só pt, como nos dados de hoje) ou { pt, en, es, ... }.
export function tx(v, code = cur) {
  if (v == null) return '';
  if (typeof v !== 'object') return String(v);
  for (const c of chain(code)) if (v[c] != null && v[c] !== '') return v[c];
  return '';
}

const fill = (s, vars) => vars ? s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m)) : s;

// Frase da interface pela chave, com interpolação {n}. Chave inexistente devolve a própria chave (nunca quebra).
export function t(key, vars, code = cur) {
  const e = STRINGS[key];
  return e ? fill(tx(e, code), vars) : key;
}
// Plural simples: chave.one quando n === 1, senão chave.other. {n} já vem formatado por idioma.
export function tn(key, n, vars, code = cur) {
  return t(`${key}.${n === 1 ? 'one' : 'other'}`, { n: num(n, 0, code), ...vars }, code);
}

// Número por idioma (Intl pelo htmlLang): pt/es 4.000, en 4,000. Agrupa milhar sempre
// (o espanhol, por padrão, não agrupa 4 dígitos).
const fmts = new Map();
export function num(n, digits = 0, code = cur) {
  const loc = langDef(code).htmlLang, k = `${loc}|${digits}`;
  if (!fmts.has(k)) {
    const o = { minimumFractionDigits: digits, maximumFractionDigits: digits };
    let f;
    try { f = new Intl.NumberFormat(loc, { ...o, useGrouping: 'always' }); f.format(1); } catch { f = new Intl.NumberFormat(loc, o); }
    fmts.set(k, f);
  }
  return fmts.get(k).format(n);
}

// Texto que chega pronto em pt (ex. avisos do motor) traduzido pelo molde pt das chaves com `prefix`:
// cada {variável} vira um grupo; frases emendadas ("Não encaixa... Use um conversor...") são traduzidas por partes.
// Uma variável não atravessa fim de frase (". "). Sem molde que bata, o trecho fica como veio (nunca quebra).
const moldCache = new Map();
const molds = (prefix) => {
  if (!moldCache.has(prefix)) moldCache.set(prefix, Object.keys(STRINGS).filter((k) => k.startsWith(prefix)).map((k) => {
    const vars = [], src = STRINGS[k][BASE_LANG];
    const re = src.split(/(\{\w+\})/).map((part) => {
      const m = part.match(/^\{(\w+)\}$/);
      if (m) { vars.push(m[1]); return '((?:[^.]|\\.(?!\\s))+?)'; }
      return part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }).join('');
    return { k, vars, full: new RegExp(`^${re}$`), head: /[.!?]$/.test(src) ? new RegExp(`^${re}\\s+`) : null };
  }));
  return moldCache.get(prefix);
};
// `mapVar(nome, valor, code)` (opcional) traduz cada variável capturada antes de entrar na frase (ex. nome de
// equipamento ou rótulo de requisito que o motor embutiu em pt); devolve o valor como veio quando não conhece.
export function fromBase(msg, prefix, code = cur, mapVar) {
  if (msg == null) return '';
  if (code === BASE_LANG) return String(msg);
  const out = [], list = molds(prefix);
  let rest = String(msg);
  while (rest) {
    let hit = null;
    for (const e of list) { const m = rest.match(e.full); if (m) { hit = [e, m, '']; break; } }
    if (!hit) for (const e of list) { const m = e.head && rest.match(e.head); if (m) { hit = [e, m, rest.slice(m[0].length)]; break; } }
    if (!hit) { out.push(rest); break; }
    const [e, m, tail] = hit;
    out.push(t(e.k, Object.fromEntries(e.vars.map((v, i) => [v, mapVar ? mapVar(v, m[i + 1], code) : m[i + 1]])), code));
    rest = tail;
  }
  return out.join(' ');
}

// Textos fixos do HTML: data-i18n="chave" (textContent) e data-i18n-attr="atributo:chave;atributo:chave".
export function applyI18n(root = document) {
  root.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  root.querySelectorAll('[data-i18n-attr]').forEach((el) => {
    for (const pair of el.dataset.i18nAttr.split(';')) {
      const [attr, key] = pair.split(':').map((s) => s.trim());
      if (attr && key) el.setAttribute(attr, t(key));
    }
  });
}

// Seletor de idioma (<select>) preenchido a partir de LANGS. Troca chama setLang (evento 'onair:lang').
export function langSelect(sel) {
  sel.innerHTML = '';
  for (const l of LANGS) {
    const o = document.createElement('option');
    o.value = l.code; o.textContent = l.name; o.lang = l.htmlLang;
    sel.append(o);
  }
  sel.value = cur;
  sel.addEventListener('change', () => setLang(sel.value));
  const sync = () => { if (!sel.isConnected) removeEventListener('onair:lang', sync); else sel.value = cur; };
  addEventListener('onair:lang', sync);
}
