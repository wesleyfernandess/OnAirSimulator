// Equipe da produtora (#P5): profissionais individuais, não uma nota só.
// Cada pessoa tem cargo, especialidade, competências por habilidade, experiência,
// diária, disponibilidade, histórico, confiabilidade e nível. funções puras sobre
// o mesmo estado de src/data/contracts.js (sem DOM, sem localStorage).
//
// REGRAS DOCUMENTADAS
//  - competências vão de 0 a 5; treino sobe 1 (ou 2 em treino intensivo);
//  - confiabilidade (0-100) sobe 1 por treino, 3 por promoção e 2 por evento bem feito;
//  - promoção exige média das duas maiores competências >= 3, experiência >= 3
//    eventos e nível abaixo de 'lead'; aumenta a diária em 15%;
//  - substituição exige disponibilidade e fitness (>= do substituído) na função;
//  - histórico, treinamentos e avaliações ficam na própria pessoa (auditoria).

import { addLedger, nextId, normalizeManagementState, randomFor, round2 } from './contracts.js';
const number = (value, fallback = 0) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
};
const positive = (value, fallback = 0) => Math.max(0, number(value, fallback));
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const text = (value, fallback = '') => (typeof value === 'string' && value.trim() ? value.trim() : fallback);
const clone = (value) => (value == null ? value : JSON.parse(JSON.stringify(value)));

export const SKILLS = ['camera', 'audio', 'switching', 'graphics', 'logistics'];
export const LEVELS = ['junior', 'mid', 'senior', 'lead'];
export const AVAILABILITY = ['available', 'busy', 'training', 'off'];

export const ROLE_SKILLS = {
  operator: ['switching', 'camera'],
  'video-tech': ['camera', 'switching'],
  'audio-tech': ['audio', 'logistics'],
  'gc-operator': ['graphics', 'switching'],
  'field-producer': ['logistics', 'camera'],
  driver: ['logistics'],
  assistant: ['camera', 'logistics'],
};

const FIRST_NAMES = ['Ana', 'Bruno', 'Carla', 'Diego', 'Elisa', 'Fabio', 'Gabriela', 'Hugo', 'Ines', 'Joao', 'Karina', 'Lucas', 'Marina', 'Nico', 'Olivia', 'Paulo', 'Rafa', 'Sofia', 'Tomas', 'Vera'];
const LAST_NAMES = ['Almeida', 'Bastos', 'Cardoso', 'Dias', 'Esteves', 'Freitas', 'Gomes', 'Horta', 'Ibrahim', 'Jardim', 'Klein', 'Lima', 'Moreira', 'Nunes', 'Oliveira', 'Pinto', 'Queiroz', 'Rocha', 'Silva', 'Teixeira'];
const SPECIALTIES = {
  operator: ['corte ao vivo', 'multiview', 'transmissão'],
  'video-tech': ['câmeras SDI', 'PTZ', 'lentes'],
  'audio-tech': ['mesa de som', 'microfones', 'retorno'],
  'gc-operator': ['gerador de caracteres', 'replay', 'vinhetas'],
  'field-producer': ['coordenação de palco', 'rundown', 'imprevistos'],
  driver: ['van', 'caminhão', 'unidade móvel'],
  assistant: ['cabos', 'tripés', 'montagem'],
};

const pick = (rng, list) => list[Math.floor(rng() * list.length) % list.length];
const between = (rng, min, max) => min + Math.floor(rng() * (max - min + 1));

// Pool fictício e reproduzível para a UI ("Buscar equipe").
export function generateCrewPool(seed = 1, count = 6) {
  const rng = randomFor(seed);
  const roles = Object.keys(ROLE_SKILLS);
  return Array.from({ length: Math.max(0, Math.min(24, Math.floor(number(count, 6)))) }, () => {
    const role = pick(rng, roles);
    const skills = Object.fromEntries(SKILLS.map((skill) => [skill, between(rng, 0, 3)]));
    for (const skill of ROLE_SKILLS[role]) skills[skill] = between(rng, 2, 4);
    return {
      name: `${pick(rng, FIRST_NAMES)} ${pick(rng, LAST_NAMES)}`,
      role,
      specialty: pick(rng, SPECIALTIES[role]),
      skills,
      experience: between(rng, 0, 8),
      dailyRate: 180 + between(rng, 0, 12) * 20,
      availability: 'available',
      reliability: between(rng, 60, 90),
      level: 'junior',
      history: [],
      training: [],
    };
  });
}

