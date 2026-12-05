// P6 — modelo local de organizações para treinamento. Modelos PUROS em memória:
// sem SQL, sem Supabase, sem rede, sem cobrança, sem créditos e sem carreira.
// Mesmo padrão de imutabilidade de contracts.js/crew.js: cada função devolve um
// NOVO estado; as entradas nunca são mutadas. A persistência é responsabilidade
// da camada superior (a UI do editor usa `storage` injetado).

import { CATALOG } from './equipment.js';
import { validateScenario } from './scenario-schema.js';

export const ORGANIZATIONS_VERSION = 1;
export const ORGANIZATION_ROLES = Object.freeze(['owner', 'instructor', 'trainee', 'admin']);

// Escopos são ações, não telas: a checagem acontece no modelo, não no DOM.
export const SCOPES = Object.freeze([
  'org.read', 'org.manage', 'org.delete',
  'members.read', 'members.manage',
  'catalog.read', 'catalog.manage',
  'scenarios.read', 'scenarios.write',
  'assessments.read', 'assessments.create', 'assessments.apply',
  'runs.read', 'runs.submit',
  'assignments.read', 'assignments.manage',
  'competencies.read', 'competencies.write',
]);

const ALL = [...SCOPES];
const ADMIN = ALL.filter((s) => s !== 'org.delete');
const INSTRUCTOR = [
  'org.read', 'members.read', 'catalog.read', 'scenarios.read', 'scenarios.write',
  'assessments.read', 'assessments.create', 'assessments.apply', 'runs.read',
  'assignments.read', 'assignments.manage', 'competencies.read', 'competencies.write',
];
const TRAINEE = [
  'org.read', 'members.read', 'catalog.read', 'scenarios.read',
  'assessments.read', 'runs.read', 'runs.submit', 'assignments.read', 'competencies.read',
];

export const PERMISSIONS = Object.freeze({
  owner: ALL,
  admin: ADMIN,
  instructor: INSTRUCTOR,
  trainee: TRAINEE,
});

// can(scope, role) — aceita um role ou lista de papéis; desconhecido => false.
export function can(scope, role) {
  if (!SCOPES.includes(scope)) return false;
  const roles = Array.isArray(role) ? role : [role];
  return roles.some((r) => (PERMISSIONS[r] || []).includes(scope));
}

export const ORGANIZATION_ENTITIES = Object.freeze([
  'organizations', 'organization_members', 'organization_roles', 'private_catalogs',
  'training_scenarios', 'assessments', 'assessment_runs', 'training_assignments',
  'competency_results',
]);

export function newOrganizationState() {
  return {
    version: ORGANIZATIONS_VERSION,
    nextIds: {
      organization: 0, member: 0, role: 0, catalog: 0, scenario: 0,
      assessment: 0, run: 0, assignment: 0, competency: 0,
    },
    organizations: [],
    organization_members: [],
    organization_roles: [],
    private_catalogs: [],
    training_scenarios: [],
    assessments: [],
    assessment_runs: [],
    training_assignments: [],
    competency_results: [],
  };
}

export function normalizeOrganizationsState(raw) {
  const base = newOrganizationState();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;
  const state = { ...base };
  for (const entity of ORGANIZATION_ENTITIES) {
    state[entity] = Array.isArray(raw[entity]) ? raw[entity].map((item) => JSON.parse(JSON.stringify(item))) : [];
  }
  state.nextIds = { ...base.nextIds, ...(raw.nextIds && typeof raw.nextIds === 'object' ? raw.nextIds : {}) };
  state.version = ORGANIZATIONS_VERSION;
  return state;
}

export function nextOrganizationId(state, key, prefix) {
  const source = normalizeOrganizationsState(state);
  const counters = { ...source.nextIds };
  const n = Math.max(0, Math.floor(Number(counters[key]) || 0)) + 1;
  counters[key] = n;
  return {
    state: { ...source, nextIds: counters },
    id: `${prefix}-${String(n).padStart(3, '0')}`,
  };
}

