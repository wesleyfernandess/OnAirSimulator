// CAR-12: migração versionada de saves (v1 → v2 → v3) e mesclagem com a nuvem.
// Módulo puro: não lê localStorage, não chama Supabase e nunca muta a entrada.
// v1 = XP/fases/estrelas soltos; v2 = carreira com corte e cargo; v3 = avaliações
// e competências por capítulo. XP, dinheiro, cartas e estrelas só melhoram.
// Versão simplificada para a main: a homologação deriva o cargo de módulos
// que ainda não existem aqui. Preserva o cargo gravado e usa XP como fallback.
const CAREER_ROLES = [
  { name: 'Assistente de montagem' }, { name: 'Operador de montagem' },
  { name: 'Operador de corte' }, { name: 'Técnico de vídeo' },
  { name: 'Coordenador técnico' }, { name: 'Diretor técnico' },
];
const roleFor = (_career, level) => CAREER_ROLES[
  Math.min(CAREER_ROLES.length - 1, Math.max(0, Math.floor((Number(level) - 1) / 2)))
].name;

export const SAVE_VERSION = 3;
const MAX_CARDS = 3;
const XP_PER_LEVEL = 250;

const isObj = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const firstOf = (obj, keys, fallback = 0) => {
  for (const key of keys) if (obj?.[key] != null) return obj[key];
  return fallback;
};

export function saveVersion(raw) {
  if (!isObj(raw)) return 0;
  const declared = Number(raw.version);
  if (Number.isFinite(declared) && declared >= 1) {
    return clamp(Math.floor(declared), 1, SAVE_VERSION);
  }
  const looksLikeCareer = raw.phases || raw.fases || raw.phaseResults
    || raw.xp != null || raw.experiencia != null || raw.stars != null || raw.dinheiro != null;
  return looksLikeCareer ? 1 : 0;
}

// Fases aceitam número de estrelas, objeto ou `{ id: true }` de saves antigos.
export function normalizePhases(raw) {
  const src = raw?.phases ?? raw?.fases ?? raw?.phaseResults ?? {};
  const entries = Array.isArray(src) ? src.map((id) => [String(id), 1]) : Object.entries(isObj(src) ? src : {});
  const out = {};
  for (const [id, value] of entries) {
    if (!id) continue;
    if (typeof value === 'number' || typeof value === 'boolean') {
      out[id] = { bestStars: clamp(num(value), 0, 3), bestProfit: 0, plays: value ? 1 : 0 };
    } else if (isObj(value)) {
      out[id] = {
        ...value,
        bestStars: clamp(num(firstOf(value, ['bestStars', 'stars', 'estrelas'])), 0, 3),
        bestProfit: num(firstOf(value, ['bestProfit', 'profit', 'lucro'])),
        plays: Math.max(0, num(firstOf(value, ['plays', 'jogadas'])))
      };
    }
  }
  return out;
}

const totalStars = (phases) => Object.values(phases || {})
  .reduce((sum, p) => sum + Math.max(0, num(p?.bestStars)), 0);

const copyMap = (value) => Object.fromEntries(
  Object.entries(isObj(value) ? value : {}).map(([k, v]) => [k, isObj(v) ? { ...v } : v])
);

// v1 → v2: normaliza os campos soltos, preserva o cargo da regra antiga.
export function migrateV1toV2(raw) {
  const base = isObj(raw) ? { ...raw } : {};
  const phases = normalizePhases(raw);
  const xp = Math.max(0, num(firstOf(raw, ['xp', 'experience', 'experiencia'])));
  const money = num(firstOf(raw, ['money', 'dinheiro', 'caixa']));
  const cards = clamp(num(firstOf(raw, ['cards', 'cartas'], 1)), 0, MAX_CARDS);
  const level = Math.max(1, Math.floor(xp / XP_PER_LEVEL) + 1);
  const computed = roleFor({ ...base, version: 1, phases }, level);
  const validRole = CAREER_ROLES.some((r) => r.name === raw?.role);
  return {
    ...base,
    version: 2,
    xp,
    money,
    cards,
    level: isObj(raw) && Number.isFinite(Number(raw.level)) ? Number(raw.level) : level,
    role: validRole ? raw.role : computed,
    stars: Math.max(num(raw?.stars), totalStars(phases)),
    phases
  };
}