export function hireCrew(state, candidate, options = {}) {
  const source = normalizeManagementState(state);
  if (!candidate || typeof candidate !== 'object' || !text(candidate.name)) {
    return { state: source, ok: false, reason: 'invalid-candidate' };
  }
  const made = nextId(source, 'crew', 'PRF');
  const skills = Object.fromEntries(SKILLS.map((skill) => [skill, clamp(Math.floor(number(candidate.skills?.[skill])), 0, 5)]));
  const role = ROLE_SKILLS[candidate.role] ? candidate.role : 'assistant';
  const professional = {
    id: made.id,
    name: text(candidate.name),
    role,
    specialty: text(candidate.specialty, SPECIALTIES[role][0]),
    skills,
    experience: positive(candidate.experience),
    dailyRate: positive(candidate.dailyRate, 300),
    availability: AVAILABILITY.includes(candidate.availability) ? candidate.availability : 'available',
    reliability: clamp(number(candidate.reliability, 75), 0, 100),
    level: LEVELS.includes(candidate.level) ? candidate.level : 'junior',
    history: Array.isArray(candidate.history) ? clone(candidate.history) : [],
    training: [],
    assignments: [],
  };
  const next = { ...made.state, crew: [...made.state.crew, professional] };
  const withLedger = options.hireCost === false
    ? next
    : addLedger(next, { kind: 'hire', amount: positive(options.hireCost, professional.dailyRate), ref: professional.id, at: options.at, detail: professional.name });
  return { state: withLedger, ok: true, professional, cost: options.hireCost === false ? 0 : positive(options.hireCost, professional.dailyRate) };
}

export function findCrew(state, crewId) {
  return (normalizeManagementState(state).crew || []).find((item) => item.id === crewId || item.crewId === crewId) || null;
}

function mapCrew(state, crewId, change) {
  const source = normalizeManagementState(state);
  const found = source.crew.find((item) => item.id === crewId || item.crewId === crewId);
  if (!found) return { state: source, professional: null, ok: false, reason: 'not-found' };
  const updated = change(clone(found), found);
  return {
    state: { ...source, crew: source.crew.map((item) => (item === found ? updated : item)) },
    professional: updated,
    ok: true,
  };
}

const logHistory = (professional, entry) => {
  professional.history = [...(Array.isArray(professional.history) ? professional.history : []), entry].slice(-50);
};

// Avaliação por função: competências, experiência e confiabilidade são Linhas
// separadas — o `score` é só um resumo para ordenar substitutos.
export function crewFitness(professional, role = null) {
  if (!professional || typeof professional !== 'object') {
    return { skill: 0, experience: 0, reliability: 0, score: 0, fit: false, reasons: ['sem profissional'] };
  }
  const wanted = ROLE_SKILLS[role || professional.role] || SKILLS;
  const skills = professional.skills && typeof professional.skills === 'object' ? professional.skills : {};
  const relevant = wanted.map((skill) => clamp(number(skills[skill]), 0, 5));
  const skill = relevant.length ? relevant.reduce((sum, value) => sum + value, 0) / relevant.length : 0;
  const experience = clamp(number(professional.experience), 0, 50);
  const reliability = clamp(number(professional.reliability), 0, 100);
  const score = round2(skill * 12 + Math.min(experience, 10) * 2 + reliability * 0.3);
  const reasons = [];
  if (professional.availability === 'off') reasons.push('afastado');
  if (skill < 2) reasons.push('competência abaixo de 2');
  if (positive(professional.dailyRate) <= 0) reasons.push('sem diária');
  return { skill: round2(skill), experience, reliability, score, fit: reasons.length === 0, reasons };
}

export function trainCrew(state, crewId, skill, options = {}) {
  if (!SKILLS.includes(skill)) return { state: normalizeManagementState(state), ok: false, reason: 'invalid-skill' };
  const gain = options.intensive === true ? 2 : 1;
  const cost = positive(options.cost, gain * 150);
  const changed = mapCrew(state, crewId, (professional) => {
    const before = clamp(number(professional.skills?.[skill]), 0, 5);
    professional.skills[skill] = clamp(before + gain, 0, 5);
    professional.experience = round2(number(professional.experience) + 0.5);
    professional.reliability = clamp(number(professional.reliability) + 1, 0, 100);
    professional.training = [...(Array.isArray(professional.training) ? professional.training : []), {
      at: text(options.at, new Date().toISOString()), skill, from: before, to: professional.skills[skill], gain, cost,
    }].slice(-50);
    logHistory(professional, { at: text(options.at, new Date().toISOString()), eventId: '', role: 'treino', result: `${skill} ${before}→${professional.skills[skill]}` });
    return professional;
  });
  if (!changed.ok) return changed;
  const withLedger = addLedger(changed.state, { kind: 'training', amount: cost, ref: crewId, at: options.at, detail: skill });
  return { ...changed, state: withLedger, cost, gain };
}

export function canPromote(professional) {
  if (!professional || LEVELS.indexOf(professional.level) >= LEVELS.length - 1) return false;
  const values = SKILLS.map((skill) => number(professional.skills?.[skill])).sort((a, b) => b - a).slice(0, 2);
  const average = values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;
  return average >= 3 && number(professional.experience) >= 3;
}

