// Planejamento P2: planta 2D, visita técnica, documentação, presets e comparador.
// Testes puros (node:test), sem DOM e sem depender de UI integrada.
import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  VENUE_ZONES, buildVenue, venueFromBench, distanceBetween, cableLengths, powerZones,
  venueProblems, technicalVisit, validateVisit, applyVisit,
  exportDiagram, exportBom, exportCableList, exportPortMap, exportChecklist, exportContingency
} from '../src/data/venues.js';
import {
  EXAMPLE_PRESETS, PRESET_VERSION, validatePreset, savePreset, loadPreset, duplicatePreset,
  renamePreset, favoritePreset, exportPreset, importPreset, applyPresetGroups, listPresets
} from '../src/data/presets.js';
import { compareSolutions, comparisonHtml, mountComparator } from '../src/ui/comparator.js';
import { mountPlan } from '../src/ui/plan.js';
import { CATALOG } from '../src/data/equipment.js';

const memoryStorage = () => {
  const data = new Map();
  return {
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => data.set(k, String(v)),
    removeItem: (k) => data.delete(k)
  };
};
const bench = (devices, cables = []) => ({ devices, cables });
const placed = (uid, type, zoneId, x, y) => ({ uid, type, zoneId, x, y });

test('planta: onze zonas físicas com os nomes pedidos', () => {
  assert.equal(VENUE_ZONES.length, 11);
  const ids = VENUE_ZONES.map((z) => z.id);
  for (const id of ['palco', 'house-mix', 'plateia', 'backstage', 'controle', 'racks',
    'cameras', 'energia', 'internet', 'teloes', 'iluminacao']) assert.ok(ids.includes(id), id);
  assert.equal(new Set(ids).size, 11);
  assert.ok(VENUE_ZONES.every((z) => z.name && z.w > 0 && z.h > 0));
});

test('planta: buildVenue é determinístico por fase e semente', () => {
  const a = buildVenue('f3-culto', 7), b = buildVenue('f3-culto', 7), c = buildVenue('f3-culto', 8);
  assert.deepEqual(a, b);
  assert.notDeepEqual(a, c);
  assert.equal(a.id, 'f3-culto');
  assert.ok(a.placements.length > 0);
});

test('planta: associa equipamentos pelo uid da bancada, sem inventário paralelo', () => {
  const b = bench([
    { uid: 'local-tomada', type: 'local-tomada', x: 0, y: 0 },
    { uid: 'cam-fixa#1', type: 'cam-fixa', x: 1840, y: 620 }
  ]);
  const venue = venueFromBench(b, 'f3-culto');
  assert.deepEqual(venue.placements.map((p) => p.uid), ['local-tomada', 'cam-fixa#1']);
  assert.equal(venue.placements.length, b.devices.length);
  assert.equal(venue.placements[1].type, 'cam-fixa');
  // x/y da bancada são pixels: a distância física vem da planta, não do card.
  assert.notEqual(venue.placements[1].x, 1840);
});

test('planta: distância euclidiana em metros e entradas inválidas', () => {
  assert.equal(distanceBetween({ x: 0, y: 0 }, { x: 3, y: 4 }), 5);
  assert.equal(distanceBetween({ x: 2, y: 2 }, { x: 2, y: 9 }), 7);
  assert.equal(distanceBetween(null, { x: 1, y: 1 }), 0);
});

test('planta: comprimento de cabo respeita o limite por tipo do catálogo', () => {
  const venue = {
    zones: [],
    placements: [placed('cam', 'cam-fixa', 'cameras', 0, 0), placed('mix', 'pc', 'house-mix', 20, 0)],
    cables: [
      { id: 'c1', type: 'hdmi', from: { uid: 'cam' }, to: { uid: 'mix' } },
      { id: 'c2', type: 'sdi', from: { uid: 'cam' }, to: { uid: 'mix' } }
    ]
  };
  const list = cableLengths(venue);
  assert.equal(list[0].length, 20);
  assert.equal(list[0].limit, 10);
  assert.equal(list[0].over, true);
  assert.equal(list[1].over, false);
});

