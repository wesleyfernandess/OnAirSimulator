// MOD-06 — painel visual de sinal: contrato puro, estados reais e renderização.
// Executar: node --test tests/signal-monitor.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CATALOG } from '../src/data/equipment.js';
import { referenceF1, referenceF2 } from '../src/data/solutions.js';
import { BRIEFINGS } from '../src/data/briefings.js';
import { computeActive, onAir, liveCables } from '../src/engine/graph.js';
import {
  SIGNAL_MONITOR_CONTRACT, SIGNAL_STATUS, SOURCE_ROLES,
  buildSignalViewModel, renderSignalMonitor, mountSignalMonitor
} from '../src/ui/signal-monitor.js';

const ROOT = new URL('..', import.meta.url);
const JS = readFileSync(new URL('src/ui/signal-monitor.js', ROOT), 'utf8');
const CSS = readFileSync(new URL('src/ui/signal-monitor.css', ROOT), 'utf8');
const PHASE1 = BRIEFINGS.find((b) => b.id === 'f1-forum');

const copy = (value) => JSON.parse(JSON.stringify(value));
const uidOf = (state, type) => state.devices.find((d) => d.type === type)?.uid;
const view = (state, phase = PHASE1, options) => buildSignalViewModel(CATALOG, state, phase, options);

function fakeDocument() {
  const make = (tag, ns = null) => ({
    tag, ns, className: '', textContent: '', attrs: {}, children: [],
    setAttribute(key, value) { this.attrs[key] = String(value); },
    getAttribute(key) { return this.attrs[key] ?? null; },
    appendChild(child) { this.children.push(child); return child; },
    get firstElementChild() { return this.children[0] || null; }
  });
  return {
    createElement: (tag) => make(tag),
    createElementNS: (ns, tag) => make(tag, ns),
    head: { appendChild() {} }
  };
}

function fakeHost() {
  return {
    dataset: {}, children: [],
    replaceChildren() { this.children = []; },
    appendChild(child) { this.children.push(child); return child; },
    get firstElementChild() { return this.children[0] || null; }
  };
}

const all = (node) => [node, ...(node.children || []).flatMap(all)];
const pick = (node, fn) => all(node).find(fn);
const texts = (node) => all(node).map((n) => n.textContent).filter(Boolean);
const svgNodes = (node) => all(node).filter((n) => n.ns === 'http://www.w3.org/2000/svg');