const clone = (value) => (value == null ? value : JSON.parse(JSON.stringify(value)));
const text = (value, fallback = '') => (typeof value === 'string' && value.trim() ? value.trim() : fallback);
const number = (value, fallback = NaN) => (typeof value === 'number' && Number.isFinite(value) ? value : fallback);

function memberOf(state, organizationId, userId) {
  return (state.organization_members || []).find((m) =>
    m.organizationId === organizationId && m.userId === userId && m.status === 'active') || null;
}

export function canUser(state, userId, scope, organizationId) {
  const member = memberOf(normalizeOrganizationsState(state), organizationId, userId);
  return Boolean(member && can(scope, member.role));
}

function authorize(state, actorId, organizationId, scope) {
  const source = normalizeOrganizationsState(state);
  const member = memberOf(source, organizationId, actorId);
  if (!member || !can(scope, member.role)) {
    return { ok: false, reason: member ? 'forbidden' : 'not-member', state: source, member: null };
  }
  return { ok: true, state: source, member };
}

function seedRoles(state, organizationId) {
  let next = state;
  for (const role of ORGANIZATION_ROLES) {
    const made = nextOrganizationId(next, 'role', 'ORGROL');
    next = {
      ...made.state,
      organization_roles: [...made.state.organization_roles, {
        id: made.id, organizationId, role, label: role, permissions: [...PERMISSIONS[role]],
      }],
    };
  }
  return next;
}

export function createOrganization(state, input = {}) {
  const source = normalizeOrganizationsState(state);
  const name = text(input.name);
  if (!name) return { state: source, ok: false, reason: 'missing-name' };
  const made = nextOrganizationId(source, 'organization', 'ORG');
  let next = {
    ...made.state,
    organizations: [...made.state.organizations, {
      id: made.id, name, description: text(input.description),
      ownerId: text(input.ownerId), createdAt: text(input.at, new Date().toISOString()),
      // Modelo local: não há campo de cobrança, fatura, saldo nem crédito.
    }],
  };
  next = seedRoles(next, made.id);
  if (text(input.ownerId)) {
    const member = nextOrganizationId(next, 'member', 'MEM');
    next = {
      ...member.state,
      organization_members: [...member.state.organization_members, {
        id: member.id, organizationId: made.id, userId: text(input.ownerId),
        role: 'owner', status: 'active', joinedAt: text(input.at, new Date().toISOString()),
      }],
    };
  }
  return { state: next, ok: true, organization: next.organizations.find((o) => o.id === made.id) };
}

export function addMember(state, actorId, input = {}) {
  const auth = authorize(state, actorId, input.organizationId, 'members.manage');
  if (!auth.ok) return { state: auth.state, ok: false, reason: auth.reason };
  const role = text(input.role, 'trainee');
  if (!ORGANIZATION_ROLES.includes(role)) return { state: auth.state, ok: false, reason: 'invalid-role' };
  const userId = text(input.userId);
  if (!userId) return { state: auth.state, ok: false, reason: 'missing-user' };
  if (memberOf(auth.state, input.organizationId, userId)) return { state: auth.state, ok: false, reason: 'duplicate' };
  const made = nextOrganizationId(auth.state, 'member', 'MEM');
  const row = {
    id: made.id, organizationId: input.organizationId, userId, role,
    status: 'active', joinedAt: text(input.at, new Date().toISOString()), invitedBy: actorId,
  };
  return { state: { ...made.state, organization_members: [...made.state.organization_members, row] }, ok: true, member: row };
}

export function setMemberRole(state, actorId, organizationId, userId, role) {
  const auth = authorize(state, actorId, organizationId, 'members.manage');
  if (!auth.ok) return { state: auth.state, ok: false, reason: auth.reason };
  if (!ORGANIZATION_ROLES.includes(role)) return { state: auth.state, ok: false, reason: 'invalid-role' };
  const found = memberOf(auth.state, organizationId, userId);
  if (!found) return { state: auth.state, ok: false, reason: 'not-found' };
  const owners = auth.state.organization_members.filter((m) => m.organizationId === organizationId && m.role === 'owner' && m.status === 'active');
  if (found.role === 'owner' && role !== 'owner' && owners.length === 1) {
    return { state: auth.state, ok: false, reason: 'last-owner' };
  }
  return {
    state: {
      ...auth.state,
      organization_members: auth.state.organization_members.map((m) => (m.id === found.id ? { ...m, role } : m)),
    },
    ok: true,
  };
}