test('planta: energia agrupa por zona sem inventar consumo', () => {
  const venue = {
    zones: [{ id: 'house-mix', name: 'House mix', outlets: 3 }, { id: 'palco', name: 'Palco', outlets: 4 }],
    placements: [
      placed('m1', 'monitor', 'house-mix', 1, 1), placed('m2', 'monitor', 'house-mix', 2, 1),
      placed('m3', 'monitor', 'house-mix', 3, 1), placed('m4', 'monitor', 'house-mix', 4, 1),
      placed('f1', 'fone', 'palco', 5, 1)
    ]
  };
  const zones = powerZones(venue, CATALOG);
  const mix = zones.find((z) => z.id === 'house-mix');
  const stage = zones.find((z) => z.id === 'palco');
  assert.equal(mix.devices.length, 4);
  assert.equal(mix.load, 240);
  assert.equal(mix.overloaded, true);
  assert.deepEqual(stage.unknown, ['f1']);
  assert.equal(stage.load, 0);
});

test('planta: problemas cobrem cabo longo, energia, ponta sem posição e internet', () => {
  const venue = {
    zones: [{ id: 'house-mix', name: 'House mix', outlets: 1 }],
    placements: [
      placed('cam', 'cam-fixa', 'house-mix', 0, 0), placed('p1', 'monitor', 'house-mix', 1, 0),
      placed('p2', 'monitor', 'house-mix', 2, 0), placed('p3', 'monitor', 'house-mix', 3, 0)
    ],
    cables: [
      { id: 'c1', type: 'hdmi', from: { uid: 'cam' }, to: { uid: 'mix-fantasma' } },
      { id: 'c2', type: 'hdmi', from: { uid: 'cam' }, to: { uid: 'p1' } }
    ]
  };
  const kinds = venueProblems(venue, CATALOG).map((p) => p.kind);
  assert.ok(kinds.includes('placement'));
  assert.ok(kinds.includes('power'));
  assert.ok(kinds.includes('internet'));
});

test('visita técnica: nove pontos obrigatórios e ordem determinística', () => {
  const v = technicalVisit('f3-culto', 11);
  const cats = v.points.map((p) => p.category);
  for (const c of ['energia', 'house mix', 'câmeras', 'distâncias', 'internet', 'espaço', 'passagem', 'riscos', 'contingência']) {
    assert.ok(cats.includes(c), c);
  }
  assert.deepEqual(v, technicalVisit('f3-culto', 11));
  assert.ok(v.points.every((p) => p.options.some((o) => o.id === p.correct)));
});

test('visita: respostas corretas viram restrições de montagem', () => {
  const phase = 'f3-culto';
  const visit = technicalVisit(phase, 3);
  const answers = {};
  for (const p of visit.points) answers[p.id] = p.correct;
  const result = validateVisit(answers, phase, { seed: 3 });
  assert.equal(result.ok, true);
  assert.equal(result.score, 1);
  assert.equal(result.constraints.outlets, visit.expected.outlets);
  assert.equal(result.constraints.cameraDistanceBonus, 0);
  assert.equal(result.constraints.requiresBackupPower, true);
});

test('visita: respostas erradas têm consequência (distância e tomadas) e são listadas', () => {
  const phase = 'f3-culto';
  const visit = technicalVisit(phase, 3);
  const answers = {};
  for (const p of visit.points) answers[p.id] = p.correct === 'zero' ? 'um' : 'zero';
  const result = validateVisit(answers, phase, { seed: 3 });
  assert.equal(result.ok, false);
  assert.ok(result.missed.length >= 8);
  assert.ok(result.constraints.cameraDistanceBonus > 0);
  assert.ok(result.constraints.outlets < visit.expected.outlets);
});

