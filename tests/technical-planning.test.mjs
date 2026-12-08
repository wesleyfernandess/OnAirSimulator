// Testes do módulo puro de planejamento técnico (planta/visita/materiais/cabos).
// Positivos usam a bancada de referência da Fase 1; negativos cobrem cabo longo,
// local sem tomada e material fora do catálogo oficial.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CABLE_LIMITS, FLOOR, VENUE_ZONES, PLANNING_STRINGS,
  tx, t, distanceBetween, deriveMeasurements, venueLimits, cableLimitsFor,
  floorPlan, technicalVisit, validateVisit, materialList, cableList, planSummary
} from '../src/data/technical-planning.js';
import { CATALOG } from '../src/data/equipment.js';
import { PORTS } from '../src/data/ports.js';
import { referenceF1 } from '../src/data/solutions.js';

const bench = () => referenceF1();
const codes = (r) => r.warnings.map((w) => w.code);

test('planta 2D é só dados puros: 11 zonas, piso em metros e distância finita', () => {
  assert.equal(VENUE_ZONES.length, 11);
  assert.deepEqual(FLOOR, { width: 60, depth: 42 });
  assert.equal(distanceBetween({ x: 0, y: 0 }, { x: 3, y: 4 }), 5);
  assert.equal(distanceBetween({ x: 'x' }, { y: 2 }), null);
  const plan = floorPlan(bench(), { seed: 1 });
  assert.equal(plan.placements.length, bench().devices.length);
  assert.ok(plan.placements.every((p) => VENUE_ZONES.some((z) => z.id === p.zoneId)));
});

test('limites pedagógicos da homologação e override declarado', () => {
  assert.deepEqual({ ...CABLE_LIMITS }, { hdmi: 10, sdi: 100, fiber: 2000, rj45: 100, xlr: 100, p10: 30 });
  assert.equal(venueLimits('f1-forum').hdmi, 10);
  assert.equal(venueLimits({ id: 'x', cableLimits: { hdmi: 5 } }).hdmi, 5);
  assert.equal(venueLimits({ id: 'x', venueLimits: { sdi: 50 } }).sdi, 50);
  assert.equal(cableLimitsFor({ measurements: { hdmiMax: 7 } }).hdmi, 7);
  assert.equal(cableLimitsFor({ visit: { minSdiDistance: 6 } }).hdmi, 6);
  assert.equal(cableLimitsFor({ limits: { xlr: 12 } }).xlr, 12);
});

test('medições derivadas do briefing F1 (sem inventar distância comercial)', () => {
  const m = deriveMeasurements('f1-forum', 1);
  assert.equal(m.outlets, 3);
  assert.equal(m.internet, 'cabeada');
  assert.equal(m.hdmiMax, 10);
  assert.equal(m.maxDistance, 25);
});

test('visita técnica: 9 pontos, respostas e opções em pt/en/es', () => {
  const pt = technicalVisit('f1-forum', { seed: 1 });
  const en = technicalVisit('f1-forum', { seed: 1, locale: 'en' });
  const es = technicalVisit('f1-forum', { seed: 1, locale: 'es' });
  assert.equal(pt.points.length, 9);
  assert.ok(pt.points.every((p) => p.options.some((o) => o.id === p.correct)));
  assert.ok(pt.points.every((p) => p.title && p.prompt && p.category));
  assert.equal(en.points[0].title, 'Available outlets');
  assert.equal(es.points[0].title, 'Tomas disponibles');
  for (const key of Object.keys(PLANNING_STRINGS)) {
    assert.ok(tx(PLANNING_STRINGS[key], 'pt') && t(key, {}, 'en') && t(key, {}, 'es'));
  }
});

test('visita técnica validada com 9/9 gera restrições utilizáveis', () => {
  const visit = technicalVisit('f1-forum', { seed: 1 });
  const answers = Object.fromEntries(visit.points.map((p) => [p.id, p.correct]));
  const r = validateVisit(answers, 'f1-forum', { seed: 1, locale: 'pt' });
  assert.equal(r.ok, true);
  assert.equal(r.score, 1);
  assert.equal(r.correct.length, 9);
  assert.equal(r.wrong.length, 0);
  assert.equal(r.constraints.outlets, 3);
  assert.equal(r.constraints.internet, 'cabeada');
  assert.equal(r.constraints.requiresBackupPower, true);
  assert.match(r.messages[0], /9\/9/);
});

