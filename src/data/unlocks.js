// CAT-08: equipamentos liberados por cargo. Regras declarativas, sem tocar no
// catálogo global: filterCatalogByCareer devolve nova lista/mapa com os mesmos itens.
import { CATALOG } from './equipment.js';
import { roleForCompetence } from './career.js';

const isObj = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
const has = (list, id) => Array.isArray(list) && list.includes(id);

export const ACCESS_LEVELS = ['iniciante', 'operador', 'tecnico', 'diretor'];
export const ROLE_ACCESS = Object.freeze({
  'Assistente de montagem': 'iniciante',
  'Operador de montagem': 'operador',
  'Operador de corte': 'operador',
  'Técnico de vídeo': 'tecnico',
  'Coordenador técnico': 'tecnico',
  'Diretor técnico': 'diretor'
});

// Equipamentos usados nas etapas guiadas A1–A8 e B1–B2. São liberados mesmo
// quando o preço os classificaria como "Profissional": o tutorial precisa deles.
export const TRAINING_IDS = Object.freeze([
  'cam-fixa', 'tripe', 'monitor', 'conv-sdi-hdmi', 'cap-usb', 'pc', 'pc-projecao',
  'mic-fio', 'mic-amb', 'mesa-som', 'interface', 'local-tomada', 'local-internet',
  'local-telao', 'regua', 'dist-hdmi', 'gravador-sdi', 'gravador-audio', 'notebook',
  'tv-retorno', 'switcher', 'pilhas', 'mic-rx', 'mic-sf'
]);

const BROADCAST_ROLES = ['encoder', 'decoder', 'broadcast-tech', 'streaming-operator', 'director', 'producer'];
const TECH_ROLES = ['network-tech', 'audio-tech', 'video-tech', 'lighting-tech'];
const OPERATOR_ROLES = ['capture', 'mixer', 'distributor', 'recorder', 'playback', 'graphics', 'replay', 'prompter'];
const DIRECTOR_TEAM_ROLES = ['coordinator', 'producer', 'director', 'broadcast-tech'];

// Nível de acesso necessário para UM item. Ordem das regras é a prioridade.
export function accessTierFor(item) {
  if (!isObj(item)) return 'diretor';
  if (item.fixed || has(TRAINING_IDS, item.id)) return 'iniciante';
  const roles = Array.isArray(item.roles) ? item.roles : [];
  const dept = item.department || '';
  const tier = item.tier || '';
  // 1. Broadcast/transmissão: equipamento de ponta ou equipe de direção.
  if (roles.some((r) => BROADCAST_ROLES.includes(r)) || dept === 'comunicacao'
    || tier === 'Broadcast' || tier === 'Avançado') return 'diretor';
  // 2. Equipe de produção: direção/coordenação é diretor; técnicos são técnico.
  if (dept === 'equipe') {
    return roles.some((r) => DIRECTOR_TEAM_ROLES.includes(r)) ? 'diretor' : 'tecnico';
  }
  // 3. Rede, energia e áudio profissional (fora do tutorial).
  if (dept === 'rede' || dept === 'energia' || dept === 'audio'
    || roles.some((r) => TECH_ROLES.includes(r))) return 'tecnico';
  // 4. Captura, switcher, distribuição e servidores: operador.
  if (dept === 'informatica' && roles.length === 0) return 'operador';
  if (item.category === 'captura' || item.category === 'switchers'
    || roles.some((r) => OPERATOR_ROLES.includes(r))) return 'operador';
  // 5. Restante por faixa de preço já classificada na taxonomia.
  if (tier === 'Infraestrutura' || tier === 'Básico') return 'iniciante';
  if (tier === 'Intermediário' || tier === 'Profissional') return 'operador';
  return 'tecnico';
}

export function accessForCareer(career, level = 1) {
  const byRole = ROLE_ACCESS[roleForCompetence(career, level)] || 'iniciante';
  // Nível alto com save sem cargo explícito (carreira herdada) não pode ficar
  // preso ao acesso de iniciante: XP é uma evidência legítima de progressão.
  const byLevel = level >= 12 ? 'diretor' : level >= 6 ? 'tecnico' : level >= 3 ? 'operador' : 'iniciante';
  return ACCESS_LEVELS[Math.max(ACCESS_LEVELS.indexOf(byRole), ACCESS_LEVELS.indexOf(byLevel))];
}

// item pode ser id, objeto do catálogo ou { id } de um mapa. Nunca muta o item.
export function equipmentUnlockedFor(career, item, level = 1) {
  const id = typeof item === 'string' ? item : isObj(item) ? item.id : null;
  if (!id) return false;
  const base = CATALOG[id] || null;
  const merged = isObj(item) && base ? { ...base, ...item } : (isObj(item) ? item : base);
  if (!merged) return false;
  const need = accessTierFor(merged);
  const have = accessForCareer(career, level);
  return ACCESS_LEVELS.indexOf(have) >= ACCESS_LEVELS.indexOf(need);
}

// Aceita array ou mapa (como CATALOG) e devolve a MESMA forma, sem alterar a origem.
export function filterCatalogByCareer(catalog, career, level = 1) {
  if (Array.isArray(catalog)) return catalog.filter((item) => equipmentUnlockedFor(career, item, level));
  if (!isObj(catalog)) return Array.isArray(catalog) ? [] : {};
  return Object.fromEntries(
    Object.entries(catalog)
      .filter(([id, item]) => equipmentUnlockedFor(career, isObj(item) ? { id, ...item } : id, level))
  );
}

export function unlockReport(catalog, career, level = 1) {
  const items = Array.isArray(catalog) ? catalog
    : Object.entries(isObj(catalog) ? catalog : {}).map(([id, item]) => ({ id, ...(isObj(item) ? item : {}) }));
  const access = accessForCareer(career, level);
  const unlocked = items.filter((item) => equipmentUnlockedFor(career, item, level)).map((item) => item.id);
  const locked = items.filter((item) => !equipmentUnlockedFor(career, item, level)).map((item) => item.id);
  return { access, total: items.length, unlockedCount: unlocked.length, lockedCount: locked.length,
    unlocked, locked };
}
