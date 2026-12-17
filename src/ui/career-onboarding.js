// Integração Tutorial A1–A8 → Formação B1–B2 → campanha.
// Não reimplementa o tutorial: apenas coordena o início de uma carreira nova com os módulos já publicados.
// Funciona sem o tutorial instalado (não bloqueia a partida) e nunca altera saves antigos.
const KEY = 'onair-onboarding-v1';
const CAREER_KEY = 'onair-carreira-v1';

const load = () => {
  try { const p = JSON.parse(localStorage.getItem(KEY)); return p && typeof p === 'object' ? p : { done: false, skipped: false, startedAt: null }; }
  catch { return { done: false, skipped: false, startedAt: null }; }
};
const save = (p) => { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch {} };

export function isNewCareer() {
  try {
    const raw = JSON.parse(localStorage.getItem(CAREER_KEY));
    if (!raw) return true;
    return !raw.xp && !raw.phases && !Object.keys(raw.phases || {}).length;
  } catch { return true; }
}

export function markDone(skipped = false) {
  save({ done: true, skipped, startedAt: load().startedAt || new Date().toISOString() });
}

let watching = false, started = false;

function finish() {
  const p = load(); save({ ...p, done: true, startedAt: p.startedAt || new Date().toISOString() });
  const next = globalThis.onairB1?.open;
  if (typeof next === 'function' && !p.skipped) next();
}

function maybeStart() {
  if (started || !isNewCareer()) return;
  const p = load(); if (p.done) return;
  const tutorial = globalThis.onairTutorial;
  if (!tutorial || typeof tutorial.open !== 'function') return;
  started = true;
  save({ ...p, startedAt: p.startedAt || new Date().toISOString() });
  tutorial.open();
}

function boot() {
  if (watching) return;
  watching = true;
  document.addEventListener('click', (e) => {
    if (!e.target.closest?.('[data-play]')) return;
    setTimeout(maybeStart, 250);
  }, true);
  addEventListener('onair:tutorial:exit', finish);
  addEventListener('onair:onboarding:skip', () => { markDone(true); started = false; });
}

globalThis.onairOnboarding = { load, save, markDone, isNewCareer, maybeStart, finish };
if (globalThis.document) {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
}
export { maybeStart, finish, load };
