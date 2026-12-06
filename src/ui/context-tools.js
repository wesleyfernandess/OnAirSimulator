// Ferramentas contextuais da etapa de produção.
// Contrato: onair.context.tools/1
// Este módulo NÃO reimplementa nenhum módulo existente: cada ferramenta apenas
// delega para `onAction(toolId, payload)`. A ponte com extras.js é feita pelo
// orquestrador. Nenhum botão é injetado no menu principal (.catlinks).
export const CONTEXT_TOOLS_CONTRACT = 'onair.context.tools/1';

export const STORAGE_KEY = 'onair-ferramentas-contexto-v1';
const MAX_VISIBLE = 3;

// Mapa explícito e canônico: etapa -> ferramentas. A ordem é a ordem de exibição.
export const STAGES = Object.freeze({
  briefing: Object.freeze(['briefing', 'cronometro']),
  planejamento: Object.freeze(['planta', 'comparador', 'presets']),
  montagem: Object.freeze(['inspector', 'monitor', 'checklist', 'ambiente3d', 'estudio3d']),
  ensaio: Object.freeze(['ensaio', 'monitor', 'diagnostico']),
  operacao: Object.freeze(['estacoes', 'replay', 'gc', 'direcao']),
  falhas: Object.freeze(['monitor', 'diagnostico']),
  encerramento: Object.freeze(['relatorio', 'avaliacao']),
});

export const STAGE_LABELS = Object.freeze({
  briefing: 'Briefing',
  planejamento: 'Planejamento',
  montagem: 'Montagem',
  ensaio: 'Ensaio',
  operacao: 'Operação',
  falhas: 'Falhas',
  encerramento: 'Encerramento',
});

// Rótulo curto e módulo de origem de cada ferramenta (somente referência;
// nenhum import é feito aqui — ver `onAction`).
export const TOOLS = Object.freeze({
  briefing: Object.freeze({ label: 'Briefing', module: 'src/ui/app.js' }),
  cronometro: Object.freeze({ label: 'Cronômetro', module: 'src/ui/timer-ui.js' }),
  planta: Object.freeze({ label: 'Planta', module: 'src/ui/plan.js' }),
  comparador: Object.freeze({ label: 'Comparador', module: 'src/ui/comparator.js' }),
  presets: Object.freeze({ label: 'Presets', module: 'src/ui/plan.js' }),
  inspector: Object.freeze({ label: 'Inspector', module: 'src/ui/inspector.js' }),
  monitor: Object.freeze({ label: 'Monitor de sinal', module: 'src/ui/signal-monitor.js' }),
  checklist: Object.freeze({ label: 'Checklist', module: 'src/ui/app.js' }),
  ambiente3d: Object.freeze({ label: 'Ambiente 3D', module: 'src/ui/scene3d.js' }),
  estudio3d: Object.freeze({ label: 'Estúdio 3D', module: 'src/ui/studio3d.js' }),
  ensaio: Object.freeze({ label: 'Ensaio', module: 'src/ui/rehearsal-panel.js' }),
  diagnostico: Object.freeze({ label: 'Diagnóstico', module: 'src/ui/sandbox.js' }),
  estacoes: Object.freeze({ label: 'Estações', module: 'operacao/estacoes.html' }),
  replay: Object.freeze({ label: 'Replay', module: 'src/ui/replay-host.js' }),
  gc: Object.freeze({ label: 'GC', module: 'operacao/estacoes.html' }),
  direcao: Object.freeze({ label: 'Direção', module: 'operacao/estacoes.html' }),
  relatorio: Object.freeze({ label: 'Relatório financeiro', module: 'src/ui/finance-ui.js' }),
  avaliacao: Object.freeze({ label: 'Avaliação', module: 'src/ui/assessments.js' }),
});

// Passos do ciclo canônico (src/data/event-cycle.js) e nomes de etapa viram
// a mesma chave normalizada. Passos de logística entram no planejamento;
// conferência/fechamento entram no encerramento.
const RAW_STEP_TO_STAGE = Object.freeze({
  briefing: 'briefing',
  visita: 'planejamento',
  planejamento: 'planejamento',
  selecao: 'planejamento',
  equipe: 'planejamento',
  materiais: 'planejamento',
  transporte: 'planejamento',
  montagem: 'montagem',
  configuracao: 'montagem',
  ensaio: 'ensaio',
  operacao: 'operacao',
  falhas: 'falhas',
  encerramento: 'encerramento',
  desmontagem: 'encerramento',
  conferencia: 'encerramento',
  'fechamento-financeiro': 'encerramento',
  avaliacao: 'encerramento',
});