// v2 → v3: abre espaço para avaliações/competências sem apagar o que já existia.
export function migrateV2toV3(raw) {
  const base = isObj(raw) ? { ...raw } : {};
  return {
    ...base,
    version: SAVE_VERSION,
    assessments: copyMap(base.assessments),
    competencies: copyMap(base.competencies ?? base.skills)
  };
}

// Idempotente: migrateSave(migrateSave(x)) é estruturalmente igual a migrateSave(x).
export function migrateSave(raw, options = {}) {
  const version = saveVersion(raw);
  const step2 = version <= 1 ? migrateV1toV2(raw) : { ...(isObj(raw) ? raw : {}), version: 2 };
  const step3 = migrateV2toV3(step2);
  return options.at ? { ...step3, migratedAt: options.at } : step3;
}

function unwrapCareer(value) {
  if (!isObj(value)) return null;
  if (isObj(value.career)) return value.career;
  if (isObj(value.progress)) return unwrapCareer(value.progress);
  return value;
}

function hasRemoteProgress(value) {
  const raw = unwrapCareer(value);
  if (!isObj(raw)) return false;
  const phases = normalizePhases(raw);
  return Object.keys(phases).length > 0
    || num(firstOf(raw, ['xp', 'experience', 'experiencia'])) > 0
    || num(firstOf(raw, ['money', 'dinheiro', 'caixa'])) > 0
    || num(firstOf(raw, ['cards', 'cartas'], 1)) > 1
    || num(raw.stars) > 0;
}

function mergePhaseMaps(localPhases, remotePhases) {
  const out = { ...localPhases };
  for (const [id, remote] of Object.entries(remotePhases)) {
    const local = out[id];
    out[id] = local
      ? { ...local, ...remote,
          bestStars: Math.max(num(local.bestStars), num(remote.bestStars)),
          bestProfit: Math.max(num(local.bestProfit), num(remote.bestProfit)),
          plays: Math.max(num(local.plays), num(remote.plays)) }
      : { ...remote };
  }
  return out;
}

// Servidor disponível manda nos metadados, mas nenhum progresso local volta atrás:
// XP/dinheiro/cartas/estrelas usam máximo; fases são união com melhor resultado.
export function mergeCloudProgress(local, cloud, options = {}) {
  const localCareer = migrateSave(unwrapCareer(local));
  if (!hasRemoteProgress(cloud)) {
    return { ...localCareer, sync: { source: 'local', mergedAt: options.at || new Date().toISOString(), localOnlyPhases: Object.keys(localCareer.phases) } };
  }
  const remoteCareer = migrateSave(unwrapCareer(cloud));
  const phases = mergePhaseMaps(localCareer.phases, remoteCareer.phases);
  const localOnlyPhases = Object.keys(localCareer.phases).filter((id) => !remoteCareer.phases[id]);
  const authority = options.serverAuthority !== false;
  return {
    ...localCareer,
    ...remoteCareer,
    version: SAVE_VERSION,
    xp: Math.max(localCareer.xp, remoteCareer.xp),
    money: Math.max(localCareer.money, remoteCareer.money),
    cards: Math.max(localCareer.cards, remoteCareer.cards),
    stars: Math.max(num(localCareer.stars), num(remoteCareer.stars), totalStars(phases)),
    phases,
    assessments: authority
      ? { ...localCareer.assessments, ...remoteCareer.assessments }
      : { ...remoteCareer.assessments, ...localCareer.assessments },
    competencies: authority
      ? { ...localCareer.competencies, ...remoteCareer.competencies }
      : { ...remoteCareer.competencies, ...localCareer.competencies },
    sync: {
      source: 'cloud',
      by: authority ? 'server' : 'local',
      mergedAt: options.at || new Date().toISOString(),
      localOnlyPhases
    }
  };
}