export function promoteCrew(state, crewId, options = {}) {
  const source = normalizeManagementState(state);
  const found = findCrew(source, crewId);
  if (!found) return { state: source, ok: false, reason: 'not-found' };
  if (!canPromote(found)) return { state: source, ok: false, reason: 'not-eligible', professional: found };
  const nextLevel = LEVELS[Math.min(LEVELS.length - 1, LEVELS.indexOf(found.level) + 1)];
  const changed = mapCrew(source, crewId, (professional) => {
    professional.level = nextLevel;
    professional.dailyRate = round2(number(professional.dailyRate) * 1.15);
    professional.reliability = clamp(number(professional.reliability) + 3, 0, 100);
    logHistory(professional, { at: text(options.at, new Date().toISOString()), eventId: '', role: 'promoção', result: nextLevel });
    return professional;
  });
  return changed;
}

export function assignCrew(state, crewId, bookingId, role = null, options = {}) {
  const professional = findCrew(state, crewId);
  const fitness = crewFitness(professional, role);
  if (!professional) return { state: normalizeManagementState(state), ok: false, reason: 'not-found', fitness };
  if (professional.availability === 'off') return { state: state, ok: false, reason: 'unavailable', fitness };
  if (!fitness.fit) return { state: state, ok: false, reason: 'not-fit', fitness };
  const changed = mapCrew(state, crewId, (professional) => {
    professional.availability = 'busy';
    professional.assignments = [...(Array.isArray(professional.assignments) ? professional.assignments : []), text(bookingId)].slice(-50);
    logHistory(professional, {
      at: text(options.at, new Date().toISOString()),
      eventId: text(bookingId), role: role || professional.role,
      result: options.result || 'escalado', score: fitness.score,
    });
    if (options.success) professional.reliability = clamp(number(professional.reliability) + 2, 0, 100);
    return professional;
  });
  if (!changed.ok) return changed;
  return { ...changed, fitness };
}

export function releaseCrew(state, crewId) {
  return mapCrew(state, crewId, (professional) => {
    professional.availability = 'available';
    return professional;
  });
}

// Escolhe um substituto disponível com fitness no mínimo igual ao do original.
export function findSubstitute(state, crewId, role = null) {
  const source = normalizeManagementState(state);
  const original = findCrew(source, crewId);
  const baseline = crewFitness(original, role || original?.role).score;
  return source.crew
    .filter((item) => (item.id || item.crewId) !== crewId && item.availability === 'available')
    .map((item) => ({ professional: item, fitness: crewFitness(item, role || original?.role) }))
    .filter((entry) => entry.fitness.fit && entry.fitness.score >= baseline)
    .sort((a, b) => a.fitness.score - b.fitness.score || String(a.professional.name).localeCompare(String(b.professional.name)))
    .map((entry) => entry.professional)[0] || null;
}

export function substituteCrew(state, bookingId, fromId, toId, options = {}) {
  const source = normalizeManagementState(state);
  const incoming = findCrew(source, toId);
  if (!incoming) return { state: source, ok: false, reason: 'not-found' };
  if (incoming.availability !== 'available') return { state: source, ok: false, reason: 'unavailable' };
  const outgoing = findCrew(source, fromId);
  const role = options.role || outgoing?.role || incoming.role;
  const fitness = crewFitness(incoming, role);
  if (!fitness.fit) return { state: source, ok: false, reason: 'not-fit', fitness };
  let next = assignCrew(source, toId, bookingId, role, { ...options, result: 'substituto' }).state;
  next = mapCrew(next, fromId, (professional) => {
    professional.availability = 'available';
    logHistory(professional, { at: text(options.at, new Date().toISOString()), eventId: text(bookingId), role, result: `substituído por ${incoming.name}` });
    return professional;
  }).state;
  if (!outgoing) return { state: next, ok: true, professional: incoming, fitness };
  const baseline = crewFitness(outgoing, role).score;
  if (fitness.score < baseline) return { state: source, ok: false, reason: 'lower-fitness', fitness };
  const updatedSchedule = next.schedule.map((booking) => {
    if (booking.id !== bookingId || !Array.isArray(booking.resources?.crew)) return booking;
    return { ...booking, resources: { ...booking.resources, crew: booking.resources.crew.map((id) => (id === fromId ? toId : id)) } };
  });
  const finalState = { ...next, schedule: updatedSchedule };
  return { state: finalState, ok: true, professional: findCrew(finalState, toId), fitness };
}

export function crewStats(state) {
  const crew = normalizeManagementState(state).crew;
  const byRole = {};
  for (const person of crew) byRole[person.role] = (byRole[person.role] || 0) + 1;
  return {
    total: crew.length,
    byRole,
    available: crew.filter((person) => person.availability === 'available').length,
    averageReliability: crew.length ? round2(crew.reduce((sum, person) => sum + number(person.reliability), 0) / crew.length) : 0,
    trainings: crew.reduce((sum, person) => sum + (Array.isArray(person.training) ? person.training.length : 0), 0),
    experienced: crew.filter((person) => number(person.experience) >= 3).length,
  };
}
