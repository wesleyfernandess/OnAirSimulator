// Carreira: competências demonstradas + experiência.
// O primeiro cargo não vem de XP: para sair de assistente, o jogador precisa concluir as 8 etapas
// do primeiro dia (INTRO). Cargos seguintes continuam exigindo nível e fases de competência.
// Carreiras antigas (version 1) mantêm a regra anterior para não perderem o cargo no meio do save.
// Adaptação para a main: módulo isolado; `name` continua sendo a chave canônica em pt dos saves,
// `id` é estável e `i18n` traz pt/en/es. INTRO_IDS são os ids do módulo intro (f0-*), distintos
// do tutorial a1-a8 (#57). Fases ainda não publicadas na main (f8+, f10+, f19+) ficam como
// requisitos futuros documentados: não abrem UI nem alteram o progresso das fases oficiais.
import { INTRO_IDS } from './intro.js';
import { assessmentById } from './assessments.js';
import { ROLE_I18N, ccText, localizeRole } from './career-i18n.js';

export const CAREER_ROLES = [
  {
    minLevel: 1,
    name: 'Assistente de montagem',
    desc: 'Aprende portas, cabos, energia e sinal no primeiro dia.',
    requires: [],
  },
  {
    minLevel: 1,
    name: 'Operador de montagem',
    desc: 'Monta a bancada e testa o sinal sozinho.',
    requires: INTRO_IDS,
  },
  {
    minLevel: 3,
    name: 'Operador de corte',
    desc: 'Corta as fontes e mantém o programa no ar.',
    requires: ['f1-forum', 'f6-futsal'],
  },
  {
    minLevel: 5,
    name: 'Técnico de vídeo',
    desc: 'Cuida de conversores, distribuição e monitoração.',
    requires: ['f7-webinar', 'f8-camara'],
  },
  {
    minLevel: 7,
    name: 'Coordenador técnico',
    desc: 'Organiza a equipe e a estrutura da produção.',
    requires: ['f4-culto-completo', 'f10-debate'],
  },
  {
    minLevel: 10,
    name: 'Diretor técnico',
    desc: 'Responde pela produção inteira e pelas decisões difíceis.',
    requires: ['f10-debate', 'c26-festival-inverno'],
  },
];

// Ids estáveis (não traduzidos) + dicionário por cargo. Nenhuma função de progresso usa `id`:
// `name` segue sendo a chave gravada em career.role, inclusive em saves da homologação.
export const ROLE_IDS = [
  'assistente-montagem', 'operador-montagem', 'operador-corte',
  'tecnico-video', 'coordenador-tecnico', 'diretor-tecnico'
];
CAREER_ROLES.forEach((role, i) => {
  role.id = ROLE_IDS[i];
  role.i18n = ROLE_I18N[role.name];
});

const isObj = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
const done = (career, id) => !!career?.phases?.[id];
export const introDone = (career) => INTRO_IDS.every((id) => done(career, id));

// Operador de corte não é promovido só por montar bancada: precisa passar no teste
// prático do simulador de corte (80% de acertos, no mínimo 8 comandos avaliados).
export const CUT_PASS_PCT = 80;
export const CUT_MIN_SCORED = 8;
export const cutPassed = (career) =>
  career?.cut?.passed === true &&
  Number(career?.cut?.bestPct) >= CUT_PASS_PCT &&
  Number(career?.cut?.scored) >= CUT_MIN_SCORED;

// Carreira antiga: mantém a promoção por tutorial/nível para não rebaixar saves existentes.
// Carreira nova (version 2) só sobe quando o jogador concluiu a etapa correspondente.
const isLegacy = (career) => (career?.version ?? 1) < 2;

export function roleFor(career, level = 1) {
  const legacy = isLegacy(career);
  const base = introDone(career);
  let idx = 0;

  if (legacy) {
    if (done(career, 'f0-tutorial') || level >= 2) idx = 1;
  } else if (base) {
    idx = 1;
  }

  // Sem o teste prático de corte, o jogador para em Operador de montagem.
  if (!legacy && !cutPassed(career)) return CAREER_ROLES[idx].name;

  for (let i = 2; i < CAREER_ROLES.length; i++) {
    const role = CAREER_ROLES[i];
    if (level < role.minLevel) continue;
    if (!legacy && !role.requires.every((id) => done(career, id))) continue;
    idx = Math.max(idx, i);
  }
  return CAREER_ROLES[idx].name;
}

export function nextRole(role) {
  const i = CAREER_ROLES.findIndex((r) => r.name === role);
  return i >= 0 ? CAREER_ROLES[i + 1] || null : null;
}

// Pré-requisitos de fase: `requires` é uma lista de IDs concluídos.
// Uma fase já jogada continua aberta (save antigo não perde acesso).
export function missingRequirements(career, b) {
  return (b.requires || []).filter((id) => !done(career, id));
}

