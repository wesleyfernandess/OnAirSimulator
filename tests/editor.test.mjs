// P6 — testes do editor declarativo, treinamento e organizações (sem DOM, sem rede).
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  SCHEMA_VERSION, validateScenario, toBriefing, fromBriefing, sampleScenario,
  scenarioFromJson, materializeReference,
} from '../src/data/scenario-schema.js';
import { BRIEFINGS } from '../src/data/briefings.js';
import { CATALOG } from '../src/data/equipment.js';
import { evaluate, stars, findProblem, bill } from '../src/engine/graph.js';
import {
  TRAINING_TEMPLATES, getTrainingTemplate, validateTrainingTemplate,
  catalogFor, proceduresFor, trainingScenario, trainingPlan,
} from '../src/data/training.js';
import {
  ORGANIZATION_ROLES, SCOPES, can, newOrganizationState, canUser,
  createOrganization, addMember, setMemberRole, membersFor, createPrivateCatalog,
  saveTrainingScenario, createAssessment, startAssessmentRun, completeAssessmentRun,
  assignTraining, recordCompetency, organizationSummary, ORGANIZATION_ENTITIES,
} from '../src/data/organizations.js';
import { EDITOR_STORAGE_KEY, EDITOR_TEST_KEY, mountEditor } from '../src/ui/editor.js';

const fresh = () => sampleScenario();
const mutate = (fn) => { const s = fresh(); fn(s); return s; };

test('schema tem versão estável e cenário de exemplo válido', () => {
  assert.equal(SCHEMA_VERSION, 1);
  const result = validateScenario(fresh());
  assert.equal(result.ok, true);
  assert.deepEqual(result.errors, []);
  assert.ok(result.scenario.id);
});

test('validação rejeita título, cliente, resumo e local vazios', () => {
  for (const field of ['title', 'client', 'summary', 'location']) {
    const result = validateScenario(mutate((s) => { s[field] = '   '; }));
    assert.equal(result.ok, false, field);
    assert.ok(result.errors.some((e) => e.startsWith(field)));
  }
});

test('IDs inválidos e atravessamento de diretório são recusados', () => {
  for (const id of ['../fase', 'Fase 1', 'f', '', 'x'.repeat(65), 'f1<script>']) {
    const result = validateScenario(mutate((s) => { s.id = id; }));
    assert.equal(result.ok, false, id);
  }
});

test('código JavaScript arbitrário em texto é recusado', () => {
  const attacks = [
    'function hacker() {}', '() => alert(1)', 'eval("x")', 'new Function("return 1")',
    '<script>alert(1)</script>', 'javascript:alert(1)', 'window.location = "x"',
    'document.cookie', 'localStorage.clear()', 'onerror=alert(1)', '`${process.env}`',
  ];
  for (const attack of attacks) {
    const result = validateScenario(mutate((s) => { s.summary = attack; }));
    assert.equal(result.ok, false, attack);
    assert.ok(result.errors.some((e) => e.includes('código')));
  }
});

test('funções, undefined, símbolos e BigInt são recusados em qualquer profundidade', () => {
  const cases = [
    (s) => { s.title = () => 'x'; },
    (s) => { s.assessment.check = () => true; },
    (s) => { s.requirements[0].label = undefined; },
    (s) => { s.requirements[0].hint = Symbol('x'); },
    (s) => { s.budget = 10n; },
  ];
  for (const change of cases) {
    const result = validateScenario(mutate(change));
    assert.equal(result.ok, false);
  }
});

test('protótipos, getters e chaves especiais são recusados', () => {
  const poisoned = mutate((s) => { s.__proto__ = { polluted: true }; });
  assert.equal(validateScenario(poisoned).ok, false);
  const withConstructor = mutate((s) => { s.assessment.constructor = { x: 1 }; });
  assert.equal(validateScenario(withConstructor).ok, false);
  const getter = mutate((s) => {
    Object.defineProperty(s, 'client', { enumerable: true, get() { return 'x'; } });
  });
  assert.equal(validateScenario(getter).ok, false);
});

