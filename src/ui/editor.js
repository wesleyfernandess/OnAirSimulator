// P6 — editor declarativo de fases (UI isolada). Não mexe em app.js, index.html,
// carreira, fases do jogo, i18n, motor ou Supabase. O host decide onde montar e
// passa doc/win/storage; o botão "testar cenário" avisa por `onTest` e nunca
// grava em onair-carreira-v1. Toda validação vem de src/data/scenario-schema.js.

import { CATALOG } from '../data/equipment.js';
import { DIFFICULTIES } from '../data/briefings.js';
import {
  SCHEMA_VERSION, validateScenario, scenarioFromJson, toBriefing,
  materializeReference, sampleScenario,
} from '../data/scenario-schema.js';
import { evaluate, stars, findProblem, bill } from '../engine/graph.js';

export const EDITOR_STORAGE_KEY = 'onair-editor-v1';
export const EDITOR_TEST_KEY = 'onair-editor-test-v1';

const TABS = [
  { id: 'geral', label: 'Cenário' },
  { id: 'requisitos', label: 'Requisitos' },
  { id: 'referencia', label: 'Referência' },
  { id: 'avaliacao', label: 'Avaliação' },
];

function el(doc, tag, options = {}, children = []) {
  const node = doc.createElement(tag);
  if (options.id) node.id = options.id;
  if (options.cls) node.className = options.cls;
  if (options.text != null) node.textContent = String(options.text);
  if (options.type) node.type = options.type;
  if (options.value != null) node.value = String(options.value);
  if (options.title) node.title = options.title;
  if (options.attrs) for (const [key, value] of Object.entries(options.attrs)) node.setAttribute(key, String(value));
  for (const child of children) if (child) node.appendChild(child);
  return node;
}

function field(doc, label, control, cls = '') {
  const wrap = el(doc, 'label', { cls: `ed-field ${cls}` }, [el(doc, 'span', { text: label }), control]);
  return wrap;
}

function textarea(doc, id, rows = 6) {
  return el(doc, 'textarea', { id, cls: 'ed-json', attrs: { rows, spellcheck: 'false' } });
}

function installStyle(doc) {
  if (doc.getElementById?.('onair-editor-style')) return;
  const style = doc.createElement('style');
  style.id = 'onair-editor-style';
  style.textContent = `
.onair-editor{display:flex;flex-direction:column;gap:10px;padding:14px;border:1px solid #2f3b4a;border-radius:12px;background:#111820;color:#e6edf3;font:14px/1.4 system-ui,sans-serif;max-width:1100px;margin:12px auto}
.onair-editor h2{margin:0;font-size:19px}
.onair-editor .ed-tabs{display:flex;flex-wrap:wrap;gap:6px}
.onair-editor .ed-tabs button,.onair-editor .ed-actions button{padding:7px 12px;border:1px solid #3a4756;border-radius:8px;background:#1c2632;color:#e6edf3;cursor:pointer}
.onair-editor .ed-tabs button[aria-selected="true"]{background:#2f6fd0;border-color:#2f6fd0}
.onair-editor .ed-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.onair-editor .ed-field{display:flex;flex-direction:column;gap:4px;min-width:0}
.onair-editor .ed-field.wide{grid-column:1/-1}
.onair-editor input,.onair-editor select,.onair-editor textarea{width:100%;box-sizing:border-box;padding:7px 9px;border:1px solid #3a4756;border-radius:7px;background:#0c1218;color:#e6edf3;font:inherit}
.onair-editor textarea{resize:vertical}
.onair-editor [data-ed-panel][hidden]{display:none}
.onair-editor .ed-status{font-weight:600}
.onair-editor .ed-ok{color:#5ddb8a}
.onair-editor .ed-bad{color:#ff8f8f}
.onair-editor .ed-errors{margin:0;padding-left:20px;color:#ffb4b4;max-height:160px;overflow:auto}
.onair-editor .ed-preview{padding:10px;border-radius:8px;background:#0c1218;border:1px solid #2f3b4a}
.onair-editor .ed-io{min-height:70px}
.onair-editor .ed-actions{display:flex;flex-wrap:wrap;gap:6px}
@media(max-width:640px){.onair-editor{margin:8px;padding:10px}.onair-editor .ed-grid{grid-template-columns:1fr}.onair-editor .ed-field.wide{grid-column:auto}.onair-editor .ed-tabs button{flex:1 1 42%}}
`;
  doc.head?.appendChild(style);
}

