// Agrupamento profissional da bancada: contrato puro, sem DOM.
// Grupos não duplicam equipamentos: S.devices continua canônico; S.groups só guarda
// ids, nomes, membros e estado visual (recolhido). Acessórios acompanham o device.
import { CATALOG } from '../data/equipment.js';
import { computeActive, missing } from '../engine/graph.js';

export const GROUP_CONTRACT = 'onair.board.groups/1';
const expand = (state) => (typeof globalThis !== 'undefined' && typeof globalThis.onairSlotEffects === 'function'
  ? globalThis.onairSlotEffects(state) : state);
const list = (v) => [...new Set(Array.isArray(v) ? v.map(String).filter(Boolean) : [])];
const find = (state, gid) => (state.groups || []).find((g) => g.id === gid) || null;

export function hydrateGroups(state) {
  const seenIds = new Set(), used = new Set(), out = [];
  for (const g of (Array.isArray(state.groups) ? state.groups : [])) {
    const id = String(g?.id || '');
    if (!id || seenIds.has(id)) continue;
    seenIds.add(id);
    const uids = list(g.uids).filter((uid) => state.devices.some((d) => d.uid === uid) && !used.has(uid));
    uids.forEach((uid) => used.add(uid));
    out.push({ id, name: String(g.name || ''), uids, collapsed: !!g.collapsed });
  }
  return out;
}

export function createGroup(state, uids, name = '') {
  const members = list(uids).filter((uid) => state.devices.some((d) => d.uid === uid));
  if (members.length < 2) return { ok: false, reason: 'minimum' };
  state.groups = hydrateGroups(state);
  for (const g of state.groups) g.uids = g.uids.filter((uid) => !members.includes(uid));
  state.groupSeq = (Number(state.groupSeq) || 0) + 1;
  const group = { id: `g${state.groupSeq}`, name: String(name || ''), uids: members, collapsed: false };
  state.groups.push(group);
  return { ok: true, group };
}

export function renameGroup(state, gid, name) {
  const g = find(state, gid); if (!g) return { ok: false, reason: 'not-found' };
  g.name = String(name ?? '').slice(0, 60); return { ok: true, group: g };
}

export function ungroup(state, gid) {
  const before = (state.groups || []).length;
  state.groups = (state.groups || []).filter((g) => g.id !== gid);
  return { ok: state.groups.length < before };
}

export function setCollapsed(state, gid, collapsed) {
  const g = find(state, gid); if (!g) return { ok: false, reason: 'not-found' };
  g.collapsed = !!collapsed; return { ok: true, group: g };
}

export function groupStatus(state, gid, catalog = CATALOG) {
  const g = find(state, gid); if (!g) return null;
  // Membro excluído da bancada não pode derrubar o contador: missing() estoura com uid órfão.
  const uids = g.uids.filter((uid) => state.devices.some((d) => d.uid === uid));
  const set = new Set(uids);
  let faults = 0;
  try {
    const active = computeActive(catalog, expand(state));
    faults = uids.reduce((n, uid) => n + missing(catalog, state, uid, active).length, 0);
  } catch { faults = 0; }
  const external = (state.cables || []).filter((c) => set.has(c.from.uid) !== set.has(c.to.uid)).length;
  return { count: uids.length, faults, external, collapsed: !!g.collapsed };
}

export const snapshot = (state) => JSON.stringify({
  groups: state.groups || [], groupSeq: state.groupSeq || 0, seq: state.seq || 0,
  devices: (state.devices || []).map((d) => ({ uid: d.uid, x: d.x, y: d.y })),
});

export function restore(state, snap) {
  let data; try { data = JSON.parse(snap); } catch { return { ok: false }; }
  // Recomeçar reinicia o `seq`: uids antigos podem colidir com os novos e esconder cards recém-criados.
  if ((Number(data.seq) || 0) > (Number(state.seq) || 0)) return { ok: false };
  state.groups = data.groups || []; state.groupSeq = data.groupSeq || 0;
  state.groups = hydrateGroups(state);
  for (const p of data.devices || []) {
    const d = state.devices.find((x) => x.uid === p.uid);
    if (d) { d.x = p.x; d.y = p.y; }
  }
  return { ok: true };
}