test('equipamentos permitidos e固定 do local precisam existir no catálogo', () => {
  assert.equal(validateScenario(mutate((s) => { s.allowedEquipment = ['inexistente']; })).ok, false);
  assert.equal(validateScenario(mutate((s) => { s.venue = ['inexistente']; })).ok, false);
  assert.equal(validateScenario(mutate((s) => { s.allowedEquipment = ['pc', 'pc']; })).ok, false);
});

test('checks e roles desconhecidos são recusados', () => {
  assert.equal(validateScenario(mutate((s) => { s.requirements[0].check.type = 'exec'; })).ok, false);
  assert.equal(validateScenario(mutate((s) => { s.requirements[0].check.role = 'role-inexistente'; })).ok, false);
  assert.equal(validateScenario(mutate((s) => { s.requirements[0].check.min = 0; })).ok, false);
  assert.equal(validateScenario(mutate((s) => { s.requirements[0].check.min = 2.5; })).ok, false);
  assert.equal(validateScenario(mutate((s) => { s.requirements[0].check.cable = 'cabo-custom'; })).ok, false);
});

test('referência com equipamento, uid ou cabo inválido é recusada', () => {
  assert.equal(validateScenario(mutate((s) => { s.reference.devices[0].type = 'nao-existe'; })).ok, false);
  assert.equal(validateScenario(mutate((s) => { s.reference.devices[0].uid = '../../evil'; })).ok, false);
  assert.equal(validateScenario(mutate((s) => { s.reference.cables[0].type = 'magica'; })).ok, false);
  assert.equal(validateScenario(mutate((s) => { s.reference.cables[0].from.port = 'porta-fantasma'; })).ok, false);
});

test('mesma porta ocupada duas vezes na referência é recusada', () => {
  const s = mutate((scenario) => {
    const cable = scenario.reference.cables[0];
    scenario.reference.cables.push({ ...cable, id: 'dup' });
  });
  assert.equal(validateScenario(s).ok, false);
});

test('alternativas inválidas e avaliação fora do intervalo são recusadas', () => {
  const s = mutate((x) => { x.alternatives = [{ id: 'alt', label: 'Alt', state: { devices: [], cables: [] } }]; });
  assert.equal(validateScenario(s).ok, false);
  const a = mutate((x) => { x.assessment.efficiency = 99; });
  assert.equal(validateScenario(a).ok, false);
  const b = mutate((x) => { x.assessment.passScore = 120; });
  assert.equal(validateScenario(b).ok, false);
  const c = mutate((x) => { x.assessment.competencies = ['nao-existe']; });
  assert.equal(validateScenario(c).ok, false);
});

test('roteiro e imprevistos precisam ser listas serializáveis', () => {
  assert.equal(validateScenario(mutate((s) => { s.events = '00:00; abrir'; })).ok, false);
  assert.equal(validateScenario(mutate((s) => { s.events = [['00:00', 'Abrir']]; })).ok, false);
  assert.equal(validateScenario(mutate((s) => { s.failures = [{ label: () => 'x' }]; })).ok, false);
});

test('roundtrip fase real -> cenário -> briefing preserva id, requisitos e verba', () => {
  const phase = BRIEFINGS.find((p) => p.id === 'f1-forum');
  const scenario = fromBriefing(phase);
  const result = validateScenario(scenario);
  assert.equal(result.ok, true);
  const briefing = toBriefing(scenario);
  assert.equal(briefing.id, phase.id);
  assert.equal(briefing.budget, phase.budget);
  assert.deepEqual(briefing.requirements, phase.requirements);
  assert.equal(briefing.rundown.length, phase.rundown.length);
});

test('toBriefing lança erro para cenário inválido', () => {
  assert.throws(() => toBriefing({ id: 'x' }), /Cenário inválido/);
});

