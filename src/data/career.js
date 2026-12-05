// Carreira: competências demonstradas + experiência.
// O primeiro cargo não vem de XP: para sair de assistente, o jogador precisa concluir as 8 etapas
// do primeiro dia (INTRO). Cargos seguintes continuam exigindo nível e fases de competência.
// Carreiras antigas (version 1) mantêm a regra anterior para não perderem o cargo no meio do save.
import { INTRO_IDS } from './intro.js';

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
    requires: ['f10-debate', 'f19-futebol'],
  },
];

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
