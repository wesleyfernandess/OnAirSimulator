// Testes das funções puras da bancada (src/ui/board.js).
// Não tocam o DOM: validam zonas, snap, organização, filtros, rotas e o selo de acabamento.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG } from '../src/data/equipment.js';
import {
  zoneOf, snapPosition, organizeLayout, layoutStats, bendPoints, filterCables,
  cableBendPoints, addBend, moveBend, clearBend, harnessOffset, sameFlow,
  CARD_W
} from '../src/ui/board.js';
import { routeCables, roundedPath } from '../src/ui/route.js';

test('board: zona de câmera, microfone e slides é o palco', () => {
  assert.equal(zoneOf(CATALOG['cam-fixa']), 'palco');
  assert.equal(zoneOf(CATALOG['cam-ptz']), 'palco');
  assert.equal(zoneOf(CATALOG['mic-fio']), 'palco');
  assert.equal(zoneOf(CATALOG['mic-sf']), 'palco');
  assert.equal(zoneOf(CATALOG['notebook']), 'palco');
});

test('board: zona de mixer, captura, PC e áudio de operação é a régie', () => {
  assert.equal(zoneOf(CATALOG['switcher']), 'regie');
  assert.equal(zoneOf(CATALOG['cap-sdi']), 'regie');
  assert.equal(zoneOf(CATALOG['pc']), 'regie');
  assert.equal(zoneOf(CATALOG['mesa-som']), 'regie');
  assert.equal(zoneOf(CATALOG['conv-hdmi-sdi']), 'regie');
});

test('board: internet, monitores, telas e PA ficam na saída', () => {
  assert.equal(zoneOf(CATALOG['local-internet']), 'saida');
  assert.equal(zoneOf(CATALOG['monitor']), 'saida');
  assert.equal(zoneOf(CATALOG['tv-retorno']), 'saida');
  assert.equal(zoneOf(CATALOG['projetor']), 'saida');
  assert.equal(zoneOf(CATALOG['caixa-ativa']), 'saida');
});

test('board: energia, rede e suporte ficam na infraestrutura', () => {
  assert.equal(zoneOf(CATALOG['regua']), 'infra');
  assert.equal(zoneOf(CATALOG['roteador']), 'infra');
  assert.equal(zoneOf(CATALOG['operador']), 'infra');
  assert.equal(zoneOf(CATALOG['tripe']), 'infra');
  assert.equal(zoneOf(null), 'regie');
});

test('board: snapPosition arredonda para a grade pedida', () => {
  assert.deepEqual(snapPosition(33, 47), { x: 40, y: 40 });
  assert.deepEqual(snapPosition(31, 39, 10), { x: 30, y: 40 });
  assert.deepEqual(snapPosition(10, 14, 24), { x: 0, y: 24 });
  assert.deepEqual(snapPosition(19, 30, 0), { x: 19, y: 30 });
  assert.deepEqual(snapPosition(Number.NaN, Infinity), { x: 0, y: 0 });
});

test('board: organizeLayout preserva ids, tipo e não mexe nos cabos', () => {
  const state = {
    devices: [
      { uid: 'cam#1', type: 'cam-fixa', x: 900, y: 700 },
      { uid: 'mix#1', type: 'switcher', x: 40, y: 40 },
      { uid: 'net#1', type: 'local-internet', x: 1000, y: 20 },
      { uid: 'mon#1', type: 'monitor', x: 50, y: 900 }
    ],
    cables: [
      { id: 'k1', from: { uid: 'cam#1', port: 'out-hdmi-1' }, to: { uid: 'mon#1', port: 'in-hdmi-1' }, type: 'hdmi' }
    ]
  };
  const before = JSON.parse(JSON.stringify(state));
  const out = organizeLayout(state.devices, CATALOG, { width: 1200, height: 800 });

  assert.deepEqual(state, before);
  assert.deepEqual(out.map((d) => d.uid), state.devices.map((d) => d.uid));
  assert.deepEqual(out.map((d) => d.type), state.devices.map((d) => d.type));
  for (const d of out) {
    assert.ok(Number.isFinite(d.x) && Number.isFinite(d.y));
    assert.ok(d.x >= 0 && d.x <= 1200 - CARD_W);
    assert.ok(d.y >= 0 && d.y <= 800);
    assert.ok(d.y + 110 <= 800, 'card deve caber dentro da altura da bancada');
    assert.equal('cables' in d, false);
  }
  const cam = out.find((d) => d.uid === 'cam#1');
  const mix = out.find((d) => d.uid === 'mix#1');
  const net = out.find((d) => d.uid === 'net#1');
  const mon = out.find((d) => d.uid === 'mon#1');
  const regua = organizeLayout([{ uid: 'r', type: 'regua' }], CATALOG, { width: 1200, height: 800 })[0];
  assert.ok(cam.x < mix.x, 'palco deve ficar à esquerda da régie');
  assert.ok(mix.x < net.x, 'régie deve ficar à esquerda da saída');
  assert.ok(cam.x < mon.x, 'palco à esquerda da saída');
  assert.equal(regua.x, mix.x, 'infraestrutura compartilha a coluna central da régie');
});