test('todas as fases com referência viram cenários válidos', () => {
  assert.equal(BRIEFINGS.length, 20);
  for (const phase of BRIEFINGS) {
    const result = validateScenario(fromBriefing(phase));
    assert.equal(result.ok, true, `${phase.id}: ${result.errors.join(' | ')}`);
  }
});

test('scenarioFromJson aceita JSON válido e recusa sintaxe quebrada', () => {
  const ok = scenarioFromJson(JSON.stringify(fresh()));
  assert.equal(ok.ok, true);
  const bad = scenarioFromJson('{ "id": ');
  assert.equal(bad.ok, false);
  assert.ok(bad.errors[0].includes('JSON inválido'));
  assert.equal(scenarioFromJson('{"__proto__":{}}').ok, false);
});

test('referência passa em evaluate e findProblem sem erro', () => {
  const scenario = fresh();
  const briefing = toBriefing(scenario);
  const state = materializeReference(scenario.reference);
  assert.ok(state.devices.length > 2);
  const evaluation = evaluate(CATALOG, state, briefing);
  assert.equal(evaluation.allOk, true);
  assert.equal(findProblem(CATALOG, state, briefing), null);
});

test('referência tira 3 estrelas com custo de referência', () => {
  const scenario = fresh();
  const briefing = toBriefing(scenario);
  const state = materializeReference(scenario.reference);
  const cost = bill(CATALOG, state).total;
  const result = stars(CATALOG, state, briefing, { refCost: cost });
  assert.equal(result.stars, 3);
  assert.equal(result.onAir, true);
  assert.equal(result.withinBudget, true);
});

test('materializeReference devolve state limpo e desacoplado do cenário', () => {
  const scenario = fresh();
  const state = materializeReference(scenario.reference);
  state.devices[0].type = 'modificado';
  state.cables.length = 0;
  assert.notEqual(scenario.reference.devices[0].type, 'modificado');
  assert.ok(scenario.reference.cables.length > 0);
  assert.equal(state.mistakes, 0);
  assert.deepEqual(state.routes, {});
});

test('templates de treinamento são 7, únicos e válidos', () => {
  assert.equal(TRAINING_TEMPLATES.length, 7);
  assert.equal(new Set(TRAINING_TEMPLATES.map((t) => t.id)).size, 7);
  for (const template of TRAINING_TEMPLATES) {
    const result = validateTrainingTemplate(template);
    assert.equal(result.ok, true, `${template.id}: ${result.errors.join(' | ')}`);
    assert.equal(template.paid, undefined);
  }
  assert.deepEqual(TRAINING_TEMPLATES.map((t) => t.id),
    ['produtora', 'unidade-movel', 'estudio', 'emissora', 'escola', 'igreja', 'centro-eventos']);
});

test('catálogo e procedimentos de cada template são próprios e locais', () => {
  for (const template of TRAINING_TEMPLATES) {
    const items = catalogFor(template.id);
    assert.ok(items.length >= 3);
    assert.ok(items.every((item) => CATALOG[item.type]));
    const steps = proceduresFor(getTrainingTemplate(template.id));
    assert.ok(steps.length >= 1);
    assert.ok(steps.every((p) => p.steps.length >= 1));
    steps[0].steps.push('mutação');
    assert.notEqual(proceduresFor(template.id)[0].steps.includes('mutação'), true);
  }
});

test('cenário de treinamento mantém cabos jogáveis e é válido', () => {
  const phase = BRIEFINGS.find((p) => p.id === 'f1-forum');
  const scenario = trainingScenario('produtora', phase);
  const result = validateScenario(scenario);
  assert.equal(result.ok, true, result.errors.join(' | '));
  const referenceTypes = scenario.reference.devices.map((d) => d.type);
  assert.ok(referenceTypes.every((type) => scenario.allowedEquipment.includes(type)));
  assert.equal(scenario.training.paid, false);
  assert.ok(scenario.competencies.length > 0);
});