const readJson = (raw) => {
  try { return { ok: true, value: JSON.parse(raw) }; }
  catch (err) { return { ok: false, error: err.message }; }
};

// Monta a UI. `host` (opcional) recebe a raiz; sem host, usa document.body.
export function mountEditor({
  doc = globalThis.document,
  win = globalThis.window,
  storage = null,
  host = null,
  onTest = null,
  initial = null,
} = {}) {
  if (!doc?.createElement) throw new Error('mountEditor: doc inválido.');
  installStyle(doc);
  doc.getElementById?.('onair-editor')?.remove?.();

  const store = storage || win?.localStorage || globalThis.localStorage || null;
  const root = el(doc, 'section', { id: 'onair-editor', cls: 'onair-editor', attrs: { 'data-schema': SCHEMA_VERSION } });
  const status = el(doc, 'span', { id: 'ed-status', cls: 'ed-status', text: 'Aguardando validação' });
  const header = el(doc, 'div', {}, [
    el(doc, 'h2', { text: 'Editor de cenários' }),
    el(doc, 'span', { cls: 'small', text: `Schema v${SCHEMA_VERSION} · dados locais` }),
    status,
  ]);

  const nav = el(doc, 'nav', { cls: 'ed-tabs', attrs: { role: 'tablist' } });
  const buttons = TABS.map((tab) => el(doc, 'button', {
    cls: 'ed-tab', text: tab.label, type: 'button', attrs: { 'data-ed-tab': tab.id, role: 'tab', 'aria-selected': tab.id === 'geral' ? 'true' : 'false' },
  }));
  buttons.forEach((b) => nav.appendChild(b));

  const input = (id, label, cls = '') => field(doc, label, el(doc, 'input', { id, type: 'text' }), cls);
  const idField = input('ed-id', 'ID (minúsculas, números, hífen)');
  const titleField = input('ed-title', 'Título');
  const clientField = input('ed-client', 'Cliente');
  const locationField = input('ed-location', 'Local');
  const budgetField = el(doc, 'input', { id: 'ed-budget', type: 'number', attrs: { min: '1', step: '1' } });
  const difficulty = el(doc, 'select', { id: 'ed-difficulty' });
  DIFFICULTIES.forEach((d) => difficulty.appendChild(el(doc, 'option', { value: d.id, text: d.name })));
  const chapterField = input('ed-chapter', 'Capítulo');
  const minLevelField = el(doc, 'input', { id: 'ed-minlevel', type: 'number', attrs: { min: '1', step: '1' } });
  const allowed = textarea(doc, 'ed-allowed', 4);
  const venue = input('ed-venue', 'Equipamentos fixos do local (separados por vírgula)', 'wide');

  const general = el(doc, 'div', { cls: 'ed-grid', attrs: { 'data-ed-panel': 'geral', role: 'tabpanel' } }, [
    idField, titleField, clientField, locationField,
    field(doc, 'Verba ($)', budgetField), field(doc, 'Dificuldade', difficulty),
    chapterField, minLevelField,
    field(doc, 'Equipamentos permitidos (ids separados por vírgula)', allowed, 'wide'),
    venue,
  ]);

  const requirements = textarea(doc, 'ed-requirements', 14);
  const reqPanel = el(doc, 'div', { attrs: { 'data-ed-panel': 'requisitos', role: 'tabpanel' } }, [
    field(doc, 'Requisitos (JSON: [{ id, label, check, hint }])', requirements, 'wide'),
  ]);

  const reference = textarea(doc, 'ed-reference', 14);
  const alternatives = textarea(doc, 'ed-alternatives', 5);
  const refPanel = el(doc, 'div', { attrs: { 'data-ed-panel': 'referencia', role: 'tabpanel' } }, [
    field(doc, 'Montagem de referência (state serializável: devices/cables)', reference, 'wide'),
    field(doc, 'Alternativas (JSON: [{ id, label, state }])', alternatives, 'wide'),
  ]);

  const events = textarea(doc, 'ed-events', 8);
  const failures = textarea(doc, 'ed-failures', 5);
  const efficiency = el(doc, 'input', { id: 'ed-efficiency', type: 'number', attrs: { min: '0.5', max: '3', step: '0.01' } });
  const mistakes = el(doc, 'input', { id: 'ed-mistakes', type: 'number', attrs: { min: '0', max: '20', step: '1' } });
  const passScore = el(doc, 'input', { id: 'ed-passscore', type: 'number', attrs: { min: '0', max: '100', step: '1' } });
  const competencies = input('ed-competencies', 'Competências (roles separadas por vírgula)', 'wide');
  const assessmentPanel = el(doc, 'div', { cls: 'ed-grid', attrs: { 'data-ed-panel': 'avaliacao', role: 'tabpanel' } }, [
    field(doc, 'Roteiro (JSON: [[horário, título, descrição]])', events, 'wide'),
    field(doc, 'Imprevistos (JSON: [{ id, label, detail }])', failures, 'wide'),
    field(doc, 'Eficiência da 3ª estrela', efficiency),
    field(doc, 'Erros tolerados', mistakes),
    field(doc, 'Nota de corte', passScore),
    competencies,
  ]);

  const panels = el(doc, 'div', {}, [general, reqPanel, refPanel, assessmentPanel]);
  const errors = el(doc, 'ul', { id: 'ed-errors', cls: 'ed-errors' });
  const previewBox = el(doc, 'div', { id: 'ed-preview', cls: 'ed-preview', text: 'Prévia da referência ainda não calculada.' });
  const io = textarea(doc, 'ed-io', 5);
  io.classList.add('ed-io');
  const actions = el(doc, 'div', { cls: 'ed-actions' }, [
    el(doc, 'button', { id: 'ed-save', type: 'button', text: 'Salvar local' }),
    el(doc, 'button', { id: 'ed-load', type: 'button', text: 'Carregar salvo' }),
    el(doc, 'button', { id: 'ed-export', type: 'button', text: 'Exportar JSON' }),
    el(doc, 'button', { id: 'ed-import', type: 'button', text: 'Importar JSON' }),
    el(doc, 'button', { id: 'ed-test', type: 'button', text: 'Testar cenário' }),
  ]);
  root.append(header, nav, panels, previewBox, errors, actions,
    el(doc, 'label', { cls: 'ed-field' }, [el(doc, 'span', { text: 'Área de importação/exportação JSON' }), io]));
  (host || doc.body || doc.documentElement).appendChild(root);

  let currentTab = 'geral';
  let lastPreview = null;
  const setTab = (tab) => {
    if (!TABS.some((t) => t.id === tab)) return;
    currentTab = tab;
    buttons.forEach((b) => b.setAttribute('aria-selected', String(b.getAttribute('data-ed-tab') === tab)));
    root.querySelectorAll?.('[data-ed-panel]').forEach((panel) => { panel.hidden = panel.getAttribute('data-ed-panel') !== tab; });
  };
  setTab('geral');

  const listOf = (raw) => String(raw || '').split(',').map((s) => s.trim()).filter(Boolean);
  const getValue = () => ({
    schemaVersion: SCHEMA_VERSION,
    id: doc.getElementById('ed-id').value.trim(),
    title: doc.getElementById('ed-title').value.trim(),
    client: doc.getElementById('ed-client').value.trim(),
    summary: doc.getElementById('ed-summary')?.value?.trim() || '',
    location: doc.getElementById('ed-location').value.trim(),
    chapter: doc.getElementById('ed-chapter').value.trim(),
    minLevel: Number(doc.getElementById('ed-minlevel').value),
    budget: Number(doc.getElementById('ed-budget').value),
    difficulty: doc.getElementById('ed-difficulty').value,
    venue: listOf(doc.getElementById('ed-venue').value),
    allowedEquipment: listOf(doc.getElementById('ed-allowed').value),
    requirements: readJson(doc.getElementById('ed-requirements').value).value,
    events: readJson(doc.getElementById('ed-events').value).value,
    failures: readJson(doc.getElementById('ed-failures').value).value,
    reference: readJson(doc.getElementById('ed-reference').value).value,
    alternatives: readJson(doc.getElementById('ed-alternatives').value).value,
    assessment: {
      efficiency: Number(doc.getElementById('ed-efficiency').value),
      mistakes: Number(doc.getElementById('ed-mistakes').value),
      passScore: Number(doc.getElementById('ed-passscore').value),
      competencies: listOf(doc.getElementById('ed-competencies').value),
    },
  });

  // Campo de resumo fica no painel "Cenário" (inserido depois, sem quebrar a grade).
  const summaryField = field(doc, 'Resumo', textarea(doc, 'ed-summary', 3), 'wide');
  general.insertBefore(summaryField, allowed.parentNode);

  const setValue = (scenario) => {
    const s = typeof scenario === 'string' ? readJson(scenario).value : scenario;
    if (!s || typeof s !== 'object') return { ok: false, error: 'Cenário inválido.' };
    const put = (id, value) => { const node = doc.getElementById(id); if (node) node.value = value == null ? '' : String(value); };
    const json = (value) => JSON.stringify(value ?? [], null, 2);
    put('ed-id', s.id); put('ed-title', s.title); put('ed-client', s.client);
    put('ed-summary', s.summary); put('ed-location', s.location); put('ed-chapter', s.chapter);
    put('ed-minlevel', s.minLevel); put('ed-budget', s.budget); put('ed-difficulty', s.difficulty);
    put('ed-venue', (s.venue || []).join(', ')); put('ed-allowed', (s.allowedEquipment || []).join(', '));
    put('ed-requirements', json(s.requirements)); put('ed-events', json(s.events)); put('ed-failures', json(s.failures));
    put('ed-reference', json(s.reference)); put('ed-alternatives', json(s.alternatives));
    put('ed-efficiency', s.assessment?.efficiency); put('ed-mistakes', s.assessment?.mistakes);
    put('ed-passscore', s.assessment?.passScore);
    put('ed-competencies', (s.assessment?.competencies || []).join(', '));
    return validate();
  };

  const showErrors = (items) => {
    errors.textContent = '';
    (items || []).forEach((message) => errors.appendChild(el(doc, 'li', { text: String(message) })));
  };

  const validate = () => {
    const result = validateScenario(getValue());
    status.textContent = result.ok ? 'Cenário válido' : `${result.errors.length} problema(s) encontrado(s)`;
    status.className = `ed-status ${result.ok ? 'ed-ok' : 'ed-bad'}`;
    showErrors(result.ok ? [] : result.errors);
    return result;
  };

  const preview = () => {
    const result = validate();
    if (!result.ok) {
      lastPreview = { ok: false, errors: result.errors };
      previewBox.textContent = `Prévia indisponível: ${result.errors[0]}`;
      return lastPreview;
    }
    try {
      const briefing = toBriefing(result.scenario);
      const state = materializeReference(result.scenario.reference);
      const evaluation = evaluate(CATALOG, state, briefing);
      const cost = bill(CATALOG, state).total;
      const grade = stars(CATALOG, state, briefing, { refCost: cost });
      const problem = findProblem(CATALOG, state, briefing);
      const passed = evaluation.reqs.filter((r) => r.ok).length;
      lastPreview = {
        ok: true, allOk: evaluation.allOk, stars: grade.stars, cost, budget: briefing.budget,
        reqs: evaluation.reqs.map((r) => ({ id: r.id, ok: r.ok, detail: r.detail })), problem,
        briefing, state, scenario: result.scenario,
      };
      previewBox.textContent = `Referência: ${passed}/${evaluation.reqs.length} requisitos · ${grade.stars} estrelas · custo $${cost}/$${briefing.budget} · `
        + (problem ? `problema: ${problem.msg}` : 'sem problemas');
    } catch (err) {
      lastPreview = { ok: false, error: String(err?.message || err) };
      previewBox.textContent = `Falha ao avaliar a referência: ${err.message}`;
    }
    return lastPreview;
  };

  const exportJson = () => {
    const value = getValue();
    io.value = JSON.stringify(value, null, 2);
    return io.value;
  };

  const importJson = (raw = io.value) => {
    const result = scenarioFromJson(raw);
    if (!result.ok) { showErrors(result.errors); status.textContent = 'Importação recusada'; status.className = 'ed-status ed-bad'; return result; }
    return setValue(result.scenario);
  };

  const save = () => {
    if (!store) return { ok: false, reason: 'sem storage' };
    try { store.setItem(EDITOR_STORAGE_KEY, JSON.stringify(getValue())); return { ok: true }; }
    catch (err) { return { ok: false, reason: String(err?.message || err) }; }
  };

  const load = () => {
    if (!store) return { ok: false, reason: 'sem storage' };
    const raw = store.getItem(EDITOR_STORAGE_KEY);
    if (!raw) return { ok: false, reason: 'nada salvo' };
    return importJson(raw);
  };

  const testScenario = () => {
    const result = preview();
    if (!result.ok) return result;
    const payload = {
      scenario: result.scenario, briefing: result.briefing, reference: result.state,
      preview: { ok: result.ok, allOk: result.allOk, stars: result.stars, cost: result.cost, problem: result.problem },
      noCareer: true, at: new Date().toISOString(),
    };
    // Bancada de teste isolada: nunca onair-carreira-v1, nunca XP/dinheiro/estrelas.
    try {
      store?.setItem(EDITOR_TEST_KEY, JSON.stringify({ scenarioId: payload.scenario.id, reference: payload.reference, at: payload.at }));
    } catch {}
    if (typeof onTest === 'function') {
      try { payload.onTestResult = onTest(payload); }
      catch (err) { payload.onTestError = String(err?.message || err); }
    }
    return payload;
  };

  root.addEventListener('click', (event) => {
    const tab = event.target?.closest?.('[data-ed-tab]');
    if (tab) { setTab(tab.getAttribute('data-ed-tab')); return; }
    const id = event.target?.id;
    if (id === 'ed-save') { const r = save(); status.textContent = r.ok ? 'Salvo localmente' : `Falha ao salvar: ${r.reason}`; }
    else if (id === 'ed-load') { const r = load(); if (!r.ok) { status.textContent = `Falha ao carregar: ${r.reason}`; status.className = 'ed-status ed-bad'; } }
    else if (id === 'ed-export') exportJson();
    else if (id === 'ed-import') importJson();
    else if (id === 'ed-test') testScenario();
  });
  const onChange = (event) => { if (event.target?.id !== 'ed-io') validate(); };
  root.addEventListener('input', onChange);
  root.addEventListener('change', onChange);

  if (initial != null) setValue(initial);
  else validate();

  return {
    root, getValue, setValue, validate, preview, exportJson, importJson,
    save, load, testScenario, setTab,
    get tab() { return currentTab; },
    get lastPreview() { return lastPreview; },
    unmount() { root.remove?.(); },
  };
}

// Cria um cenário de exemplo já carregado, sem depender de index.html.
export function mountSampleEditor(options = {}) {
  return mountEditor({ ...options, initial: options.initial ?? sampleScenario() });
}
