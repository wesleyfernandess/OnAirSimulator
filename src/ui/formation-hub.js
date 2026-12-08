// Ponto único de acesso à formação. Substitui launchers independentes por um menu contextual.
// Módulos se registram em `onairFormationModules`; o hub também descobre módulos já carregados.
import { icon } from './icons.js';
import { t, tx, lang } from '../i18n/i18n.js';

const STYLE_ID = 'onair-formation-style';
const STYLE = `html.formacao-hub #bAcademy,html.formacao-hub #bSos,html.formacao-hub #bTutorial{display:none!important}
#bFormacao{white-space:nowrap}
#formationMenu{position:fixed;z-index:70;right:14px;top:64px;width:min(320px,calc(100vw - 28px));
background:#171d26f6;border:1px solid #46515e;border-radius:12px;padding:10px;box-shadow:0 14px 40px #0009}
#formationMenu h2{margin:2px 4px 8px;font:700 19px "Barlow Condensed",sans-serif;color:#f4d58d}
#formationMenu button{display:block;width:100%;text-align:left;min-height:44px;margin:5px 0;padding:9px 11px;
border-radius:9px;border:1px solid #39434f;background:#222c38;color:#e9ecf1;cursor:pointer}
#formationMenu button:hover{border-color:var(--amb)}
#formationMenu button:focus-visible{outline:3px solid var(--amb);outline-offset:2px}
#formationMenu small{display:block;color:var(--mute);font-size:12px}`;
const doc = globalThis.document;
if (doc && !doc.getElementById(STYLE_ID)) {
  const s = doc.createElement('style'); s.id = STYLE_ID; s.textContent = STYLE; doc.head.appendChild(s);
}

globalThis.onairFormationModules = globalThis.onairFormationModules || [];
let menu = null;

function modules() {
  const known = globalThis.onairFormationModules;
  const discovered = [
    { id: 'academy', label: () => t('formation.academy'), desc: () => t('formation.academyDesc'), api: () => globalThis.onairAcademy },
    { id: 'sos', label: () => t('formation.sos'), desc: () => t('formation.sosDesc'), api: () => globalThis.onairSos },
    { id: 'tutorial', label: () => tx({ pt: 'Tutorial A1–A8', en: 'Tutorial A1–A8', es: 'Tutorial A1–A8' }), desc: () => tx({ pt: 'Primeiras produções guiadas', en: 'First guided productions', es: 'Primeras producciones guiadas' }), api: () => globalThis.onairTutorial },
  ];
  const all = [...known, ...discovered];
  const seen = new Set();
  return all.filter((m) => {
    if (!m || seen.has(m.id)) return false;
    seen.add(m.id);
    return typeof (m.api ? m.api()?.open : m.open) === 'function' && (!m.available || m.available());
  });
}

function close() {
  menu?.remove(); menu = null;
  doc.getElementById('bFormacao')?.focus({ preventScroll: true });
}
function open() {
  if (menu) { close(); return; }
  menu = doc.createElement('div'); menu.id = 'formationMenu'; menu.setAttribute('role', 'dialog');
  menu.innerHTML = `<h2>${t('formation.title')}</h2>`;
  const list = modules();
  if (!list.length) {
    const p = doc.createElement('p'); p.className = 'small muted'; p.textContent = t('formation.empty');
    menu.appendChild(p);
  }
  for (const m of list) {
    const b = doc.createElement('button'); b.type = 'button'; b.dataset.formation = m.id;
    b.innerHTML = `<b>${tx(m.label())}</b><small>${tx(m.desc())}</small>`;
    b.addEventListener('click', () => { close(); (m.api ? m.api() : m).open(); });
    menu.appendChild(b);
  }
  doc.body.appendChild(menu);
  menu.querySelector('button')?.focus({ preventScroll: true });
}
function outside(e) {
  if (menu && !e.target.closest('#formationMenu') && !e.target.closest('#bFormacao')) close();
}

function boot() {
  if (doc.getElementById('bFormacao')) return;
  doc.documentElement.classList.add('formacao-hub');
  const b = doc.createElement('button'); b.id = 'bFormacao'; b.type = 'button'; b.className = 'btn';
  b.title = t('formation.open'); b.setAttribute('aria-label', t('formation.open'));
  b.innerHTML = `<span class="ic" aria-hidden="true">${icon('academy', 18)}</span><span class="lbl">${t('formation.short')}</span>`;
  b.addEventListener('click', (e) => { e.stopPropagation(); open(); });
  doc.querySelector('.top')?.appendChild(b);
  doc.addEventListener('click', outside);
  doc.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu) close(); });
  addEventListener('onair:lang', () => {
    b.title = t('formation.open'); b.setAttribute('aria-label', t('formation.open'));
    b.querySelector('.lbl').textContent = t('formation.short');
  });
}

globalThis.onairFormationHub = { open, close, modules, register: (m) => globalThis.onairFormationModules.push(m) };
if (doc) { if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', boot); else boot(); }
export { open, close, modules };