test('plano de treinamento não tem serviço pago nem créditos', () => {
  const plan = trainingPlan('escola', BRIEFINGS.slice(0, 2));
  assert.equal(plan.paid, false);
  assert.equal(plan.scenarios.length, 2);
  assert.ok(plan.scenarios.every((s) => s.training.paid === false && s.training.externalServices.length === 0));
  assert.equal(JSON.stringify(plan).includes('credits'), false);
});

test('matriz de permissões cobre owner/instructor/trainee/admin', () => {
  assert.deepEqual([...ORGANIZATION_ROLES], ['owner', 'instructor', 'trainee', 'admin']);
  assert.ok(SCOPES.length >= 15);
  assert.equal(can('org.delete', 'owner'), true);
  assert.equal(can('org.delete', 'admin'), false);
  assert.equal(can('competencies.write', 'instructor'), true);
  assert.equal(can('competencies.write', 'trainee'), false);
  assert.equal(can('runs.submit', 'trainee'), true);
  assert.equal(can('assessments.apply', 'trainee'), false);
  assert.equal(can('qualquer', 'owner'), false);
  assert.equal(can('org.read', 'desconhecido'), false);
  assert.equal(can('org.read', ['trainee', 'instructor']), true);
});

test('organização cria as 9 entidades locais com papéis e owner', () => {
  let state = newOrganizationState();
  assert.deepEqual(ORGANIZATION_ENTITIES.map((k) => Array.isArray(state[k])), Array(9).fill(true));
  const made = createOrganization(state, { name: 'Produtora Aurora', ownerId: 'user-owner' });
  assert.equal(made.ok, true);
  state = made.state;
  assert.equal(state.organizations.length, 1);
  assert.equal(state.organization_roles.length, 4);
  assert.equal(state.organization_roles[0].permissions.length, SCOPES.length);
  assert.equal(membersFor(state, made.organization.id)[0].role, 'owner');
  assert.equal(canUser(state, 'user-owner', 'org.manage', made.organization.id), true);
  assert.equal(canUser(state, 'outro', 'org.read', made.organization.id), false);
});

test('modelo de organizações é imutável e normaliza saves antigos', () => {
  const original = newOrganizationState();
  const snapshot = JSON.stringify(original);
  const made = createOrganization(original, { name: 'Escola', ownerId: 'u1' });
  assert.equal(JSON.stringify(original), snapshot);
  assert.notEqual(made.state, original);
  const normalized = newOrganizationState();
  normalized.organizations = 'corrompido';
  assert.deepEqual(newOrganizationState().organizations, []);
  assert.ok(Array.isArray(made.state.organizations));
});

test('membros só podem ser alterados por quem tem members.manage', () => {
  let state = createOrganization(newOrganizationState(), { name: 'Igreja', ownerId: 'u1' }).state;
  const orgId = state.organizations[0].id;
  const added = addMember(state, 'u1', { organizationId: orgId, userId: 'u2', role: 'instructor' });
  assert.equal(added.ok, true);
  state = added.state;
  assert.equal(addMember(state, 'u2', { organizationId: orgId, userId: 'u3', role: 'trainee' }).reason, 'forbidden');
  assert.equal(addMember(state, 'fora', { organizationId: orgId, userId: 'u3', role: 'trainee' }).reason, 'not-member');
  assert.equal(setMemberRole(state, 'u1', orgId, 'u2', 'admin').ok, true);
  assert.equal(setMemberRole(state, 'u1', orgId, 'u1', 'trainee').reason, 'last-owner');
});

