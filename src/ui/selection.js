// Seleção múltipla e alinhamento da bancada (issue #23).
// Funções puras: recebem uma lista de dispositivos e devolvem novas posições,
// sem alterar ids, portas, cabos, conexões ou o save.
const number = (value, fallback = 0) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
};

export const toggleSelection = (selected, uid, { additive = false } = {}) => {
  const set = new Set(additive ? selected : []);
  if (additive && selected.has(uid)) set.delete(uid);
  else set.add(uid);
  return set;
};

export const selectMany = (uids) => new Set(uids);
export const clearSelection = () => new Set();

const boundsOf = (devices) => {
  if (!devices.length) return null;
  const left = Math.min(...devices.map((d) => number(d.x)));
  const top = Math.min(...devices.map((d) => number(d.y)));
  const right = Math.max(...devices.map((d) => number(d.x) + number(d.w, 210)));
  const bottom = Math.max(...devices.map((d) => number(d.y) + number(d.h, 160)));
  return { left, top, right, bottom, width: right - left, height: bottom - top, cx: (left + right) / 2, cy: (top + bottom) / 2 };
};

export const selectionBounds = (devices) => boundsOf(Array.isArray(devices) ? devices : []);

// Alinha as posições x/y dos selecionados. Não muda mais nada.
export const alignSelection = (devices, selected, mode) => {
  const ids = selected instanceof Set ? selected : new Set(selected || []);
  const chosen = devices.filter((d) => ids.has(d.uid));
  if (chosen.length < 2) return devices.map((d) => ({ ...d }));
  const b = boundsOf(chosen);
  const out = devices.map((d) => ({ ...d }));
  const byUid = new Map(out.map((d) => [d.uid, d]));
  for (const d of chosen) {
    const target = byUid.get(d.uid);
    if (mode === 'left') target.x = b.left;
    else if (mode === 'center') target.x = Math.round(b.cx - number(d.w, 210) / 2);
    else if (mode === 'right') target.x = b.right - number(d.w, 210);
    else if (mode === 'top') target.y = b.top;
    else if (mode === 'middle') target.y = Math.round(b.cy - number(d.h, 160) / 2);
    else if (mode === 'bottom') target.y = b.bottom - number(d.h, 160);
  }
  return out;
};

// Distribui com espaçamento igual entre o primeiro e o último selecionado.
export const distributeSelection = (devices, selected, axis = 'x') => {
  const ids = selected instanceof Set ? selected : new Set(selected || []);
  const chosen = devices.filter((d) => ids.has(d.uid));
  if (chosen.length < 3) return devices.map((d) => ({ ...d }));
  const out = devices.map((d) => ({ ...d }));
  const byUid = new Map(out.map((d) => [d.uid, d]));
  const sorted = [...chosen].sort((a, b) => number(a[axis]) - number(b[axis]));
  const first = number(sorted[0][axis]);
  const last = number(sorted[sorted.length - 1][axis]);
  const step = (last - first) / (sorted.length - 1);
  sorted.forEach((d, i) => { byUid.get(d.uid)[axis] = Math.round(first + step * i); });
  return out;
};

// Snap em grade de todos os selecionados (ou de todos, sem seleção).
export const snapSelection = (devices, selected, grid = 20) => {
  const ids = selected instanceof Set ? selected : new Set(selected || []);
  return devices.map((d) => {
    if (ids.size && !ids.has(d.uid)) return { ...d };
    return { ...d, x: Math.round(number(d.x) / grid) * grid, y: Math.round(number(d.y) / grid) * grid };
  });
};

// Resumo para o selo/aria: quantos selecionados e os limites.
export const selectionSummary = (devices, selected) => {
  const ids = selected instanceof Set ? selected : new Set(selected || []);
  const chosen = devices.filter((d) => ids.has(d.uid));
  const b = boundsOf(chosen);
  return { count: chosen.length, bounds: b };
};