test('board: organizeLayout é determinístico e idempotente nas posições', () => {
  const devices = [
    { uid: 'a', type: 'cam-fixa', x: 10, y: 10 },
    { uid: 'b', type: 'switcher', x: 500, y: 500 },
    { uid: 'c', type: 'local-internet', x: 1500, y: 20 },
    { uid: 'd', type: 'regua', x: 20, y: 900 }
  ];
  const one = organizeLayout(devices, CATALOG, { width: 2200, height: 1500 });
  const two = organizeLayout(devices, CATALOG, { width: 2200, height: 1500 });
  assert.deepEqual(two, one);
  const again = organizeLayout(one, CATALOG, { width: 2200, height: 1500 });
  assert.deepEqual(again.map(({ uid, x, y }) => ({ uid, x, y })), one.map(({ uid, x, y }) => ({ uid, x, y })));
});

test('board: organizeLayout lida com bancada vazia e dimensões inválidas', () => {
  assert.deepEqual(organizeLayout([], CATALOG, { width: 0, height: 0 }), []);
  const out = organizeLayout([{ uid: 'x', type: 'regua', x: 0, y: 0 }], CATALOG, { width: -10, height: -10 });
  assert.equal(out.length, 1);
  assert.ok(out[0].x >= 0 && out[0].y >= 0);
});

test('board: filterCables separa vídeo, áudio, rede e energia sem alterar o estado', () => {
  const cables = [
    { id: '1', type: 'hdmi' }, { id: '2', type: 'sdi' }, { id: '3', type: 'xlr' },
    { id: '4', type: 'rj45' }, { id: '5', type: 'ac' }, { id: '6', type: 'ndi' },
    { id: '7', type: 'dante' }, { id: '8', type: 'pilha' }, { id: '9', type: 'dmx' }
  ];
  const before = JSON.parse(JSON.stringify(cables));
  assert.equal(filterCables(cables, 'all').length, 9);
  assert.deepEqual(filterCables(cables, 'video').map((c) => c.id), ['1', '2', '6']);
  assert.deepEqual(filterCables(cables, 'audio').map((c) => c.id), ['3', '7']);
  assert.deepEqual(filterCables(cables, 'rede').map((c) => c.id), ['4', '6', '7']);
  assert.deepEqual(filterCables(cables, 'energia').map((c) => c.id), ['5', '8']);
  assert.deepEqual(filterCables(cables, 'desconhecida'), []);
  assert.deepEqual(cables, before);
  assert.deepEqual(filterCables(null, 'all'), []);
});

test('board: bendPoints devolve rota ortogonal com pontas preservadas', () => {
  const pts = bendPoints(10, 20, 110, 80);
  assert.deepEqual(pts[0], { x: 10, y: 20 });
  assert.deepEqual(pts.at(-1), { x: 110, y: 80 });
  assert.ok(pts.length >= 2);
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    assert.ok(a.x === b.x || a.y === b.y, 'cada segmento precisa ser horizontal ou vertical');
  }
  assert.deepEqual(bendPoints(0, 0, 50, 0), [{ x: 0, y: 0 }, { x: 50, y: 0 }]);
  assert.deepEqual(bendPoints(5, 5, 5, 5), [{ x: 5, y: 5 }, { x: 5, y: 5 }]);
});

