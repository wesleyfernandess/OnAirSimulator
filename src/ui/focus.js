// WCAG 2.2: foco preso no diálogo aberto. Módulo puro: recebe os nós e uma
// "view" (document/getComputedStyle) para rodar também sem navegador nos testes.
export const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

// Visibilidade real: position:fixed tem offsetParent null mesmo aparecendo, então
// medimos a caixa e lemos display/visibility (ancestral escondido zera a caixa).
export function isVisible(node, view = globalThis) {
  if (!node || typeof node.getBoundingClientRect !== 'function') return false;
  const rect = node.getBoundingClientRect();
  if (!(rect.width > 0 && rect.height > 0)) return false;
  const style = typeof view.getComputedStyle === 'function' ? view.getComputedStyle(node) : null;
  if (!style) return true;
  return style.display !== 'none' && style.visibility !== 'hidden' && style.visibility !== 'collapse';
}

export function focusables(el, view = globalThis) {
  if (!el || typeof el.querySelectorAll !== 'function') return [];
  return [...el.querySelectorAll(FOCUSABLE)].filter((node) => isVisible(node, view));
}

// Tab e Shift+Tab cíclicos dentro do diálogo. true quando o foco foi movido.
export function trapTab(el, event, view = globalThis) {
  if (event.key !== 'Tab') return false;
  const list = focusables(el, view);
  if (!list.length) return false;
  const first = list[0], last = list[list.length - 1];
  const active = view.document ? view.document.activeElement : null;
  if (event.shiftKey && active === first) { event.preventDefault(); last.focus(); return true; }
  if (!event.shiftKey && active === last) { event.preventDefault(); first.focus(); return true; }
  return false;
}
