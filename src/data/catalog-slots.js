// Extensão de encaixes (slots) para equipamentos novos do catálogo.
// Contrato puro: sem DOM, sem importar equipment-slots.js (PR #50) e sem avaliação/custo.
// Funciona sozinho; quando o #50 estiver instalado, basta injetar as funções dele em
// createCatalogSlots() — elas continuam sendo as únicas a converter acessórios em
// efeitos no motor e a calcular avaliação/custo.

import { CATALOG } from './equipment.js';
import { tx } from '../i18n/i18n.js';

export const CATALOG_SLOT_CONTRACT = 'onair.catalog.slots/1';

// Aliases com os mesmos valores de SLOT_KIND do #50: nenhuma semântica nova.
export const CATALOG_SLOT_KIND = Object.freeze({
  MECHANICAL: 'mechanical',
  OPTICAL: 'optical',
  POWER: 'power',
});

// Rótulos ficam junto da definição, no padrão dos dados do catálogo ({ pt, en, es }).
// Não é dicionário concorrente: a resolução usa tx(), do i18n canônico.
const LABEL = Object.freeze({
  mount: Object.freeze({ pt: 'Encaixe de tripé', en: 'Tripod mount', es: 'Montura de trípode' }),
  lens: Object.freeze({ pt: 'Encaixe de lente', en: 'Lens mount', es: 'Montura de lente' }),
  power: Object.freeze({ pt: 'Encaixe de pilhas', en: 'Battery compartment', es: 'Compartimento de pilas' }),
});

const def = (id, kind, accepts) => Object.freeze({
  id, kind, accepts: Object.freeze([...accepts]), optional: true, label: LABEL[id],
});
const mount = () => def('mount', CATALOG_SLOT_KIND.MECHANICAL, ['tripe', 'tripe-pesado', 'pedestal']);
const lens = () => def('lens', CATALOG_SLOT_KIND.OPTICAL, ['lente']);
const power = () => def('power', CATALOG_SLOT_KIND.POWER, ['pilhas']);

// Hosts conhecidos. Todos os encaixes são opcionais: sem acessório o equipamento
// continua funcionando como antes (requisitos são do motor, por porta/role).
export const CATALOG_SLOT_DEFS = Object.freeze({
  'cam-mirrorless': Object.freeze([mount(), lens(), power()]),
  'cam-mirrorless-pro': Object.freeze([mount(), lens(), power()]),
  'cam-cinema': Object.freeze([mount(), lens(), power()]),
  'cam-fixa': Object.freeze([mount(), power()]),
  'cam-broadcast': Object.freeze([mount(), power()]),
  'cam-ptz': Object.freeze([mount(), power()]),
  'cam-pov': Object.freeze([mount(), power()]),
});

// Hosts ainda não listados acima (lote novo do catálogo) são descobertos pelas
// próprias portas/roles: in-lente -> lente, in-pilha -> pilhas, role de câmera -> tripé.
// Um equipamento novo não exige editar este arquivo nem o #50.
function derivedDefs(type, catalog) {
  const e = catalog && catalog[type];
  if (!e) return [];
  const ports = Array.isArray(e.ports) ? e.ports : [];
  const roles = Array.isArray(e.roles) ? e.roles : [];
  const out = [];
  if (ports.some((p) => p.dir === 'in' && p.type === 'lente')) out.push(lens());
  if (ports.some((p) => p.dir === 'in' && p.type === 'pilha')) out.push(power());
  if (roles.some((r) => r === 'camera' || (typeof r === 'string' && r.startsWith('camera-')))) out.push(mount());
  return out;
}