export function membersFor(state, organizationId) {
  return normalizeOrganizationsState(state).organization_members.filter((m) => m.organizationId === organizationId);
}

export function createPrivateCatalog(state, actorId, input = {}) {
  const auth = authorize(state, actorId, input.organizationId, 'catalog.manage');
  if (!auth.ok) return { state: auth.state, ok: false, reason: auth.reason };
  const items = Array.isArray(input.items) ? input.items.filter((type) => CATALOG[type]) : [];
  const made = nextOrganizationId(auth.state, 'catalog', 'CAT');
  const row = {
    id: made.id, organizationId: input.organizationId, name: text(input.name, 'Catálogo privado'),
    items: [...new Set(items)], visibility: 'organization', paid: false,
  };
  return { state: { ...made.state, private_catalogs: [...made.state.private_catalogs, row] }, ok: true, catalog: row };
}

export function saveTrainingScenario(state, actorId, input = {}) {
  const auth = authorize(state, actorId, input.organizationId, 'scenarios.write');
  if (!auth.ok) return { state: auth.state, ok: false, reason: auth.reason };
  const check = validateScenario(input.scenario);
  if (!check.ok) return { state: auth.state, ok: false, reason: 'invalid-scenario', errors: check.errors };
  const made = nextOrganizationId(auth.state, 'scenario', 'CEN');
  const row = {
    id: made.id, organizationId: input.organizationId, scenarioId: check.scenario.id,
    title: check.scenario.title, scenario: clone(check.scenario),
    createdBy: actorId, createdAt: text(input.at, new Date().toISOString()),
  };
  return {
    state: { ...made.state, training_scenarios: [...made.state.training_scenarios, row] },
    ok: true, scenario: row,
  };
}

export function createAssessment(state, actorId, input = {}) {
  const auth = authorize(state, actorId, input.organizationId, 'assessments.create');
  if (!auth.ok) return { state: auth.state, ok: false, reason: auth.reason };
  const made = nextOrganizationId(auth.state, 'assessment', 'AVA');
  const row = {
    id: made.id, organizationId: input.organizationId, scenarioId: text(input.scenarioId),
    title: text(input.title, 'Avaliação de cenário'),
    criteria: Array.isArray(input.criteria) ? clone(input.criteria) : [],
    passScore: Math.min(100, Math.max(0, number(input.passScore, 70))),
    createdBy: actorId,
  };
  return { state: { ...made.state, assessments: [...made.state.assessments, row] }, ok: true, assessment: row };
}

export function startAssessmentRun(state, actorId, input = {}) {
  const auth = authorize(state, actorId, input.organizationId, 'runs.submit');
  if (!auth.ok) return { state: auth.state, ok: false, reason: auth.reason };
  const assessment = auth.state.assessments.find((a) => a.id === input.assessmentId && a.organizationId === input.organizationId);
  if (!assessment) return { state: auth.state, ok: false, reason: 'not-found' };
  const made = nextOrganizationId(auth.state, 'run', 'RUN');
  const row = {
    id: made.id, organizationId: input.organizationId, assessmentId: assessment.id,
    traineeId: actorId, status: 'in-progress', answers: clone(input.answers || {}),
    score: null, startedAt: text(input.at, new Date().toISOString()), finishedAt: null,
  };
  return { state: { ...made.state, assessment_runs: [...made.state.assessment_runs, row] }, ok: true, run: row };
}