test('visita: consequência altera distância real e gera problema de cabo', () => {
  const phase = { id: 'teste', notes: ['São 3 câmeras a 25 m da house mix. são 3 tomadas.'], venue: [] };
  const visit = technicalVisit(phase, 5);
  const answers = {};
  for (const p of visit.points) answers[p.id] = p.correct;
  answers.cameras = String(Number(visit.points.find((p) => p.id === 'cameras').correct) + 1); // errado de propósito
  const result = validateVisit(answers, phase, { seed: 5 });
  const base = buildVenue(phase, 5);
  base.placements = [placed('cam', 'cam-fixa', 'cameras', 4, 17), placed('mix', 'pc', 'house-mix', 4, 36)];
  base.cables = [{ id: 'hdmi1', type: 'hdmi', from: { uid: 'cam' }, to: { uid: 'mix' } }];
  const before = cableLengths(base)[0].length;
  const afterApply = applyVisit(base, result.constraints);
  const after = cableLengths(afterApply)[0].length;
  assert.ok(after > before, `${after} > ${before}`);
  assert.ok(venueProblems(afterApply, CATALOG).some((p) => p.kind === 'length' || p.kind === 'restriction'));
  assert.equal(cableLengths(base)[0].length, before, 'applyVisit não muta a planta original');
});

test('documentação: SVG contém zonas, uids e escapa texto perigoso', () => {
  const venue = buildVenue('f3-culto', 1);
  venue.placements.push(placed('x"><script>alert(1)</script>', 'cam-fixa', 'cameras', 10, 17));
  const svg = exportDiagram(venue, bench([]), CATALOG);
  assert.ok(svg.startsWith('<?xml'));
  assert.ok(svg.includes('<svg'));
  assert.ok(svg.includes('data-zone="palco"'));
  assert.ok(svg.includes('data-uid='));
  assert.ok(!svg.includes('<script>'));
  assert.ok(svg.includes('&lt;script&gt;'));
});

test('documentação: BOM deriva da bancada e usa preços do catálogo', () => {
  const b = bench([{ uid: 'local-tomada#1', type: 'local-tomada' }, { uid: 'cam-fixa#2', type: 'cam-fixa' }]);
  const v = venueFromBench(b, 'f3-culto');
  const bom = JSON.parse(exportBom(v, b, CATALOG));
  assert.equal(bom.source, 'bancada');
  assert.equal(bom.items.length, 2);
  assert.equal(bom.items.find((i) => i.uid === 'cam-fixa#2').price, CATALOG['cam-fixa'].price);
  assert.equal(bom.totals.gears, 300);
});

test('documentação: lista de cabos em CSV com comprimento e status', () => {
  const v = {
    id: 'teste', zones: [], visit: null,
    placements: [placed('cam', 'cam-fixa', 'cameras', 0, 0), placed('mix', 'pc', 'house-mix', 20, 0)],
    cables: [{ id: 'c1', type: 'hdmi', from: { uid: 'cam', port: 'out-hdmi-1' }, to: { uid: 'mix', port: 'in-hdmi-1' } }]
  };
  const csv = exportCableList(v, bench([]), CATALOG);
  assert.ok(csv.startsWith('\uFEFFid;tipo;origem'));
  assert.ok(csv.includes('c1;HDMI;cam;out-hdmi-1;mix;in-hdmi-1;20;10;ACIMA DO LIMITE'));
});

test('documentação: mapa de portas e checklist refletem conexões reais', () => {
  const b = bench([
    { uid: 'cam#1', type: 'cam-fixa' },
    { uid: 'mix#1', type: 'pc' }
  ], [{ id: 'c1', type: 'sdi', from: { uid: 'cam#1', port: 'out-sdi-1' }, to: { uid: 'mix#1', port: 'in-pcie-1' } }]);
  const v = venueFromBench(b, 'f1-forum');
  const map = JSON.parse(exportPortMap(v, b, CATALOG));
  assert.equal(map.devices.length, 2);
  assert.equal(map.connections.length, 1);
  assert.ok(map.devices[0].ports.some((p) => p.usedBy === 'cabo'));
  const html = exportChecklist(v, b, CATALOG);
  assert.ok(html.includes('<section'));
  assert.ok(html.includes('<li'));
  assert.ok(html.includes('data-kind='));
});