export function phaseUnlocked(career, b, level = 1) {
  if (done(career, b.id)) return true;
  if (level < (b.minLevel ?? 1)) return false;
  // Save antigo não perde acesso às fases que já podia abrir por nível.
  if (isLegacy(career)) return true;
  return missingRequirements(career, b).length === 0;
}

// Texto curto da próxima promoção para a tela de carreira.
export function nextRoleHint(career, level = 1) {
  const current = roleFor(career, level);
  const role = nextRole(current);
  if (!role) return null;
  const missing = role.requires.filter((id) => !done(career, id));
  const levels = Math.max(0, role.minLevel - level);
  const cutRequired = role.name === 'Operador de corte' && !isLegacy(career) && !cutPassed(career);
  return { role: role.name, missing, levels, cutRequired };
}

/* ---------- CAR-09: cargos por competência ---------- */
// Competência (fases + avaliações de capítulo + teste de corte) manda; nível é só
// uma tolerância mínima, não o motor da promoção. Saves antigos ficam na regra antiga.
export const LEVEL_TOLERANCE = 2;

const COMPETENCE_REQUIREMENTS = {
  'Assistente de montagem': { phases: [], assessments: [], cut: false, minLevel: 1 },
  'Operador de montagem': { phases: INTRO_IDS, assessments: [], cut: false, minLevel: 1 },
  'Operador de corte': { phases: ['f1-forum', 'f6-futsal'], assessments: ['video'], cut: true, minLevel: 3 },
  'Técnico de vídeo': { phases: ['f7-webinar', 'f8-camara'], assessments: ['video', 'rede'], cut: true, minLevel: 5 },
  'Coordenador técnico': { phases: ['f4-culto-completo', 'f10-debate'], assessments: ['producao-corporativa', 'energia'], cut: true, minLevel: 7 },
  'Diretor técnico': { phases: ['f10-debate', 'c26-festival-inverno'], assessments: ['broadcast', 'redundancia'], cut: true, minLevel: 10 }
};

// Requisitos normalizados de um cargo. `requiredLevel` já desconta a tolerância.
export function promotionRequirements(role) {
  if (typeof role !== 'string') return null;
  const found = CAREER_ROLES.find((r) => r.name === role);
  const req = found && COMPETENCE_REQUIREMENTS[role];
  if (!found || !req) return null;
  return {
    role: found.name,
    phases: req.phases.slice(),
    assessments: req.assessments.slice(),
    cut: req.cut,
    minLevel: found.minLevel,
    requiredLevel: Math.max(1, found.minLevel - LEVEL_TOLERANCE)
  };
}

const hasAssessment = (career, id) =>
  career?.assessments?.[id]?.passed === true || career?.competencies?.[id] === true;

// Tudo que falta para o cargo, em objetos `{ kind, id, label }`. Nunca mutate a carreira.
export function missingCompetencies(career, role, level = 1) {
  const req = promotionRequirements(role);
  if (!req) return [];
  const missing = [];
  for (const id of req.phases) {
    if (!done(career, id)) missing.push({ kind: 'phase', id, label: `Fase ${id}` });
  }
  for (const id of req.assessments) {
    if (!hasAssessment(career, id)) {
      const label = assessmentById(id)?.name || id;
      missing.push({ kind: 'assessment', id, label: `Avaliação de ${label}` });
    }
  }
  if (req.cut && !cutPassed(career)) {
    missing.push({ kind: 'cut', id: 'cut', label: 'Teste prático de corte' });
  }
  const floor = isLegacy(career) ? req.minLevel : req.requiredLevel;
  if (Number(level) < floor) {
    missing.push({ kind: 'level', id: `level-${floor}`, label: `Nível ${floor}`, need: floor - Number(level) });
  }
  return missing;
}

export function roleForCompetence(career, level = 1) {
  if (!isObj(career)) return CAREER_ROLES[0].name;
  // Save antigo: mantém exatamente o cargo da regra anterior por tutorial/nível.
  if (isLegacy(career)) return roleFor(career, level);
  let idx = 0;
  for (let i = 0; i < CAREER_ROLES.length; i += 1) {
    if (missingCompetencies(career, CAREER_ROLES[i].name, level).length) break;
    idx = i;
  }
  // Cargo já conquistado em save migrado nunca é rebaixado por falta de evidência nova.
  const stored = CAREER_ROLES.findIndex((r) => r.name === career.role);
  if (stored > idx) idx = stored;
  return CAREER_ROLES[idx].name;
}

// Leitura de texto: nomes/descrições em pt no dado, versão localizada sob demanda.
export const roleText = (field, lang = 'pt') => ccText(field, lang);
export const roleById = (id) => CAREER_ROLES.find((r) => r.id === id) || null;
export const localizedRole = (role, lang = 'pt') => localizeRole(lang, role);
