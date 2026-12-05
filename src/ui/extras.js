// Extras opcionais: painel do dia, loja da produtora, gestão (#P5) e ensaio de estabilidade.
// Carregados depois do app principal para não acoplar esses módulos ao núcleo.
import { mountDayPanel } from './day-panel.js';
import { mountShop } from './shop.js';
import { mountProduction } from './production.js';
import { mountRehearsalPanel } from './rehearsal-panel.js';

function phaseId() {
  try { return localStorage.getItem('onair-fase-atual') || 'f1-forum'; } catch { return 'f1-forum'; }
}

let dayApi = null;
let productionApi = null;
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

function boot() {
  mountDay();
  try { mountShop(); } catch (err) { console.warn('Loja indisponível', err); }
  try { productionApi?.destroy?.(); productionApi = mountProduction(); } catch (err) { console.warn('Produtora indisponível', err); }
  try { mountRehearsalPanel(); } catch (err) { console.warn('Ensaio indisponível', err); }
  try { mountStationsLauncher(); } catch (err) { console.warn('Estações indisponíveis', err); }
  document.addEventListener('onair:phase', (e) => mountDay(e.detail?.id || phaseId()));
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
else boot();
