// Faixa de encaixes dentro do card do equipamento (só DOM; o contrato mora em data/equipment-slots.js).
import { slotsFor, accessoryAt } from '../data/equipment-slots.js';
import { CATALOG } from '../data/equipment.js';
import { t, tx } from '../i18n/i18n.js';

// Altura reservada pela faixa (uma linha). O CSS em index.html usa o mesmo valor:
// 4px de margem em cima + 32px de chips + 7px embaixo.
export const SLOT_STRIP_HEIGHT = 43;

export function renderSlots(container, state, uid, onActivate) {
  if (!container) return null;
  const defs = slotsFor(state.devices.find((d) => d.uid === uid)?.type);
  if (!defs.length) return null;
  const wrap = document.createElement('div');
  wrap.className = 'eq-slots';
  wrap.dataset.slotsFor = uid;
  for (const def of defs) {
    const acc = accessoryAt(state, uid, def.id);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `eq-slot${acc ? ' filled' : ''}`;
    btn.dataset.slot = def.id; btn.dataset.uid = uid;
    btn.textContent = acc ? tx(CATALOG[acc.type].name) : t('slot.' + def.kind);
    btn.title = acc ? `${t('slot.remove')} · ${tx(CATALOG[acc.type].name)}` : t('slot.attach');
    btn.setAttribute('aria-label', btn.title);
    btn.onclick = () => onActivate?.(uid, def.id, !!acc);
    wrap.appendChild(btn);
  }
  container.appendChild(wrap);
  return wrap;
}
