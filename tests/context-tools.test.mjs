// Ferramentas contextuais: mapa, limite de 3, delegação e DOM fictício.
// Executar: node --test tests/context-tools.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  CONTEXT_TOOLS_CONTRACT, STORAGE_KEY, STAGES, STAGE_LABELS, TOOLS,
  STEP_TO_STAGE, resolveStage, mountContextTools,
} from '../src/ui/context-tools.js';

const ROOT = new URL('..', import.meta.url);
const JS = readFileSync(new URL('src/ui/context-tools.js', ROOT), 'utf8');
const CSS = readFileSync(new URL('src/ui/context-tools.css', ROOT), 'utf8');

function makeNode(tag) {
  const node = {
    tag, className: '', textContent: '', id: '', type: '', rel: '', href: '',
    attrs: {}, dataset: {}, children: [], parentNode: null, hidden: false,
    style: {}, onclick: null,
    setAttribute(key, value) { this.attrs[key] = String(value); },
    getAttribute(key) { return this.attrs[key] ?? null; },
    appendChild(child) { child.parentNode = this; this.children.push(child); return child; },
    replaceChildren(...children) {
      this.children = [];
      for (const child of children) this.appendChild(child);
    },
    remove() {
      if (!this.parentNode) return;
      this.parentNode.children = this.parentNode.children.filter((c) => c !== this);
      this.parentNode = null;
    },
    get firstElementChild() { return this.children[0] || null; },
  };
  return node;
}

function fakeDocument() {
  const doc = {
    head: makeNode('head'),
    nodes: [],
    createElement(tag) { const n = makeNode(tag); this.nodes.push(n); return n; },
    getElementById(id) { return this.nodes.find((n) => n.id === id) || null; },
    querySelector() { return null; },
  };
  return doc;
}

function fakeStorage(seed = {}) {
  const data = new Map(Object.entries(seed));
  return {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => data.set(k, String(v)),
    _data: data,
  };
}

function fakeWin(storage = fakeStorage()) {
  return { localStorage: storage };
}

function mount(options = {}) {
  const doc = fakeDocument();
  const host = makeNode('div');
  const actions = [];
  const api = mountContextTools({
    doc, win: fakeWin(), host, phaseId: 'f1-forum', stepId: 'briefing',
    bench: { devices: [], cables: [] },
    onAction: (id, payload) => { actions.push({ id, payload }); return `ok:${id}`; },
    ...options,
  });
  return { doc, host, actions, api, root: api.root };
}

const all = (node) => [node, ...(node.children || []).flatMap(all)];
const byClass = (node, cls) => all(node).filter((n) => n.className?.split(' ').includes(cls));
const toolButtons = (root) => byClass(root, 'ct-tool');
const stepButtons = (root) => byClass(root, 'ct-step');