const slug = (value) => String(value ?? '')
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .toLowerCase().replace(/[\s_-]+/g, '');

export const STEP_TO_STAGE = Object.freeze(Object.fromEntries(
  Object.entries(RAW_STEP_TO_STAGE).map(([step, stage]) => [slug(step), stage]),
));

// Normaliza stepId ou phaseId para uma das sete etapas do mapa.
export function resolveStage({ stepId = null, phaseId = null } = {}) {
  for (const value of [stepId, phaseId]) {
    const stage = STEP_TO_STAGE[slug(value)];
    if (stage) return stage;
  }
  return null;
}

function ensureStyles(doc) {
  if (!doc || typeof doc.createElement !== 'function' || !doc.head || typeof doc.head.appendChild !== 'function') return;
  if (typeof doc.getElementById === 'function' && doc.getElementById('onair-context-tools-css')) return;
  if (typeof doc.querySelector === 'function' && doc.querySelector('link[href*="context-tools.css"]')) return;
  const link = doc.createElement('link');
  link.id = 'onair-context-tools-css';
  link.rel = 'stylesheet';
  link.href = new URL('./context-tools.css', import.meta.url).href;
  doc.head.appendChild(link);
}

function clear(node) {
  if (!node) return;
  if (typeof node.replaceChildren === 'function') { node.replaceChildren(); return; }
  if (Array.isArray(node.children)) node.children = [];
  node.textContent = '';
}

const inert = () => ({
  root: null,
  setStep() {},
  setBench() {},
  activeTools: () => [],
  destroy() {},
});

/**
 * Monta o painel de ferramentas contextuais.
 * @param {{doc, win, host, phaseId, stepId, bench, onAction}} options
 * @returns {{root, setStep, setBench, activeTools, destroy}}
 */