export function createCatalogSlots(deps = {}) {
  const {
    slotsFor: baseSlotsFor,       // #50: fonte preferencial quando disponível
    attachAccessory: baseAttach,
    detachAccessory: baseDetach,
    catalog = CATALOG,            // aceita catálogo ampliado pelo lote novo
    t = (v, lang) => tx(v, lang), // resolvedor canônico de { pt, en, es }
    engine = {},                  // só referências: nada é reimplementado aqui
  } = deps;

  const registered = new Map();

  // Registro explícito de hosts novos, sem editar arquivos.
  const register = (type, defs) => {
    if (!type || !Array.isArray(defs)) return false;
    registered.set(type, Object.freeze(defs.map((s) => Object.freeze({
      id: s.id,
      kind: s.kind,
      accepts: Object.freeze([...(s.accepts || [])]),
      optional: s.optional !== false,
      label: s.label || LABEL[s.id],
    }))));
    return true;
  };

  const ownDefs = (type) => registered.get(type) || CATALOG_SLOT_DEFS[type] || derivedDefs(type, catalog);

  const slotsFor = (type) => {
    const own = ownDefs(type);
    const base = typeof baseSlotsFor === 'function' ? (baseSlotsFor(type) || []) : [];
    if (!base.length) return own;
    // O #50 manda no que define; a extensão só acrescenta o que falta.
    const byId = new Map(own.map((s) => [s.id, s]));
    for (const s of base) byId.set(s.id, s);
    return [...byId.values()];
  };

  const isCompatible = (type, slotId, accessoryType) =>
    slotsFor(type).some((s) => s.id === slotId && s.accepts.includes(accessoryType));

  const baseOwns = (type, slotId) =>
    typeof baseSlotsFor === 'function' && (baseSlotsFor(type) || []).some((s) => s.id === slotId);

  function attachAccessory(state, hostUid, slotId, accessoryType) {
    const host = state?.devices?.find((d) => d.uid === hostUid);
    if (!host || !isCompatible(host.type, slotId, accessoryType)) return { ok: false, reason: 'incompatible' };
    if (typeof baseAttach === 'function' && baseOwns(host.type, slotId)) {
      return baseAttach(state, hostUid, slotId, accessoryType); // delega: um só dono do efeito
    }
    host.accessories ||= [];
    if (host.accessories.some((a) => a.type === accessoryType && a.slotId === slotId)) {
      return { ok: false, reason: 'duplicate' };
    }
    for (let i = host.accessories.length - 1; i >= 0; i--) {
      if (host.accessories[i].slotId === slotId) host.accessories.splice(i, 1);
    }
    const accessory = { slotId, type: accessoryType, uid: `${accessoryType}@${hostUid}` };
    host.accessories.push(accessory);
    return { ok: true, accessory };
  }

  function detachAccessory(state, hostUid, slotId) {
    const type = state?.devices?.find((d) => d.uid === hostUid)?.type;
    if (typeof baseDetach === 'function' && baseOwns(type, slotId)) return baseDetach(state, hostUid, slotId);
    const host = state?.devices?.find((d) => d.uid === hostUid);
    if (!host?.accessories) return { ok: false, reason: 'not-found' };
    const i = host.accessories.findIndex((a) => a.slotId === slotId);
    if (i < 0) return { ok: false, reason: 'not-found' };
    const [removed] = host.accessories.splice(i, 1);
    return { ok: true, removed };
  }

  const slotSummary = (state, uid) => {
    const d = state?.devices?.find((x) => x.uid === uid);
    if (!d) return { filled: 0, total: 0 };
    const defs = slotsFor(d.type);
    const filled = defs.filter((s) => (d.accessories || []).some((a) => a.slotId === s.id)).length;
    return { filled, total: defs.length };
  };

  const slotLabel = (type, slotId, lang) => {
    const s = slotsFor(type).find((x) => x.id === slotId);
    return s?.label ? t(s.label, lang) : '';
  };

  // Pass-through explícito: o #50 continua dono de avaliação, custo e efeitos no motor.
  // Sem injeção ficam null — este módulo nunca inventa nem reexecuta essas funções.
  const delegated = Object.freeze({
    withSlotEffects: engine.withSlotEffects ?? null,
    evaluateWithSlots: engine.evaluateWithSlots ?? null,
    computeActiveWithSlots: engine.computeActiveWithSlots ?? null,
    onAirWithSlots: engine.onAirWithSlots ?? null,
    bill: engine.bill ?? null,
    onAir: engine.onAir ?? null,
  });

  return Object.freeze({
    contract: CATALOG_SLOT_CONTRACT,
    slotsFor, isCompatible, attachAccessory, detachAccessory,
    slotSummary, slotLabel, register, engine: delegated,
  });
}

// API padrão: funciona sem #50 instalado (nenhum import de equipment-slots.js).
const api = createCatalogSlots();
export const slotsFor = api.slotsFor;
export const isCompatible = api.isCompatible;
export const attachAccessory = api.attachAccessory;
export const detachAccessory = api.detachAccessory;
export const slotSummary = api.slotSummary;
export const slotLabel = api.slotLabel;
