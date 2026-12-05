// Saída individual: ?source=cam1|cam2|cam3|cam4|replayA|replayB|program|preview|gc
// Esta página é SOMENTE leitora do estado da sessão compartilhada. Não chama
// createStationSession, não inicia relógio, não carrega bancada e não começa partida.
// Se a origem não for http(s) (Browser Source com HTML próprio, file://, etc.),
// o barramento fica isolado: OBS/vMix não herda contexto automaticamente.
import {
  createSessionBus,
  deriveOutputState,
  projectSession,
  OUTPUT_SOURCES,
  OUTPUT_LABEL,
  CONTRACT_VERSION
} from '../src/integrations/session-bus.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const requested = params.get('source') || 'program';
const output = OUTPUT_SOURCES.includes(requested) ? requested : 'program';
const SESSION_KEY = 'onair-integrations-session';

function read(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}
function write(key, value) {
  try { localStorage.setItem(key, value); } catch { /* armazenamento bloqueado */ }
}

let sessionId = params.get('session') || read(SESSION_KEY);
if (!sessionId) {
  sessionId = `out-${Date.now().toString(36)}`;
  write(SESSION_KEY, sessionId);
}

const bus = createSessionBus({ sessionId, source: output });
const description = bus.describe();
let currentState = bus.getState();
let currentView = null;

function clock(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const min = String(Math.floor(total / 60)).padStart(2, '0');
  const sec = String(total % 60).padStart(2, '0');
  return `${min}:${sec}`;
}

function render(state) {
  currentState = state || null;
  currentView = deriveOutputState(currentState, output);
  const view = currentView;

  $('sourceChip').textContent = OUTPUT_LABEL[output];
  $('sourceLabel').textContent = view.label;
  $('sourceMeta').textContent = view.sourceId ? `Fonte ${view.sourceId}` : 'Sem fonte resolvida';
  $('stateMessage').textContent = view.message;
  $('clock').textContent = clock(view.clockMs);
  $('sessionMeta').textContent = `Sessão ${view.sessionId || sessionId}`;
  $('modeMeta').textContent = `${description.transport}${description.sharedContext ? '' : ' · isolado'}`;
  $('contractMeta').textContent = `${CONTRACT_VERSION} · ${description.limitation || 'mesma origem'}`;

  const tally = $('tally');
  tally.hidden = !view.tally;
  tally.textContent = view.tally === 'PREVIEW' ? 'PVW' : 'NO AR';
  tally.classList.toggle('preview', view.tally === 'PREVIEW');

  document.body.classList.toggle('transparent', view.transparent);
  const overlay = $('gcOverlay');
  overlay.hidden = !(view.gc.active && view.gc.text);
  $('gcText').textContent = view.gc.text || '';
}

$('sourceNav').innerHTML = OUTPUT_SOURCES.map((id) => {
  const query = new URLSearchParams({ source: id, session: sessionId });
  return `<a href="?${query.toString()}"${id === output ? ' class="on"' : ''}>${OUTPUT_LABEL[id]}</a>`;
}).join('');

bus.onState(render);
render(currentState);

// Superfície estável para QA e para um publicador autorizado. Nada aqui cria
// sessão: publishState apenas repassa um snapshot já existente ao barramento.
window.OnAirIntegrations = {
  contract: CONTRACT_VERSION,
  output,
  outputSources: [...OUTPUT_SOURCES],
  startedSession: false,
  bus,
  projectSession,
  deriveOutputState,
  publishState: (state) => bus.publishState(state),
  get state() { return currentState; },
  get view() { return currentView; },
  describe: () => bus.describe()
};