export function completeAssessmentRun(state, actorId, input = {}) {
  const auth = authorize(state, actorId, input.organizationId, 'assessments.apply');
  if (!auth.ok) return { state: auth.state, ok: false, reason: auth.reason };
  const found = auth.state.assessment_runs.find((r) => r.id === input.runId && r.organizationId === input.organizationId);
  if (!found || found.status === 'done') return { state: auth.state, ok: false, reason: 'not-found' };
  const score = Math.min(100, Math.max(0, number(input.score, 0)));
  const row = {
    ...found, status: 'done', score, gradedBy: actorId,
    feedback: text(input.feedback), finishedAt: text(input.at, new Date().toISOString()),
  };
  return {
    state: {
      ...auth.state,
      assessment_runs: auth.state.assessment_runs.map((r) => (r.id === found.id ? row : r)),
    },
    ok: true, run: row, passed: score >= number(auth.state.assessments.find((a) => a.id === found.assessmentId)?.passScore, 70),
  };
}

export function assignTraining(state, actorId, input = {}) {
  const auth = authorize(state, actorId, input.organizationId, 'assignments.manage');
  if (!auth.ok) return { state: auth.state, ok: false, reason: auth.reason };
  const scenario = auth.state.training_scenarios.find((s) => s.id === input.scenarioId && s.organizationId === input.organizationId);
  if (!scenario) return { state: auth.state, ok: false, reason: 'not-found' };
  const traineeIds = Array.isArray(input.traineeIds) ? [...new Set(input.traineeIds)] : [];
  const made = nextOrganizationId(auth.state, 'assignment', 'ATR');
  const row = {
    id: made.id, organizationId: input.organizationId, scenarioId: scenario.id,
    traineeIds, assignedBy: actorId, dueAt: text(input.dueAt),
    status: 'assigned', createdAt: text(input.at, new Date().toISOString()),
  };
  return {
    state: { ...made.state, training_assignments: [...made.state.training_assignments, row] },
    ok: true, assignment: row,
  };
}

// Competência por (organização, pessoa, habilidade): nota 0–5, sem custo.
export function recordCompetency(state, actorId, input = {}) {
  const auth = authorize(state, actorId, input.organizationId, 'competencies.write');
  if (!auth.ok) return { state: auth.state, ok: false, reason: auth.reason };
  const level = number(input.level, NaN);
  if (!Number.isFinite(level) || level < 0 || level > 5) return { state: auth.state, ok: false, reason: 'invalid-level' };
  const skill = text(input.skill);
  const traineeId = text(input.traineeId);
  if (!skill || !traineeId) return { state: auth.state, ok: false, reason: 'missing-fields' };
  const existing = auth.state.competency_results.find((c) =>
    c.organizationId === input.organizationId && c.traineeId === traineeId && c.skill === skill);
  if (existing) {
    return {
      state: {
        ...auth.state,
        competency_results: auth.state.competency_results.map((c) => (c.id === existing.id
          ? { ...c, level, evidence: text(input.evidence), runId: text(input.runId), assessedBy: actorId, updatedAt: text(input.at, new Date().toISOString()) }
          : c)),
      },
      ok: true, competency: { ...existing, level },
    };
  }
  const made = nextOrganizationId(auth.state, 'competency', 'COMP');
  const row = {
    id: made.id, organizationId: input.organizationId, traineeId, skill, level,
    evidence: text(input.evidence), runId: text(input.runId), assessedBy: actorId,
    updatedAt: text(input.at, new Date().toISOString()),
  };
  return {
    state: { ...made.state, competency_results: [...made.state.competency_results, row] },
    ok: true, competency: row,
  };
}

export function organizationSummary(state, organizationId) {
  const source = normalizeOrganizationsState(state);
  const inOrg = (entity) => source[entity].filter((row) => row.organizationId === organizationId);
  return {
    organizationId,
    members: inOrg('organization_members').length,
    roles: inOrg('organization_roles').length,
    catalogs: inOrg('private_catalogs').length,
    scenarios: inOrg('training_scenarios').length,
    assessments: inOrg('assessments').length,
    runs: inOrg('assessment_runs').length,
    assignments: inOrg('training_assignments').length,
    competencies: inOrg('competency_results').length,
    paid: false,
  };
}
