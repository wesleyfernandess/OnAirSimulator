// Encaixes físicos de acessórios: contrato puro, sem DOM.
// Regra: um encaixe só existe quando o equipamento tem a porta (ou o papel) que ele alimenta:
// lente -> in-lente, pilhas -> in-pilha, suporte -> role de câmera/microfone.
// Anexar MATERIALIZA o acessório como equipamento real (entra no bill) e o cabo real no estado;
// não existe efeito virtual fora do estado (o motor, o custo e a dica leem a mesma bancada).
import { CATALOG } from './equipment.js';
import { createCatalogSlots } from './catalog-slots.js';

export const SLOT_CONTRACT = 'onair.equipment.slots/1';
export const SLOT_KIND = Object.freeze({ MECHANICAL: 'mechanical', OPTICAL: 'optical', POWER: 'power', EXPANSION: 'expansion' });

const lbl = (pt, en, es) => ({ pt, en, es });
const def = (id, kind, accepts, label) => ({ id, kind, accepts, optional: true, label });
const CAPTURE_ACCEPTS = ['cap-sdi', 'cap-hdmi', 'cap-usb', 'captura-sdi-usb'];

// Encaixes que não saem de porta nenhuma do host (suporte mecânico e expansão interna).
// O resto é derivado do próprio catálogo (catalog-slots.js): in-lente, in-pilha e role de câmera.
const EXTRA = Object.freeze({
  'mic-fio': [def('stand', SLOT_KIND.MECHANICAL, ['tripe-mic'], lbl('Pedestal', 'Microphone stand', 'Pie de micrófono'))],
  'mic-sf': [def('stand', SLOT_KIND.MECHANICAL, ['tripe-mic'], lbl('Pedestal', 'Microphone stand', 'Pie de micrófono'))],
  pc: [def('capture', SLOT_KIND.EXPANSION, CAPTURE_ACCEPTS, lbl('Captura', 'Capture', 'Capturadora'))],
  workstation: [def('capture', SLOT_KIND.EXPANSION, CAPTURE_ACCEPTS, lbl('Captura', 'Capture', 'Capturadora'))],
});
const extraSlotsFor = (type) => EXTRA[type] || [];

const api = createCatalogSlots({ catalog: CATALOG, slotsFor: extraSlotsFor, attachAccessory, detachAccessory });

export const slotsFor = api.slotsFor;
export const isCompatible = api.isCompatible;
export const slotDef = (type, slotId) => slotsFor(type).find((s) => s.id === slotId);
// Acessórios aceitos que existem no catálogo (para o seletor da interface).
export const slotOptions = (type, slotId) => (slotDef(type, slotId)?.accepts || []).filter((id) => CATALOG[id]);

const findDevice = (state, uid) => state.devices.find((d) => d.uid === uid);
export const accessoryAt = (state, hostUid, slotId) => state.devices.find((d) => d.accessoryOf === hostUid && d.slotId === slotId);
// Acessório com portas de entrada precisa aparecer como card (senão o sinal não alcança ele).
export const isVisibleAccessory = (d) => (CATALOG[d.type]?.ports || []).some((p) => p.dir === 'in');
export const accessoryDevices = (state, hostUid) => state.devices.filter((d) => d.accessoryOf === hostUid);

// Primeira porta de entrada do host que combina com uma saída do acessório e está livre.
// Devolve { none:true } para acessório sem saída (suporte), { out, in, type } para cabo real, ou null se não cabe.
function freeLink(state, host, accessoryType, ignoreUid) {
  const outs = (CATALOG[accessoryType]?.ports || []).filter((p) => p.dir === 'out');
  if (!outs.length) return { none: true };
  const ins = CATALOG[host.type].ports.filter((p) => p.dir === 'in');
  const busy = (port) => state.cables.some((c) => c.from.uid !== ignoreUid && c.to.uid !== ignoreUid
    && ((c.from.uid === host.uid && c.from.port === port) || (c.to.uid === host.uid && c.to.port === port)));
  for (const op of outs) for (const ip of ins) if (op.type === ip.type && !busy(ip.id)) return { out: op.id, in: ip.id, type: op.type };
  return null;
}

export function attachAccessory(state, hostUid, slotId, accessoryType) {
  const host = findDevice(state, hostUid);
  if (!host) return { ok: false, reason: 'no-host' };
  if (!isCompatible(host.type, slotId, accessoryType)) return { ok: false, reason: 'incompatible' };
  if (!CATALOG[accessoryType]) return { ok: false, reason: 'no-item' };
  const existing = accessoryAt(state, hostUid, slotId);
  if (existing?.type === accessoryType) return { ok: false, reason: 'duplicate' };
  const link = freeLink(state, host, accessoryType, existing?.uid);
  if (link === null) return { ok: false, reason: 'busy' };
  if (existing) detachAccessory(state, hostUid, slotId);
  const uid = `${accessoryType}@${hostUid}`;
  const device = { uid, type: accessoryType, x: host.x, y: host.y, accessoryOf: hostUid, slotId };
  state.devices.push(device);
  if (!link.none) state.cables.push({ id: `slot:${slotId}:${uid}`, type: link.type, from: { uid, port: link.out }, to: { uid: hostUid, port: link.in }, slot: true });
  return { ok: true, accessory: device };
}

export function detachAccessory(state, hostUid, slotId) {
  const device = accessoryAt(state, hostUid, slotId);
  if (!device) return { ok: false, reason: 'not-found' };
  state.devices = state.devices.filter((d) => d !== device);
  state.cables = state.cables.filter((c) => c.from.uid !== device.uid && c.to.uid !== device.uid);
  return { ok: true, removed: device };
}

export function slotSummary(state, uid) {
  const d = findDevice(state, uid);
  if (!d) return { filled: 0, total: 0 };
  const defs = slotsFor(d.type);
  return { filled: defs.filter((s) => accessoryAt(state, uid, s.id)).length, total: defs.length };
}

// Save antigo (acessórios só na lista `accessories`, sem equipamento/cabo real): materializa o que
// continua válido e descarta o resto (ex.: pilha AA numa câmera que só tem entrada AC).
export function migrateSlotState(state) {
  let changed = false;
  for (const d of [...state.devices]) {
    if (!Array.isArray(d.accessories)) continue;
    for (const a of d.accessories) attachAccessory(state, d.uid, a.slotId, a.type);
    delete d.accessories;
    changed = true;
  }
  return changed;
}
