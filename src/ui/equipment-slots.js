// Faixa de encaixes dentro do card do equipamento.
import { SLOT_CONTRACT, slotsFor, attachAccessory, detachAccessory, accessoryName, slotSummary } from '../data/equipment-slots.js';
import { t } from '../i18n/i18n.js';

export const EQUIPMENT_SLOTS_UI = SLOT_CONTRACT;
const STYLE_ID = 'equipment-slots-style';
if (globalThis.document && !document.getElementById(STYLE_ID)) {
  const s = document.createElement('style'); s.id = STYLE_ID;
  s.textContent = `.eq-slots{display:flex;gap:4px;margin:4px 8px 7px;flex-wrap:wrap}
.eq-slot{min-width:44px;min-height:32px;border:1px dashed #59606b;border-radius:6px;background:#0f1115;color:#aeb9c7;font:700 11px Barlow,sans-serif;cursor:pointer;padding:2px 5px}
.eq-slot.filled{border-style:solid;border-color:var(--amb);color:var(--amb);background:#2a2213}
.eq-slot:focus-visible{outline:2px solid var(--amb);outline-offset:2px}`;
  document.head.appendChild(s);
}

export function renderSlots(container, state, uid, onChange) {
  if (!container) return null;
  container.replaceChildren();
  const device = state.devices.find((d) => d.uid === uid);
  const defs = device ? slotsFor(device.type) : [];
  if (!defs.length) return null;
  const wrap = document.createElement('div');
  wrap.className = 'eq-slots';
  wrap.dataset.slotsFor = uid;
  for (const def of defs) {
    const attached = (device.accessories || []).find((a) => a.slotId === def.id);
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = `eq-slot${attached ? ' filled' : ''}`;
    btn.dataset.slot = def.id; btn.dataset.uid = uid;
    btn.textContent = attached ? accessoryName(attached.type) : t('slot.' + def.kind);
    btn.title = attached ? t('slot.remove') : t('slot.attach');
    btn.onclick = () => {
      if (attached) detachAccessory(state, uid, def.id);
      else {
        const compatible = def.accepts[0];
        if (compatible) attachAccessory(state, uid, def.id, compatible);
      }
      onChange?.();
    };
    wrap.appendChild(btn);
  }
  container.appendChild(wrap);
  return wrap;
}

export function slotsInCard(card, state, uid, onChange) {
  const host = card.querySelector('.eq-slots-host') || (() => {
    const el = document.createElement('div'); el.className = 'eq-slots-host'; card.appendChild(el); return el;
  })();
  return renderSlots(host, state, uid, onChange);
}

export function decorateBoard(state, onChange) {
  if (!globalThis.document) return;
  document.querySelectorAll('#board .dev').forEach((card) => {
    const uid = card.dataset.uid;
    if (!uid || card.querySelector('.eq-slots-host')) return;
    const defs = slotsFor(state.devices.find((d) => d.uid === uid)?.type);
    if (!defs.length) return;
    const host = document.createElement('div'); host.className = 'eq-slots-host'; card.appendChild(host);
    renderSlots(host, state, uid, onChange);
  });
}