test('01 · contrato público e importação sem efeito colateral no DOM', () => {
  assert.equal(SIGNAL_MONITOR_CONTRACT, 'onair.signal.monitor/1');
  assert.equal(typeof buildSignalViewModel, 'function');
  assert.equal(typeof renderSignalMonitor, 'function');
  assert.equal(typeof mountSignalMonitor, 'function');
  assert.ok(SOURCE_ROLES.includes('camera') && SOURCE_ROLES.includes('mic'));
  assert.doesNotMatch(JS, /\b(document|window)\.(createElement|getElementById|body|head)\s*=/);
  assert.doesNotMatch(JS, /\bfrom ['"]\.\.\/ui\/(app|extras)\.js['"]/);
  assert.doesNotMatch(JS, /index\.html/);
});

test('02 · montagem válida da fase 1: sinal no ar, sem problema e energia completa', () => {
  const state = referenceF1();
  const vm = view(state);
  assert.equal(vm.status, SIGNAL_STATUS.LIVE);
  assert.equal(vm.badge, 'NO AR');
  assert.equal(vm.problem, null);
  assert.equal(vm.power.active, state.devices.length);
  assert.equal(vm.power.missing, 0);
  assert.ok(vm.counts.sourcesLive > 0 && vm.counts.cablesLive > 0);
  assert.ok(vm.sources.some((s) => s.live && /Câmera/.test(s.name)));
  assert.match(vm.summary, /fonte\(s\) no ar/);
});

test('03 · pureza: mesmo estado devolve o mesmo viewmodel e não muta a entrada', () => {
  const state = referenceF1();
  const before = JSON.stringify(state);
  const first = view(state, PHASE1);
  const second = view(state, PHASE1);
  assert.deepEqual(first, second);
  assert.equal(JSON.stringify(state), before);
  assert.notEqual(first.sources, second.sources);
});

test('04 · sem energia: tomadas desligadas viram SEM ENERGIA e apontam findProblem', () => {
  const state = referenceF1();
  state.cables = state.cables.filter((c) => c.type !== 'ac');
  const vm = view(state);
  assert.equal(vm.status, SIGNAL_STATUS.NO_POWER);
  assert.equal(vm.badge, 'SEM ENERGIA');
  // Tripé, microfone com fio e operador não exigem energia e continuam ativos.
  assert.ok(vm.power.active < state.devices.length);
  assert.ok(vm.power.missing > 0);
  assert.equal(vm.counts.sourcesOn, 3);
  assert.equal(vm.problem?.kind, 'inactive');
  assert.equal(vm.problem?.label, 'SEM ENERGIA');
  assert.match(vm.summary, /sem energia/);
});

test('05 · sem sinal: energia ok, mas cabo de internet removido', () => {
  const state = referenceF1();
  state.cables = state.cables.filter((c) => c.type !== 'rj45');
  const vm = view(state);
  assert.equal(vm.status, SIGNAL_STATUS.NO_SIGNAL);
  assert.equal(vm.badge, 'SEM SINAL');
  assert.ok(vm.power.active > 0);
  assert.equal(vm.problem?.kind, 'signal');
  assert.equal(vm.counts.cablesLive, 0);
});

test('06 · problema de tipo missing: requisito sem equipamento na bancada', () => {
  const state = referenceF2();
  const phase = { id: 'qa-encoder', requirements: [{ check: { type: 'count', role: 'encoder', min: 1 }, label: 'Encoder' }] };
  const vm = view(state, phase);
  assert.equal(vm.status, SIGNAL_STATUS.LIVE);
  assert.equal(vm.problem?.kind, 'missing');
  assert.equal(vm.problem?.label, 'FALTA EQUIPAMENTO');
  assert.match(vm.problem.msg, /Encoder/);
});

test('07 · barramentos PGM/PVW só aparecem quando declarados em state.routes', () => {
  const state = referenceF1();
  const mixer = state.devices.find((d) => CATALOG[d.type].roles.includes('mixer'));
  const capture = state.devices.find((d) => d.type === 'cap-sdi');
  const nb = state.devices.find((d) => d.type === 'notebook');
  assert.deepEqual(view(state).buses.map((b) => b.declared), [false, false]);
  // Rota declarada válida: a saída PCIe da captura alimenta a entrada do corte.
  state.routes = {
    [mixer.uid]: {
      program: { uid: capture.uid, port: 'out-pcie-1' },
      preview: { uid: nb.uid, port: 'out-hdmi-1' }
    }
  };
  const vm = view(state);
  assert.deepEqual(vm.buses.map((b) => b.declared), [true, true]);
  assert.deepEqual(vm.buses.map((b) => b.name), ['PGM', 'PVW']);
  assert.equal(vm.buses[0].ref.uid, capture.uid);
  assert.equal(vm.buses[0].label, CATALOG[capture.type].name);
  assert.equal(vm.buses[1].ref.uid, nb.uid);
  assert.equal(vm.buses[0].live, true);
});

test('08 · render é acessível, leve e não cria canvas/iframe', () => {
  const root = renderSignalMonitor(fakeHost(), view(referenceF1()), { document: fakeDocument() });
  assert.equal(root.tag, 'section');
  assert.equal(root.className, 'sm-monitor');
  assert.equal(root.attrs['data-status'], SIGNAL_STATUS.LIVE);
  assert.match(root.attrs['aria-label'], /Monitor de sinal: NO AR/);
  assert.equal(root.attrs.role, 'group');
  assert.ok(pick(root, (n) => n.className === 'sm-monitor__sources')?.attrs['aria-label']);
  assert.ok(pick(root, (n) => n.className === 'sm-monitor__legend')?.attrs['aria-label']);
  assert.ok(svgNodes(root).length > 0);
  assert.ok(!all(root).some((n) => ['canvas', 'iframe', 'script'].includes(n.tag)));
  const codeOnly = JS.split('\n').filter((line) => !line.trim().startsWith('//')).join('\n');
  assert.doesNotMatch(codeOnly, /innerHTML/);
});

test('09 · render mostra legenda, fontes com aria-label e problema com aria-live', () => {
  const state = referenceF1();
  state.cables = state.cables.filter((c) => c.type !== 'ac');
  const root = renderSignalMonitor(fakeHost(), view(state), { document: fakeDocument() });
  assert.equal(root.attrs['data-status'], 'no-power');
  assert.ok(texts(root).some((t) => t.includes('SEM ENERGIA')));
  const problem = pick(root, (n) => n.className?.includes('sm-monitor__problem'));
  assert.equal(problem.attrs.role, 'status');
  assert.equal(problem.attrs['aria-live'], 'polite');
  assert.ok(problem.attrs['data-problem-kind']);
  const sources = pick(root, (n) => n.className === 'sm-monitor__sources').children;
  assert.ok(sources.length > 0 && sources.every((s) => s.attrs['aria-label']));
  assert.equal(pick(root, (n) => n.className === 'sm-monitor__legend').children.length, 4);
});

test('10 · cabos: liveCables do motor aparecem como live e os demais são classificados', () => {
  const state = referenceF1();
  const vm = view(state);
  const expected = new Set(liveCables(state, onAir(CATALOG, state, computeActive(CATALOG, state))).map((c) => c.id));
  assert.deepEqual(new Set(vm.cables.filter((c) => c.live).map((c) => c.id)), expected);
  assert.ok(vm.cables.every((c) => c.live ? c.energized : true));
  assert.ok(vm.cables.some((c) => c.energized && !c.live)); // sinal andando, mas não no ar
  const root = renderSignalMonitor(fakeHost(), vm, { document: fakeDocument() });
  assert.ok(pick(root, (n) => n.className === 'sm-monitor__cables').children.length > 0);
});

test('11 · modo compacto esconde listas auxiliares e aceita host.dataset.compact', () => {
  const host = fakeHost();
  const handle = mountSignalMonitor({
    doc: fakeDocument(), host, catalog: CATALOG,
    getState: referenceF1, getPhase: () => PHASE1, compact: true
  });
  assert.match(handle.element.className, /sm-monitor--compact/);
  assert.equal(pick(handle.element, (n) => n.className === 'sm-monitor__cables'), undefined);
  assert.equal(pick(handle.element, (n) => n.className === 'sm-monitor__legend'), undefined);
  assert.equal(pick(handle.element, (n) => n.className === 'sm-monitor__sources')?.children.length > 0, true);
  const other = fakeHost();
  other.dataset.compact = 'true';
  const handle2 = mountSignalMonitor({
    doc: fakeDocument(), host: other, catalog: CATALOG, getState: referenceF1
  });
  assert.match(handle2.element.className, /sm-monitor--compact/);
});

test('12 · montagem inválida não lança: host/doc ausentes e estado malformado', () => {
  assert.equal(mountSignalMonitor({ host: null, doc: fakeDocument() }), null);
  assert.equal(mountSignalMonitor({ host: fakeHost(), doc: null }), null);
  assert.equal(mountSignalMonitor({ host: fakeHost(), doc: {} }), null);
  const vm = buildSignalViewModel(null, null, null);
  assert.equal(vm.status, SIGNAL_STATUS.EMPTY);
  assert.equal(vm.badge, 'BANCADA VAZIA');
  assert.deepEqual(vm.sources, []);
  assert.equal(vm.problem, null);
  const broken = { devices: [{ uid: 'x', type: 'inexistente' }], cables: [{ id: 'a', from: null, to: null, type: '??' }] };
  const vm2 = buildSignalViewModel({}, broken, { requirements: [] });
  assert.equal(typeof vm2.status, 'string');
  assert.equal(typeof vm2.summary, 'string');
});

test('13 · update relê getState/getPhase e redesenha sem duplicar o painel', () => {
  const state = referenceF1();
  let phase = PHASE1;
  const host = fakeHost();
  const handle = mountSignalMonitor({
    doc: fakeDocument(), host, catalog: CATALOG, getState: () => state, getPhase: () => phase
  });
  assert.equal(handle.view.status, SIGNAL_STATUS.LIVE);
  state.cables = state.cables.filter((c) => c.type !== 'ac');
  phase = { requirements: [{ check: { type: 'count', role: 'encoder', min: 1 } }] };
  handle.update();
  assert.equal(handle.view.status, SIGNAL_STATUS.NO_POWER);
  assert.equal(host.children.length, 1);
  assert.equal(handle.element.attrs['data-status'], 'no-power');
  state.routes = { [uidOf(referenceF1(), 'pc')]: { program: { uid: 'cam-fixa#8', port: 'out-sdi-1' } } };
  handle.render(buildSignalViewModel(CATALOG, state, phase));
  assert.equal(host.children.length, 1);
});

test('14 · fontes são só produtoras de programa; nomes e papéis vêm do catálogo', () => {
  const state = referenceF1();
  const vm = view(state);
  assert.ok(vm.sources.every((s) => !/internete|tomada|régua|tripé|operador/i.test(s.name)));
  assert.ok(vm.sources.every((s) => s.role && s.name));
  assert.ok(vm.sources.some((s) => s.role === 'MIC' || s.role.includes('MIC')));
  const special = buildSignalViewModel(CATALOG, {
    devices: [{ uid: 'u1', type: 'cam-fixa' }], cables: [{ id: 'c1', from: { uid: 'u1', port: 'out-sdi-1' }, to: { uid: 'x', port: 'in-sdi-1' }, type: 'sdi' }]
  }, { requirements: [] });
  assert.deepEqual(special.sources.map((s) => s.uid), ['u1']);
});

test('15 · phase ausente ou vazia não impede a leitura do estado', () => {
  const state = referenceF1();
  const vm = buildSignalViewModel(CATALOG, state, undefined);
  assert.equal(vm.status, SIGNAL_STATUS.LIVE);
  assert.equal(vm.problem, null);
  const bad = buildSignalViewModel(CATALOG, state, 'f1-forum');
  assert.equal(bad.problem, null);
});

test('16 · CSS isolado com responsividade mobile 390 e modo compacto', () => {
  assert.match(CSS, /\.sm-monitor\s*\{/);
  assert.match(CSS, /@media\s*\(max-width:\s*480px\)/);
  assert.match(CSS, /\.sm-monitor--compact/);
  assert.match(CSS, /box-sizing:\s*border-box/);
  assert.match(CSS, /overflow-wrap:\s*anywhere/);
  assert.ok(!/position:\s*fixed/.test(CSS), 'painel não toma a tela inteira');
});

test('17 · integração com briefing real da fase 1', () => {
  const state = referenceF1();
  const vm = view(state, PHASE1);
  assert.equal(vm.status, SIGNAL_STATUS.LIVE);
  assert.equal(vm.problem, null);
  assert.ok(vm.counts.sources >= 5);
  assert.equal(vm.power.overloaded, false);
});

test('18 · destroy limpa o host e mantém o contrato de montagem', () => {
  const host = fakeHost();
  const handle = mountSignalMonitor({
    doc: fakeDocument(), host, catalog: CATALOG, getState: referenceF1, getPhase: () => PHASE1
  });
  assert.equal(handle.contract, SIGNAL_MONITOR_CONTRACT);
  assert.ok(host.children.length === 1);
  handle.destroy();
  assert.equal(host.children.length, 0);
  assert.equal(handle.view, null);
});