test('documentação: contingência reflete visitas e reservas existentes', () => {
  const b = bench([{ uid: 'local-tomada#1', type: 'local-tomada' }]);
  const v = venueFromBench(b, 'f3-culto');
  v.visit = { requiresBackupPower: true, requiresBackupInternet: true, missed: [{ id: 'internet', category: 'internet' }] };
  const doc = JSON.parse(exportContingency(v, b, CATALOG));
  assert.equal(doc.kind, 'contingency');
  assert.ok(doc.actions.some((a) => a.id === 'backup-power'));
  assert.ok(doc.actions.some((a) => a.id === 'backup-internet'));
  assert.ok(doc.actions.some((a) => a.id === 'internet'));
});

test('presets: oito exemplos declarativos usam somente equipamentos do catálogo', () => {
  assert.equal(EXAMPLE_PRESETS.length, 8);
  for (const name of ['podcast', 'culto', 'show', 'futsal', 'telejornal', 'congresso', 'unidade-movel', 'rack']) {
    assert.ok(EXAMPLE_PRESETS.some((p) => p.id === `preset-${name}`), name);
  }
  for (const p of EXAMPLE_PRESETS) {
    const v = validatePreset(p);
    assert.equal(v.ok, true, `${p.id}: ${v.errors.join(' ')}`);
    assert.equal(v.preset.version, PRESET_VERSION);
  }
});

test('presets: salvar, carregar, duplicar, renomear e favoritar em storage isolado', () => {
  const storage = memoryStorage();
  const base = { ...EXAMPLE_PRESETS[0], id: 'preset-teste-salvar' };
  assert.equal(savePreset(base, { storage }).ok, true);
  assert.equal(loadPreset('preset-teste-salvar', { storage }).name, base.name);
  const dup = duplicatePreset('preset-teste-salvar', { storage });
  assert.equal(dup.ok, true);
  assert.equal(dup.preset.id, 'preset-teste-salvar-copia');
  const ren = renamePreset('preset-teste-salvar', 'Nome novo', { storage });
  assert.equal(ren.ok, true);
  assert.equal(loadPreset('preset-teste-salvar', { storage }).name, 'Nome novo');
  const fav = favoritePreset('preset-teste-salvar', { storage });
  assert.equal(fav.preset.favorite, true);
  assert.equal(listPresets({ storage }).length, 2);
});

test('presets: export/import com validação de schema e sem código arbitrário', () => {
  const storage = memoryStorage();
  const json = exportPreset(EXAMPLE_PRESETS[7]);
  const imported = importPreset(json, { storage });
  assert.equal(imported.ok, true);
  assert.equal(imported.preset.id, EXAMPLE_PRESETS[7].id);
  assert.equal(importPreset('{json quebrado', { storage }).ok, false);
  assert.equal(importPreset({ ...EXAMPLE_PRESETS[0], version: 99 }, { storage }).ok, false);
  assert.equal(importPreset({ ...EXAMPLE_PRESETS[0], onclick: 'alert(1)' }, { storage }).ok, false);
  assert.equal(importPreset({ ...EXAMPLE_PRESETS[0], name: 'x => eval(1)' }, { storage }).ok, false);
  assert.equal(importPreset({ ...EXAMPLE_PRESETS[0], groups: [{ type: 'inexistente', count: 1 }] }, { storage }).ok, false);
});

