// Extras opcionais: painel do dia, loja da produtora e ensaio de estabilidade.
// Carregados depois do app principal para não acoplar esses módulos ao núcleo.
import { mountDayPanel } from './day-panel.js';
import { mountShop } from './shop.js';
import { mountRehearsalPanel } from './rehearsal-panel.js';

function phaseId() {
  try { return localStorage.getItem('onair-fase-atual') || 'f1-forum'; } catch { return 'f1-forum'; }
}

let dayApi = null;
function mountDay(id = phaseId()) {
  try {
    dayApi?.destroy?.();
    dayApi = mountDayPanel({ phaseId: id, collapsed: true });
  } catch (err) { console.warn('Dia do evento indisponível', err); }
}

function boot() {
  mountDay();
  try { mountShop(); } catch (err) { console.warn('Loja indisponível', err); }
  try { mountRehearsalPanel(); } catch (err) { console.warn('Ensaio indisponível', err); }
  document.addEventListener('onair:phase', (e) => mountDay(e.detail?.id || phaseId()));
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
else boot();