export function mountContextTools({
  doc = globalThis.document,
  win = globalThis.window,
  host = null,
  phaseId = null,
  stepId = null,
  bench = null,
  onAction = null,
} = {}) {
  if (!doc || typeof doc.createElement !== 'function') return inert();

  ensureStyles(doc);

  const saved = (() => {
    try {
      const raw = win?.localStorage?.getItem(STORAGE_KEY);
      const value = raw ? JSON.parse(raw) : null;
      return value && STAGES[value.stage] ? value : null;
    } catch { return null; }
  })();

  let currentPhaseId = phaseId ?? saved?.phaseId ?? null;
  let currentStepId = stepId ?? saved?.stepId ?? null;
  let stage = resolveStage({ stepId: currentStepId, phaseId: currentPhaseId }) || saved?.stage || 'briefing';
  let currentBench = bench;
  let page = 0;
  let destroyed = false;

  const root = doc.createElement('section');
  root.id = 'onair-context-tools';
  root.className = 'ct-panel';
  root.setAttribute('role', 'region');
  root.setAttribute('aria-label', 'Ferramentas desta etapa');

  const head = doc.createElement('div');
  head.className = 'ct-head';
  const title = doc.createElement('h2');
  title.className = 'ct-title';
  title.textContent = 'Ferramentas desta etapa';
  const badge = doc.createElement('span');
  badge.className = 'ct-stage';
  head.appendChild(title);
  head.appendChild(badge);

  const steps = doc.createElement('nav');
  steps.className = 'ct-steps';
  steps.setAttribute('aria-label', 'Etapa da produção');

  const list = doc.createElement('div');
  list.className = 'ct-list';
  list.setAttribute('role', 'group');
  list.setAttribute('aria-label', 'Ferramentas disponíveis');

  const pager = doc.createElement('button');
  pager.type = 'button';
  pager.className = 'ct-pager';
  pager.hidden = true;

  const status = doc.createElement('p');
  status.className = 'ct-status';
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');

  root.appendChild(head);
  root.appendChild(steps);
  root.appendChild(list);
  root.appendChild(pager);
  root.appendChild(status);
  if (host && typeof host.appendChild === 'function') host.appendChild(root);

  function persist() {
    try {
      win?.localStorage?.setItem(STORAGE_KEY, JSON.stringify({
        phaseId: currentPhaseId, stepId: currentStepId, stage,
      }));
    } catch { /* armazenamento opcional */ }
  }

  function visibleTools() {
    const tools = STAGES[stage] || [];
    const start = page * MAX_VISIBLE;
    return tools.slice(start, start + MAX_VISIBLE);
  }

  function announce(text) {
    status.textContent = text || '';
  }

  function invoke(toolId) {
    if (destroyed || !(STAGES[stage] || []).includes(toolId)) return null;
    const tool = TOOLS[toolId];
    const payload = {
      phaseId: currentPhaseId,
      stepId: currentStepId,
      stage,
      bench: currentBench,
      source: CONTEXT_TOOLS_CONTRACT,
      tool: { id: toolId, label: tool?.label || toolId, module: tool?.module || null },
    };
    if (typeof onAction !== 'function') {
      announce(`${payload.tool.label}: sem ponte de integração nesta sessão.`);
      return null;
    }
    try {
      const result = onAction(toolId, payload);
      announce(`${payload.tool.label} acionada.`);
      return result;
    } catch (err) {
      announce(`${payload.tool.label} não pôde ser aberta.`);
      return null;
    }
  }

  function renderSteps() {
    clear(steps);
    for (const [id, label] of Object.entries(STAGE_LABELS)) {
      const tab = doc.createElement('button');
      tab.type = 'button';
      tab.className = 'ct-step';
      tab.textContent = label;
      tab.dataset.stage = id;
      tab.setAttribute('aria-pressed', String(id === stage));
      tab.onclick = () => api.setStep(id);
      steps.appendChild(tab);
    }
  }

  function renderTools() {
    clear(list);
    const visible = visibleTools();
    for (const id of visible) {
      const tool = TOOLS[id];
      const button = doc.createElement('button');
      button.type = 'button';
      button.className = 'ct-tool';
      button.dataset.ctTool = id;
      button.setAttribute('aria-label', `Abrir ${tool?.label || id} nesta etapa`);
      const label = doc.createElement('span');
      label.className = 'ct-tool__label';
      label.textContent = tool?.label || id;
      button.appendChild(label);
      button.onclick = () => invoke(id);
      list.appendChild(button);
    }
    root.dataset.stage = stage;
    root.dataset.tools = visible.join(',');
    badge.textContent = STAGE_LABELS[stage] || stage;

    const total = (STAGES[stage] || []).length;
    const pages = Math.max(1, Math.ceil(total / MAX_VISIBLE));
    pager.hidden = pages <= 1;
    pager.dataset.ctPager = String(pages > 1 ? (page + 1) % pages + 1 : 1);
    pager.textContent = pages > 1 ? `Mais ferramentas (${total - visible.length})` : '';
    pager.onclick = () => {
      page = (page + 1) % pages;
      renderTools();
    };
  }

  function render() {
    renderSteps();
    renderTools();
  }

  const api = {
    root,
    setStep(nextStepId, nextPhaseId) {
      if (destroyed) return;
      if (nextPhaseId !== undefined) currentPhaseId = nextPhaseId;
      if (nextStepId !== undefined && nextStepId !== null) currentStepId = nextStepId;
      const resolved = resolveStage({ stepId: currentStepId, phaseId: currentPhaseId });
      const changed = resolved && resolved !== stage;
      if (resolved) stage = resolved;
      if (changed) page = 0;
      render();
      persist();
      return stage;
    },
    setBench(nextBench) {
      if (destroyed) return;
      currentBench = nextBench;
    },
    activeTools: () => (destroyed ? [] : visibleTools().slice()),
    destroy() {
      if (destroyed) return;
      destroyed = true;
      const unbind = (node) => {
        if (Array.isArray(node?.children)) node.children.forEach(unbind);
        if (node) node.onclick = null;
      };
      unbind(root);
      if (typeof root.remove === 'function') root.remove();
      else if (root.parentNode && typeof root.parentNode.removeChild === 'function') root.parentNode.removeChild(root);
    },
  };

  render();
  persist();
  return api;
}

export default mountContextTools;