test('presets: aplicar grupos usa uids novos, não mexe nos cabos nem na entrada', () => {
  const b = bench([{ uid: 'cam-fixa#1', type: 'cam-fixa' }], [{ id: 'c1', type: 'hdmi' }]);
  const preset = { ...EXAMPLE_PRESETS[0], groups: [{ type: 'cam-fixa', count: 2 }, { type: 'monitor', count: 1 }] };
  const r = applyPresetGroups(preset, b);
  assert.equal(r.ok, true);
  assert.deepEqual(r.added, ['cam-fixa#2', 'cam-fixa#3', 'monitor#1']);
  assert.equal(r.bench.cables.length, 1);
  assert.equal(b.devices.length, 1);
  assert.equal(r.bench.devices[0].uid, 'cam-fixa#1');
});

test('comparador: métricas vêm do motor e não elegem o mais barato', () => {
  const cheap = bench([
    { uid: 'local-tomada#1', type: 'local-tomada', x: 0, y: 0 },
    { uid: 'cam#1', type: 'cam-fixa', x: 20, y: 0 },
    { uid: 'sw#1', type: 'switcher', x: 10, y: 0 }
  ], []);
  const robust = bench([
    { uid: 'local-tomada#1', type: 'local-tomada', x: 0, y: 0 },
    { uid: 'cam#1', type: 'cam-fixa', x: 20, y: 0 },
    { uid: 'sw#1', type: 'switcher', x: 10, y: 0 },
    { uid: 'nb#1', type: 'nobreak', x: 1, y: 1 },
    { uid: 'modem#1', type: 'modem-4g', x: 2, y: 1 },
    { uid: 'op#1', type: 'operador', x: 3, y: 1 }
  ], []);
  const r = compareSolutions({ name: 'Enxuta', ...cheap }, { name: 'Robusta', ...robust }, { catalog: CATALOG });
  assert.equal(r.a.name, 'Enxuta');
  assert.equal(r.b.name, 'Robusta');
  assert.ok(r.a.metrics.cost < r.b.metrics.cost);
  assert.ok(r.b.metrics.redundancy.score > r.a.metrics.redundancy.score);
  for (const k of ['cost', 'items', 'cables', 'capacity', 'freeInputs', 'consumption',
    'cableLength', 'redundancy', 'complexity', 'crew', 'requirements']) {
    assert.ok(k in r.a.metrics, k);
  }
  assert.ok(!('winner' in r));
  assert.ok(r.a.strengths.length && r.b.strengths.length);
  assert.ok(r.recommendation.includes('não é automaticamente'));
});

test('comparador: HTML lado a lado, escapado e com CSS mobile', () => {
  const r = compareSolutions({ name: '<img onerror=alert(1)>', devices: [], cables: [] }, { name: 'B', devices: [], cables: [] });
  const html = comparisonHtml(r);
  assert.ok(html.includes('ocmp-col'));
  assert.ok(html.includes('data-metric="cost"'));
  assert.ok(html.includes('data-metric="redundancy"'));
  assert.ok(html.includes('@media'));
  assert.ok(!html.includes('<img onerror'));
  assert.ok(html.includes('&lt;img'));
  assert.equal(typeof mountComparator, 'function');
});

test('comparador: duas soluções reais produzem métricas e diferenças computadas', async () => {
  const { REFERENCES } = await import('../src/data/solutions.js');
  const a = REFERENCES['f1-forum']();
  const b = { devices: a.devices.slice(0, 2), cables: a.cables.slice(0, 1) };
  const result = compareSolutions(a, b, { catalog: CATALOG, briefing: { requirements: [] } });
  assert.ok(result.a.metrics.items > result.b.metrics.items);
  assert.ok(result.b.metrics.devices < result.a.metrics.devices);
  assert.equal(typeof result.delta.cost, 'number');
  assert.ok(result.recommendation.length > 20);
  assert.match(comparisonHtml(result), /data-metric="cost"/);
});

test('UI: módulos de planejamento importam sem DOM e expõem montadores', () => {
  assert.equal(typeof mountPlan, 'function');
  assert.equal(typeof mountComparator, 'function');
  assert.doesNotThrow(() => mountPlan({ doc: null }));
  assert.doesNotThrow(() => mountComparator({ doc: null }));
});
