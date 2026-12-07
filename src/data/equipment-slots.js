// Encaixes físicos de acessórios: contrato puro, sem DOM.
import { CATALOG } from './equipment.js';
import { computeActive, onAir, evaluate } from '../engine/graph.js';

export const SLOT_CONTRACT = 'onair.equipment.slots/1';
export const SLOT_KIND = Object.freeze({ MECHANICAL:'mechanical', OPTICAL:'optical', POWER:'power', EXPANSION:'expansion' });

// Definições por tipo de equipamento. Tipos não listados não têm encaixes.
const DEFS = Object.freeze({
  'cam-mirrorless': [
    { id:'mount', kind:SLOT_KIND.MECHANICAL, accepts:['tripe','pedestal'], optional:true },
    { id:'lens', kind:SLOT_KIND.OPTICAL, accepts:['lente'], optional:false },
    { id:'power', kind:SLOT_KIND.POWER, accepts:['pilhas'], optional:true },
  ],
  'cam-mirrorless-pro': [
    { id:'mount', kind:SLOT_KIND.MECHANICAL, accepts:['tripe','pedestal'], optional:true },
    { id:'lens', kind:SLOT_KIND.OPTICAL, accepts:['lente'], optional:false },
    { id:'power', kind:SLOT_KIND.POWER, accepts:['pilhas'], optional:true },
  ],
  'cam-cinema': [
    { id:'mount', kind:SLOT_KIND.MECHANICAL, accepts:['tripe','tripe-pesado'], optional:true },
    { id:'lens', kind:SLOT_KIND.OPTICAL, accepts:['lente'], optional:false },
    { id:'power', kind:SLOT_KIND.POWER, accepts:['pilhas'], optional:true },
  ],
  'cam-fixa': [
    { id:'mount', kind:SLOT_KIND.MECHANICAL, accepts:['tripe'], optional:true },
    { id:'power', kind:SLOT_KIND.POWER, accepts:['pilhas'], optional:true },
  ],
  'mic-fio': [
    { id:'stand', kind:SLOT_KIND.MECHANICAL, accepts:['tripe-mic','pedestal'], optional:true },
  ],
  'mic-sf': [
    { id:'stand', kind:SLOT_KIND.MECHANICAL, accepts:['tripe-mic'], optional:true },
    { id:'power', kind:SLOT_KIND.POWER, accepts:['pilhas'], optional:true },
  ],
  pc: [
    { id:'capture', kind:SLOT_KIND.EXPANSION, accepts:['captura-sdi-usb'], optional:true },
  ],
});

export const slotsFor = (type) => DEFS[type] || [];
export const isCompatible = (type, slotId, accessoryType) =>
  Boolean(slotsFor(type).find((s) => s.id === slotId && s.accepts.includes(accessoryType)));
export const accessoryName = (type) => CATALOG[type]?.name || type;

export function attachAccessory(state, hostUid, slotId, accessoryType) {
  const host = state.devices.find((d) => d.uid === hostUid);
  if (!host || !isCompatible(host.type, slotId, accessoryType)) return { ok:false, reason:'incompatible' };
  host.accessories ||= [];
  if (host.accessories.some((a) => a.type === accessoryType && a.slotId === slotId)) return { ok:false, reason:'duplicate' };
  for (let i = host.accessories.length - 1; i >= 0; i--) if (host.accessories[i].slotId === slotId) host.accessories.splice(i,1);
  host.accessories.push({ slotId, type: accessoryType, uid: `${accessoryType}@${hostUid}` });
  return { ok:true, accessory: host.accessories[host.accessories.length-1] };
}

export function detachAccessory(state, hostUid, slotId) {
  const host = state.devices.find((d) => d.uid === hostUid);
  if (!host || !host.accessories) return { ok:false, reason:'not-found' };
  const i = host.accessories.findIndex((a) => a.slotId === slotId);
  if (i < 0) return { ok:false, reason:'not-found' };
  const [removed] = host.accessories.splice(i,1);
  return { ok:true, removed };
}

// Converte acessórios em dispositivos/cabos virtuais para o motor oficial.
export function withSlotEffects(state) {
  const devices = state.devices.map((d) => ({ ...d }));
  const cables = state.cables.map((c) => ({ ...c }));
  for (const d of devices) {
    for (const a of d.accessories || []) {
      const role = a.slotId === 'mount' || a.slotId === 'stand' ? 'tripod'
        : a.slotId === 'lens' ? 'lens'
          : a.slotId === 'power' ? 'camera' : null;
      devices.push({ uid: a.uid, type: a.type, x: d.x, y: d.y, virtualFor: d.uid, slot: a.slotId });
      if (role) devices[devices.length-1].virtualRole = role;
      if (a.slotId === 'power') cables.push({
        id: `slot-power-${a.uid}`, type: 'pilha',
        from: { uid: a.uid, port: 'out-pilha-1' }, to: { uid: d.uid, port: 'in-pilha-1' },
      });
    }
  }
  return { ...state, devices, cables };
}

// Hook de consistência: consumidores que leem estado direto (ex.: inspector) podem expandir
// os acessórios sem depender de import, mantendo um único cálculo de efeitos.
if (typeof globalThis !== 'undefined') globalThis.onairSlotEffects = withSlotEffects;
export const computeActiveWithSlots = (cat, state) => computeActive(cat, withSlotEffects(state));
export const onAirWithSlots = (cat, state, active) => onAir(cat, withSlotEffects(state), active);
export const evaluateWithSlots = (cat, state, phase) => evaluate(cat, withSlotEffects(state), phase);
export const slotSummary = (state, uid) => {
  const d = state.devices.find((x) => x.uid === uid);
  if (!d) return { filled:0, total:0 };
  const defs = slotsFor(d.type), filled = defs.filter((s) => (d.accessories || []).some((a) => a.slotId === s.id)).length;
  return { filled, total: defs.length };
};