test('board: layoutStats devolve comprimento e cruzamentos finitos', () => {
  const devices = [
    { uid: 'a', x: 0, y: 0, w: 100, h: 100 },
    { uid: 'b', x: 300, y: 0, w: 100, h: 100 },
    { uid: 'c', x: 150, y: 250, w: 100, h: 100 }
  ];
  const cables = [
    { id: 'c1', from: { uid: 'a' }, to: { uid: 'b' }, type: 'hdmi' },
    { id: 'c2', from: { uid: 'a' }, to: { uid: 'c' }, type: 'sdi' },
    { id: 'bad', from: { uid: 'sumiu' }, to: { uid: 'b' }, type: 'hdmi' }
  ];
  const stats = layoutStats(devices, cables);
  assert.ok(Number.isFinite(stats.length) && stats.length > 0);
  assert.ok(Number.isInteger(stats.intersections) && stats.intersections >= 0);
  assert.equal(stats.cables, 2);
  assert.deepEqual(layoutStats([], null), { length: 0, intersections: 0, cables: 0 });
});

test('board: layoutStats aproxima cruzamento entre cabos de equipamentos diferentes', () => {
  const devices = [
    { uid: 'a', x: 0, y: 0, w: 100, h: 100 },       // centro (50, 50)
    { uid: 'b', x: 400, y: 0, w: 100, h: 100 },     // centro (450, 50)
    { uid: 'c', x: 200, y: -50, w: 100, h: 100 },   // centro (250, 0)
    { uid: 'd', x: 200, y: 250, w: 100, h: 100 }    // centro (250, 300)
  ];
  const cables = [
    { id: 'h', from: { uid: 'a' }, to: { uid: 'b' }, type: 'hdmi' },
    { id: 'v', from: { uid: 'c' }, to: { uid: 'd' }, type: 'sdi' }
  ];
  const stats = layoutStats(devices, cables);
  assert.equal(stats.cables, 2);
  assert.ok(stats.intersections >= 1, `cruzamentos=${stats.intersections}`);
  assert.ok(Number.isFinite(stats.length));
});

/* ---------- dobra ajustável e chicote (#23) ---------- */

const cable = () => ({ id: 'k1', from: { uid: 'cam', port: 'out' }, to: { uid: 'mon', port: 'in' }, type: 'hdmi' });

test('board: addBend cria e reposiciona a dobra sem mutate o cabo', () => {
  const c = cable();
  const before = structuredClone(c);
  const withBend = addBend(c, 320, 180);
  assert.notEqual(withBend, c);
  assert.deepEqual(c, before, 'cabo original não pode mudar');
  assert.deepEqual(withBend.bend, { x: 320, y: 180 });
  assert.deepEqual(addBend(withBend, 400, 200).bend, { x: 400, y: 200 });
  assert.deepEqual(addBend(c, NaN, 10), { ...c }, 'coordenada inválida não cria dobra');
});

test('board: moveBend e clearBend preservam id, portas e pontos extras', () => {
  const c = { ...cable(), bend: { points: [{ x: 10, y: 20 }, { x: 30, y: 40 }] } };
  const moved = moveBend(c, 50, 60);
  assert.deepEqual(moved.bend.points, [{ x: 50, y: 60 }, { x: 30, y: 40 }]);
  assert.deepEqual(clearBend(moved), cable(), 'limpar dobra devolve o cabo original');
  assert.deepEqual(cableBendPoints(moved), [{ x: 50, y: 60 }, { x: 30, y: 40 }]);
  assert.deepEqual(cableBendPoints(cable()), []);
  const without = moveBend(cable(), 7, 9);
  assert.deepEqual(without.bend, { x: 7, y: 9 }, 'mover sem dobra cria uma');
});

test('board: harnessOffset é determinístico e fica em poucos pixels', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5].map(harnessOffset), [0, 4, -4, 8, -8, 12]);
  assert.equal(harnessOffset(-3), 0);
  assert.equal(harnessOffset('x'), 0);
});

