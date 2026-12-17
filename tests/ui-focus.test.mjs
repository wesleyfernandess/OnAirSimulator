import { test } from 'node:test';
import assert from 'node:assert/strict';
import { focusables, trapTab } from '../src/ui/focus.js';

// DOM mínimo: cada "nó" tem caixa, estilo calculado e foco; a view faz o papel
// de document/getComputedStyle para o módulo puro rodar sem navegador.
function setup(specs) {
  const view = { document: { activeElement: null }, getComputedStyle: (n) => n.style };
  const nodes = specs.map((s) => ({
    name: s.name,
    style: { display: s.display || 'block', visibility: s.visibility || 'visible' },
    offsetParent: s.fixed ? null : {},
    getBoundingClientRect: () => ({ left: 0, top: 0, width: s.width ?? 120, height: s.height ?? 24 }),
    focus() { view.document.activeElement = this; }
  }));
  const el = { querySelectorAll: () => nodes };
  return { view, el, byName: (n) => nodes.find((x) => x.name === n) };
}
const tab = (shiftKey = false) => ({ key: 'Tab', shiftKey, prevented: false, preventDefault() { this.prevented = true; } });

test('focus trap: botão position:fixed visível entra na lista; escondido fica de fora', () => {
  const { view, el } = setup([
    { name: 'primeiro' },
    { name: 'fixo', fixed: true },
    { name: 'display-none', display: 'none' },
    { name: 'invisivel', visibility: 'hidden' },
    { name: 'sem-caixa', width: 0, height: 0 },
    { name: 'ultimo' }
  ]);
  assert.deepEqual(focusables(el, view).map((n) => n.name), ['primeiro', 'fixo', 'ultimo']);
});

test('focus trap: Tab no último e Shift+Tab no primeiro dão a volta', () => {
  const { view, el, byName } = setup([{ name: 'a' }, { name: 'fixo', fixed: true }, { name: 'z' }]);

  view.document.activeElement = byName('z');
  const t1 = tab();
  assert.equal(trapTab(el, t1, view), true);
  assert.equal(t1.prevented, true);
  assert.equal(view.document.activeElement.name, 'a');

  view.document.activeElement = byName('a');
  const t2 = tab(true);
  assert.equal(trapTab(el, t2, view), true);
  assert.equal(t2.prevented, true);
  assert.equal(view.document.activeElement.name, 'z');

  view.document.activeElement = byName('fixo');
  const t3 = tab();
  assert.equal(trapTab(el, t3, view), false);
  assert.equal(t3.prevented, false);
  assert.equal(view.document.activeElement.name, 'fixo');
});