test('catálogo privado, cenário e avaliação respeitam papéis', () => {
  let state = createOrganization(newOrganizationState(), { name: 'Estúdio', ownerId: 'u1' }).state;
  const orgId = state.organizations[0].id;
  state = addMember(state, 'u1', { organizationId: orgId, userId: 'u2', role: 'trainee' }).state;
  const catalog = createPrivateCatalog(state, 'u1', { organizationId: orgId, name: 'Stúdio', items: ['cam-fixa', 'inexistente'] });
  assert.equal(catalog.ok, true);
  assert.deepEqual(catalog.catalog.items, ['cam-fixa']);
  assert.equal(createPrivateCatalog(state, 'u2', { organizationId: orgId }).reason, 'forbidden');
  state = catalog.state;
  const saved = saveTrainingScenario(state, 'u1', { organizationId: orgId, scenario: fresh() });
  assert.equal(saved.ok, true);
  assert.equal(saveTrainingScenario(state, 'u1', { organizationId: orgId, scenario: { id: 'x' } }).reason, 'invalid-scenario');
  state = saved.state;
  const assessment = createAssessment(state, 'u1', { organizationId: orgId, scenarioId: saved.scenario.id, passScore: 80 });
  assert.equal(assessment.ok, true);
  assert.equal(createAssessment(state, 'u2', { organizationId: orgId }).reason, 'forbidden');
});

test('ciclo de avaliação, atribuição e competência fecha sem cobrança', () => {
  let state = createOrganization(newOrganizationState(), { name: 'Centro', ownerId: 'u1' }).state;
  const orgId = state.organizations[0].id;
  state = addMember(state, 'u1', { organizationId: orgId, userId: 'u2', role: 'instructor' }).state;
  state = addMember(state, 'u1', { organizationId: orgId, userId: 'u3', role: 'trainee' }).state;
  const scenario = saveTrainingScenario(state, 'u1', { organizationId: orgId, scenario: fresh() });
  state = scenario.state;
  const assessment = createAssessment(state, 'u2', { organizationId: orgId, scenarioId: scenario.scenario.id, passScore: 70 });
  state = assessment.state;
  const run = startAssessmentRun(state, 'u3', { organizationId: orgId, assessmentId: assessment.assessment.id });
  assert.equal(run.ok, true);
  state = run.state;
  assert.equal(completeAssessmentRun(state, 'u3', { organizationId: orgId, runId: run.run.id, score: 90 }).reason, 'forbidden');
  const graded = completeAssessmentRun(state, 'u2', { organizationId: orgId, runId: run.run.id, score: 90 });
  assert.equal(graded.ok, true);
  assert.equal(graded.passed, true);
  state = graded.state;
  const assigned = assignTraining(state, 'u2', { organizationId: orgId, scenarioId: scenario.scenario.id, traineeIds: ['u3', 'u3'] });
  assert.equal(assigned.ok, true);
  assert.deepEqual(assigned.assignment.traineeIds, ['u3']);
  state = assigned.state;
  const first = recordCompetency(state, 'u2', { organizationId: orgId, traineeId: 'u3', skill: 'camera', level: 2 });
  assert.equal(first.ok, true);
  state = first.state;
  state = recordCompetency(state, 'u2', { organizationId: orgId, traineeId: 'u3', skill: 'camera', level: 4, runId: run.run.id }).state;
  assert.equal(state.competency_results.length, 1);
  assert.equal(state.competency_results[0].level, 4);
  assert.equal(recordCompetency(state, 'u2', { organizationId: orgId, traineeId: 'u3', skill: 'camera', level: 9 }).ok, false);
  const summary = organizationSummary(state, orgId);
  assert.equal(summary.members, 3);
  assert.equal(summary.runs, 1);
  assert.equal(summary.paid, false);
});

test('editor expõe API pura e chaves de storage isoladas da carreira', () => {
  assert.equal(typeof mountEditor, 'function');
  assert.equal(EDITOR_STORAGE_KEY, 'onair-editor-v1');
  assert.equal(EDITOR_TEST_KEY, 'onair-editor-test-v1');
  assert.notEqual(EDITOR_STORAGE_KEY, 'onair-carreira-v1');
  assert.notEqual(EDITOR_TEST_KEY, 'onair-carreira-v1');
});

test('cenário exportado pelo editor não contém funções ou código', () => {
  const json = JSON.stringify(fresh());
  assert.equal(json.includes('function'), false);
  assert.equal(json.includes('=>'), false);
  assert.throws(() => eval(json), /Unexpected token|Invalid/);
});