test('01 · contrato público e sem acoplamento ao menu ou a outros módulos', () => {
  assert.equal(CONTEXT_TOOLS_CONTRACT, 'onair.context.tools/1');
  assert.equal(STORAGE_KEY, 'onair-ferramentas-contexto-v1');
  assert.equal(typeof mountContextTools, 'function');
  const code = JS.replace(/\/\/.*$/gm, '');
  assert.doesNotMatch(code, /\.catlinks|bPlanta|bComparador|addButton\(/);
  assert.doesNotMatch(code, /from ['"]\.\/(plan|comparator|signal-monitor|inspector|app|extras)\.js['"]/);
  assert.doesNotMatch(code, /index\.html/);
});

test('02 · mapa explícito das sete etapas', () => {
  assert.deepEqual(STAGES, {
    briefing: ['briefing', 'cronometro'],
    planejamento: ['planta', 'comparador', 'presets'],
    montagem: ['inspector', 'monitor', 'checklist', 'ambiente3d', 'estudio3d'],
    ensaio: ['ensaio', 'monitor', 'diagnostico'],
    operacao: ['estacoes', 'replay', 'gc', 'direcao'],
    falhas: ['monitor', 'diagnostico'],
    encerramento: ['relatorio', 'avaliacao'],
  });
  assert.equal(Object.keys(STAGE_LABELS).length, 7);
  for (const ids of Object.values(STAGES)) {
    assert.ok(ids.every((id) => TOOLS[id]?.label && TOOLS[id]?.module));
  }
});

test('03 · mapeamento de passos do ciclo para etapas', () => {
  assert.equal(STEP_TO_STAGE.briefing, 'briefing');
  assert.equal(STEP_TO_STAGE.visita, 'planejamento');
  assert.equal(STEP_TO_STAGE.selecao, 'planejamento');
  assert.equal(STEP_TO_STAGE.configuracao, 'montagem');
  assert.equal(STEP_TO_STAGE.ensaio, 'ensaio');
  assert.equal(STEP_TO_STAGE.operacao, 'operacao');
  assert.equal(STEP_TO_STAGE.falhas, 'falhas');
  assert.equal(STEP_TO_STAGE.fechamentofinanceiro, 'encerramento');
  assert.equal(STEP_TO_STAGE.avaliacao, 'encerramento');
  assert.equal(resolveStage({ phaseId: 'f1-forum' }), null);
  assert.equal(resolveStage({ stepId: 'Operação' }), 'operacao');
});

test('04 · montagem DevTools: API, região acessível e rótulo', () => {
  const { api, root, host } = mount();
  assert.deepEqual(Object.keys(api).sort(), ['activeTools', 'destroy', 'root', 'setBench', 'setStep']);
  assert.equal(api.root, root);
  assert.equal(root.id, 'onair-context-tools');
  assert.equal(root.getAttribute('role'), 'region');
  assert.equal(root.getAttribute('aria-label'), 'Ferramentas desta etapa');
  assert.equal(host.children[0], root);
  assert.equal(all(root).find((n) => n.className === 'ct-title').textContent, 'Ferramentas desta etapa');
  api.destroy();
});

test('05 · cada etapa mostra exatamente as ferramentas do mapa', () => {
  const { api, root } = mount();
  for (const [stage, expected] of Object.entries(STAGES)) {
    assert.equal(api.setStep(stage), stage);
    assert.deepEqual(api.activeTools(), expected.slice(0, 3), stage);
    assert.deepEqual(toolButtons(root).map((b) => b.dataset.ctTool), expected.slice(0, 3), stage);
    assert.equal(root.dataset.stage, stage);
    assert.equal(byClass(root, 'ct-stage')[0].textContent, STAGE_LABELS[stage]);
  }
  api.destroy();
});

test('06 · limite de três ferramentas visíveis e paginação em operação', () => {
  const { api, root } = mount();
  api.setStep('operacao');
  assert.equal(STAGES.operacao.length, 4);
  assert.equal(toolButtons(root).length, 3);
  assert.deepEqual(api.activeTools(), ['estacoes', 'replay', 'gc']);
  const pager = byClass(root, 'ct-pager')[0];
  assert.equal(pager.hidden, false);
  pager.onclick();
  assert.equal(toolButtons(root).length, 1);
  assert.deepEqual(api.activeTools(), ['direcao']);
  pager.onclick();
  assert.deepEqual(api.activeTools(), ['estacoes', 'replay', 'gc']);
  api.setStep('briefing');
  assert.equal(byClass(root, 'ct-pager')[0].hidden, true);
  assert.ok(toolButtons(root).length <= 3);
  api.destroy();
});

test('07 · delegação: onAction recebe id e payload sem reimplementar módulo', () => {
  const bench = { devices: [{ uid: 'cam#1' }], cables: [] };
  const { api, root, actions } = mount({
    phaseId: 'f6-futsal', stepId: 'montagem', bench,
    onAction: (id, payload) => { actions.push({ id, payload }); return 'delegado'; },
  });
  assert.deepEqual(api.activeTools(), ['inspector', 'monitor', 'checklist']);
  const inspector = toolButtons(root).find((b) => b.dataset.ctTool === 'inspector');
  assert.equal(inspector.type, 'button');
  assert.match(inspector.getAttribute('aria-label'), /Inspector/);
  const result = inspector.onclick();
  assert.equal(result, 'delegado'); // o retorno de onAction chega ao clique
  assert.equal(actions.length, 1);
  assert.equal(actions[0].id, 'inspector');
  assert.equal(actions[0].payload.phaseId, 'f6-futsal');
  assert.equal(actions[0].payload.stepId, 'montagem');
  assert.equal(actions[0].payload.stage, 'montagem');
  assert.equal(actions[0].payload.bench, bench);
  assert.equal(actions[0].payload.source, CONTEXT_TOOLS_CONTRACT);
  assert.equal(actions[0].payload.tool.module, 'src/ui/inspector.js');
  assert.match(byClass(root, 'ct-status')[0].textContent, /Inspector acionada/);
  api.destroy();
});

test('08 · setBench troca a referência usada no payload, sem copiar estado pesado', () => {
  const first = { devices: [], cables: [] };
  const next = { devices: [{ uid: 'x' }], cables: [] };
  const { api, root, actions } = mount({ bench: first });
  api.setBench(next);
  toolButtons(root).find((b) => b.dataset.ctTool === 'briefing').onclick();
  assert.equal(actions[0].payload.bench, next);
  assert.notEqual(actions[0].payload.bench, first);
  api.destroy();
});

test('09 · troca de etapa por clique no seletor interno, sem tocar no menu', () => {
  const { api, root, host, actions } = mount();
  const tabs = stepButtons(root);
  assert.equal(tabs.length, 7);
  assert.equal(tabs.find((b) => b.dataset.stage === 'briefing').getAttribute('aria-pressed'), 'true');
  tabs.find((b) => b.dataset.stage === 'planejamento').onclick();
  assert.equal(root.dataset.stage, 'planejamento');
  assert.deepEqual(api.activeTools(), ['planta', 'comparador', 'presets']);
  assert.equal(stepButtons(root).find((b) => b.dataset.stage === 'planejamento').getAttribute('aria-pressed'), 'true');
  assert.equal(host.children.length, 1);
  toolButtons(root).find((b) => b.dataset.ctTool === 'comparador').onclick();
  assert.equal(actions[0].payload.stage, 'planejamento');
  api.destroy();
});

test('10 · persistência opcional guarda só a etapa atual', () => {
  const storage = fakeStorage();
  const bench = { devices: [{ uid: 'cam#1' }], cables: [{ id: 'c1' }] };
  const { api } = mount({ win: fakeWin(storage), bench, stepId: 'ensaio' });
  const saved = JSON.parse(storage.getItem(STORAGE_KEY));
  assert.deepEqual(saved, { phaseId: 'f1-forum', stepId: 'ensaio', stage: 'ensaio' });
  assert.equal(JSON.stringify(saved).includes('cam#1'), false);
  assert.equal(JSON.stringify(saved).includes('devices'), false);
  api.setStep('falhas');
  assert.equal(JSON.parse(storage.getItem(STORAGE_KEY)).stage, 'falhas');
  assert.deepEqual(Object.keys(JSON.parse(storage.getItem(STORAGE_KEY))).sort(), ['phaseId', 'stage', 'stepId']);
  api.destroy();
});

test('11 · etapa desconhecida não apaga a etapa atual; storage inválido é ignorado', () => {
  const storage = fakeStorage({ [STORAGE_KEY]: '{"stage":"inexistente"}' });
  const { api, root } = mount({ win: fakeWin(storage), stepId: 'fase-sem-mapa' });
  assert.equal(root.dataset.stage, 'briefing');
  assert.deepEqual(api.activeTools(), ['briefing', 'cronometro']);
  api.setStep('montagem');
  api.setStep('step-inexistente');
  assert.equal(root.dataset.stage, 'montagem');
  api.destroy();
});

test('12 · destroy remove o painel e desativa a delegação', () => {
  const { api, root, host, actions } = mount();
  const button = toolButtons(root)[0];
  api.destroy();
  assert.equal(host.children.length, 0);
  assert.deepEqual(api.activeTools(), []);
  button.onclick?.();
  assert.equal(actions.length, 0);
  assert.equal(api.setStep('operacao'), undefined);
  api.setBench({});
});

test('13 · CSS flat, compacto, acessível e responsivo em 390px', () => {
  assert.match(CSS, /var\(--control-h/);
  assert.match(CSS, /min-height:\s*var\(--ct-control-h\)/);
  assert.match(CSS, /:focus-visible/);
  assert.match(CSS, /outline:\s*3px solid var\(--ct-focus\)/);
  assert.match(CSS, /@media\s*\(max-width:\s*520px\)/);
  assert.match(CSS, /var\(--font-ui/);
  assert.doesNotMatch(CSS.replace(/\/\*[\s\S]*?\*\//g, ''), /gradient|box-shadow|\.catlinks|::before|::after/);
});

test('14 · sem doc utilizável a API permanece inerte', () => {
  const api = mountContextTools({ doc: null, win: null });
  assert.equal(api.root, null);
  assert.deepEqual(api.activeTools(), []);
  assert.doesNotThrow(() => { api.setStep('montagem'); api.setBench({}); api.destroy(); });
});