test('board: sameFlow reconhece cabos paralelos e encadeados do mesmo tipo', () => {
  const list = [
    { id: 'a', type: 'hdmi', from: { uid: 'cam' }, to: { uid: 'switcher' } },
    { id: 'b', type: 'HDMI', from: { uid: 'cam' }, to: { uid: 'monitor' } },
    { id: 'c', type: 'sdi', from: { uid: 'cam' }, to: { uid: 'monitor' } },
    { id: 'd', type: 'hdmi', from: { uid: 'switcher' }, to: { uid: 'internet' } }
  ];
  assert.equal(sameFlow('a', 'b', list), true, 'paralelos do mesmo device');
  assert.equal(sameFlow(list[0], list[3], list), true, 'encadeados');
  assert.equal(sameFlow('a', 'c', list), false, 'tipo diferente');
  assert.equal(sameFlow('a', 'a', list), false);
  assert.equal(sameFlow('a', 'zzz', list), false);
  assert.deepEqual(list.map((c) => c.id), ['a', 'b', 'c', 'd'], 'lista não é alterada');
});

const boxPair = [
  { id: 'a', x: 0, y: 0, w: 200, h: 100 },
  { id: 'b', x: 400, y: 200, w: 200, h: 100 }
];
const routedCables = () => [
  { id: 'k', type: 'hdmi', from: { uid: 'cam' }, to: { uid: 'mon' }, a: { x: 200, y: 50, side: 'right' }, b: { x: 400, y: 250, side: 'left' } },
  { id: 'j', type: 'hdmi', from: { uid: 'cam' }, to: { uid: 'tv' }, a: { x: 200, y: 70, side: 'right' }, b: { x: 400, y: 270, side: 'left' } }
];

test('route: sem dobra e sem chicote a rota é exatamente a de antes', () => {
  const routes = routeCables(boxPair, routedCables());
  assert.deepEqual([...routes], [
    ['k', [{ x: 200, y: 50 }, { x: 381, y: 50 }, { x: 381, y: 250 }, { x: 400, y: 250 }]],
    ['j', [{ x: 200, y: 70 }, { x: 387, y: 70 }, { x: 387, y: 270 }, { x: 400, y: 270 }]]
  ]);
  assert.deepEqual(routedCables()[0], {
    id: 'k', type: 'hdmi', from: { uid: 'cam' }, to: { uid: 'mon' },
    a: { x: 200, y: 50, side: 'right' }, b: { x: 400, y: 250, side: 'left' }
  });
});

test('route: dobra é atravessada com segmentos H/V e pontas intactas', () => {
  const [first] = routedCables();
  const routes = routeCables(boxPair, [{ ...first, bend: { x: 300, y: 150 } }]);
  const pts = routes.get('k');
  assert.deepEqual(pts[0], { x: 200, y: 50 });
  assert.deepEqual(pts.at(-1), { x: 400, y: 250 });
  assert.ok(pts.some((p) => p.x === 300 && p.y === 150), 'rota passa pela dobra');
  for (let i = 1; i < pts.length; i++) {
    assert.ok(pts[i].x === pts[i - 1].x || pts[i].y === pts[i - 1].y, 'segmento ortogonal');
  }
  assert.equal(typeof roundedPath(pts), 'string');

  const multi = routeCables(boxPair, [{ ...first, bend: { points: [{ x: 260, y: 120 }, { x: 360, y: 180 }] } }]).get('k');
  assert.ok(multi.some((p) => p.x === 260 && p.y === 120));
  assert.ok(multi.some((p) => p.x === 360 && p.y === 180));
  for (let i = 1; i < multi.length; i++) assert.ok(multi[i].x === multi[i - 1].x || multi[i].y === multi[i - 1].y);
});

test('route: chicote desloca o miolo, preserva endpoints, estado e dobras', () => {
  const cables = routedCables();
  const before = structuredClone(cables);
  const routes = routeCables(boxPair, cables, { harness: true });
  const shifted = routes.get('j'), baseline = routeCables(boxPair, cables).get('j');
  assert.deepEqual(shifted[0], baseline[0], 'ponta de saída não muda');
  assert.deepEqual(shifted.at(-1), { x: 400, y: 270 }, 'ponta de chegada não muda');
  assert.notDeepEqual(shifted, baseline, 'chicote muda só o desenho');
  assert.deepEqual(cables, before, 'nenhum campo de S.cables é alterado');

  const bent = { ...cables[0], bend: { x: 300, y: 150 } };
  const withHarness = routeCables(boxPair, [bent], { harness: true }).get('k');
  assert.ok(withHarness.some((p) => p.x === 300 && p.y === 150), 'dobra não é deslocada pelo chicote');
});