test('positivo: bancada de referência F1 vira material e cabo reais', () => {
  const b = bench();
  const materials = materialList(b, CATALOG);
  const cables = cableList(b, CATALOG);
  assert.equal(materials.length, b.devices.length);
  assert.equal(cables.length, b.cables.length);
  assert.ok(materials.every((m) => m.source === 'bench' && m.uid && m.type));
  assert.ok(materials.every((m) => !m.missing));
  assert.ok(cables.every((c) => c.from && c.to && c.source === 'bench'));
  assert.deepEqual(new Set(cables.map((c) => c.id)), new Set(b.cables.map((c) => c.id)));
  assert.equal(cables.find((c) => c.type === 'hdmi').cost, PORTS.hdmi.cost);
  const gear = materials.reduce((s, m) => s + m.price, 0);
  assert.ok(gear > 0);
  const summary = planSummary(b, { phase: 'f1-forum', catalog: CATALOG });
  assert.equal(summary.ok, true);
  assert.deepEqual(codes(summary), []);
  assert.equal(summary.totals.items, b.devices.length);
  assert.equal(summary.totals.cables, b.cables.length);
  assert.ok(summary.totals.total > 0);
  assert.equal(summary.labels.materials, 'Lista de materiais');
});

test('negativo: cabo acima do limite pedagógico', () => {
  const b = { devices: bench().devices, cables: [{ id: 'longo', type: 'hdmi',
    from: { uid: 'cam-fixa#8', port: 'out-hdmi-1' },
    to: { uid: 'interface#16', port: 'in-hdmi-1' } }] };
  const cables = cableList(b, CATALOG, { lengths: { longo: 25 } });
  assert.equal(cables[0].length, 25);
  assert.equal(cables[0].estimated, false);
  assert.equal(cables[0].limit, CABLE_LIMITS.hdmi);
  assert.equal(cables[0].over, true);
  const summary = planSummary(b, { phase: 'f1-forum', lengths: { longo: 25 } });
  assert.ok(codes(summary).includes('cable-over-limit'));
  assert.equal(summary.ok, false);
  assert.equal(summary.totals.overLimit, 1);
  assert.match(summary.warnings.find((w) => w.code === 'cable-over-limit').message, /25 m/);
});

test('negativo: venue sem tomada declarada', () => {
  const b = { devices: [{ uid: 'cam#1', type: 'cam-fixa', x: 1, y: 1 }], cables: [] };
  const venue = { zones: [{ id: 'energia', outlets: 0 }], measurements: { outlets: 0 } };
  const summary = planSummary(b, { phase: 'f1-forum', venue });
  assert.ok(codes(summary).includes('venue-without-outlet'));
  assert.equal(summary.ok, false);
  const en = planSummary(b, { phase: 'f1-forum', venue, locale: 'en' });
  assert.match(en.warnings.find((w) => w.code === 'venue-without-outlet').message, /no available outlets/);
});

test('negativo: material ausente no catálogo oficial', () => {
  const b = { devices: [{ uid: 'fantasma#1', type: 'equipamento-inexistente', x: 1, y: 1 }], cables: [] };
  const materials = materialList(b, CATALOG);
  assert.equal(materials[0].missing, true);
  assert.equal(materials[0].price, 0);
  const summary = planSummary(b, { phase: 'custom' });
  assert.ok(codes(summary).includes('missing-material'));
  assert.equal(summary.totals.missing, 1);
  assert.equal(summary.ok, false);
});

test('visita incompleta é info, não inventa Material e mantém bancada intacta', () => {
  const b = bench();
  const before = JSON.stringify(b);
  const summary = planSummary(b, { phase: 'f1-forum', answers: { energia: '0', cameras: '4' } });
  assert.equal(JSON.stringify(b), before);
  assert.equal(summary.visit.ok, false);
  assert.equal(summary.visit.total, 9);
  assert.ok(summary.visit.constraints.cameraDistanceBonus > 0);
  assert.ok(codes(summary).includes('visit-incomplete'));
  assert.equal(summary.warnings.find((w) => w.code === 'visit-incomplete').severity, 'info');
});
