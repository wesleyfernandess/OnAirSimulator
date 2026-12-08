// Testes do painel contextual de planejamento técnico: registro no hub, derivação
// da bancada atual, planta SVG e presença das chaves i18n em pt/en/es.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { STRINGS } from '../src/i18n/strings.js';
import { BRIEFINGS } from '../src/data/briefings.js';
import { referenceF1 } from '../src/data/solutions.js';
import {
  MODULE_ID, PANEL_ID, currentPhaseId, currentBench, buildPlan, floorSvg,
  moduleDefinition, openPlanning, closePlanning
} from '../src/ui/planning-panel.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(resolve(root, p), 'utf8');

function store(seedBench = true) {
  const map = new Map();
  if (seedBench) {
    map.set('onair-fase-atual', 'f1-forum');
    map.set('onair-bancada-f1-forum', JSON.stringify({
      state: { ...referenceF1(), seq: 30, mistakes: 0, mistakeLog: [] }, seen: true, difficulty: 'padrao'
    }));
  }
  return { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, String(v)), removeItem: (k) => map.delete(k) };
}

test('módulo se registra no hub com id planning e sem launcher próprio', () => {
  const registry = globalThis.onairFormationModules;
  assert.ok(Array.isArray(registry));
  const found = registry.filter((m) => m && m.id === MODULE_ID);
  assert.equal(found.length, 1);
  assert.equal(typeof found[0].open, 'function');
  assert.equal(typeof found[0].label, 'function');
  assert.equal(typeof found[0].desc, 'function');
  assert.equal(found[0].launcher, undefined);
  assert.equal(found[0].button, undefined);
  const def = moduleDefinition();
  assert.equal(def.id, 'planning');
  assert.equal(typeof openPlanning, 'function');
  assert.equal(typeof closePlanning, 'function');
  const src = read('src/ui/planning-panel.js');
  assert.ok(!src.includes('bPlanning'));
  assert.ok(!src.includes("from './formation-hub.js'"));
  assert.ok(!src.includes("import './formation-hub.js'"));
});

test('app.js recebe o import apenas na âncora estável do fim do arquivo', () => {
  const src = read('src/ui/app.js');
  const anchor = 'else if (!seen) openBrief();';
  assert.ok(src.includes(anchor));
  assert.equal(src.split("import './planning-panel.js';").length - 1, 1);
  assert.match(src, new RegExp(anchor.replace(/[.*+?^${}()|[\]\\]/g, '\\assert.ok(src.includes(anchor + "\nimport './planning-panel.js';"));') + '\\r?\\nimport \'./planning-panel.js\';'));
});

test('bancada atual: fase salva, dispositivos e cabos oficiais', () => {
  const s = store();
  assert.equal(currentPhaseId(s), 'f1-forum');
  const bench = currentBench(s);
  assert.equal(bench.devices.length, referenceF1().devices.length);
  assert.equal(bench.cables.length, referenceF1().cables.length);
  const data = buildPlan(s, { seed: 1 });
  assert.equal(data.phase, 'f1-forum');
  assert.equal(data.plan.zones.length, 11);
  assert.deepEqual(data.plan.floor, { width: 60, depth: 42 });
  assert.equal(data.plan.placements.length, bench.devices.length);
  assert.equal(data.summary.materials.length, bench.devices.length);
  assert.equal(data.summary.cables.length, bench.cables.length);
  assert.ok(data.summary.totals.total > 0);
  assert.equal(data.visit.points.length, 9);
  assert.ok(data.summary.materials.every((m) => !m.missing));
});

test('sem bancada salva, derivation usa o venue da fase (não inventa equipamento)', () => {
  const s = store(false);
  assert.equal(BRIEFINGS.find((b) => b.id === currentPhaseId(s)).id, BRIEFINGS[0].id);
  const bench = currentBench(s);
  assert.ok(bench.devices.length >= 1);
  assert.ok(bench.devices.every((d) => d.type && d.uid));
  assert.deepEqual(bench.cables, []);
  const data = buildPlan(s);
  assert.equal(data.summary.materials.length, bench.devices.length);
});

test('planta SVG traz zonas, dispositivos e cabos com dados de teste', () => {
  const data = buildPlan(store(), { seed: 1 });
  const svg = floorSvg(data.plan, { locale: 'pt' });
  assert.ok(svg.startsWith('<svg'));
  assert.ok(svg.includes('data-testid="planning-floorplan"'));
  assert.ok(svg.includes('viewBox="0 0 600 420"'));
  assert.ok(svg.includes('data-zone="palco"'));
  assert.ok(svg.includes('data-device='));
  assert.ok(svg.includes('data-cable='));
  assert.ok(svg.includes('class="pl-wire'));
  assert.ok(!svg.includes('<script'));
  assert.equal((svg.match(/data-zone=/g) || []).length, 11);
});

test('planta SVG escapa nomes e atributos vindos da bancada', () => {
  const svg = floorSvg({
    floor: { width: 60, depth: 42 },
    zones: [{ id: 'z<script>', name: '<b>palco</b>', x: 0, y: 0, w: 1, h: 1 }],
    placements: [{ uid: 'a"onload', x: 1, y: 1, type: 'x' }],
    cables: []
  });
  assert.ok(!svg.includes('<script'));
  assert.ok(!svg.includes('<b>'));
  assert.ok(svg.includes('&lt;script&gt;'));
  assert.ok(svg.includes('&lt;b&gt;palco&lt;/b&gt;'));
  assert.ok(svg.includes('&quot;onload'));
});

test('chaves i18n novas existem em pt/en/es, após sim.say.5', () => {
  const keys = [
    'planning.label', 'planning.desc', 'planning.title', 'planning.close', 'planning.intro',
    'planning.floor', 'planning.visit', 'planning.materials', 'planning.cables', 'planning.notes',
    'planning.expected', 'planning.check', 'planning.score', 'planning.visitCount', 'planning.empty',
    'planning.estimated', 'planning.noWarnings', 'planning.totals', 'planning.price',
    'planning.length', 'planning.limit', 'planning.unknown', 'planning.answer'
  ];
  for (const key of keys) {
    const e = STRINGS[key];
    assert.ok(e, `falta chave ${key}`);
    for (const lang of ['pt', 'en', 'es']) assert.ok(e[lang] && e[lang] !== key, `${key}.${lang} vazio`);
  }
  const src = read('src/i18n/strings.js');
  assert.ok(src.indexOf("'planning.label'") > 0);
  assert.ok(src.includes('{n} de {total}') && src.includes('{n} of {total}'));
});

test('sem erro ao importar em Node (sem DOM): exports e globals disponíveis', () => {
  assert.equal(globalThis.onairPlanningPanel.open, openPlanning);
  assert.equal(globalThis.onairPlanningPanel.floorSvg, floorSvg);
  assert.equal(globalThis.onairPlanningPanel.module().id, PANEL_ID.replace('Panel', ''));
  assert.deepEqual(globalThis.onairPlanningPanel.summary(), null);
});
