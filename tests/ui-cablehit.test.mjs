import { test } from 'node:test';
import assert from 'node:assert/strict';
import { distanceToPath, nearestPath, toPathSpace } from '../src/ui/cablehit.js';

// Path reto horizontal (y fixo, x de 0 a length): o mínimo que o hit-test usa.
const line = (y, length = 100, extra = {}) => ({
  name: `y${y}`,
  getTotalLength: () => length,
  getPointAtLength: (l) => ({ x: l, y }),
  ...extra
});

test('cabo sobreposto: o clique escolhe o traço mais próximo do ponteiro', () => {
  const a = line(0), b = line(5);
  assert.equal(nearestPath([a, b], 50, 1), a);
  assert.equal(nearestPath([a, b], 50, 4), b);
  assert.equal(nearestPath([a, b], 50, 9), b);
});

test('empate exato fica com o cabo desenhado por cima (último)', () => {
  const a = line(0), b = line(0);
  assert.equal(nearestPath([a, b], 10, 0), b);
});

test('zoom/rolagem: o ponto do evento é convertido para o espaço do path pelo CTM', () => {
  // client = 2 * path + (100, 40): desenho com escala 2 e deslocado.
  const ctm = { inverse: () => ({ a: 0.5, b: 0, c: 0, d: 0.5, e: -50, f: -20 }) };
  const path = line(0, 100, { getScreenCTM: () => ctm });
  assert.deepEqual(toPathSpace(path, 150, 60, null), { x: 25, y: 10 });
  // Sem CTM, cai no canto da bancada (rolagem).
  assert.deepEqual(toPathSpace(line(0), 150, 60, { left: 100, top: 40 }), { x: 50, y: 20 });
});

test('maxDist: clique longe de todo cabo não escolhe nenhum', () => {
  assert.equal(nearestPath([line(0)], 50, 10, null, 4), null);
  assert.equal(nearestPath([line(0)], 50, 3, null, 4).name, 'y0');
});

test('distanceToPath: path sem comprimento ou sem getPointAtLength devolve Infinity', () => {
  assert.equal(distanceToPath({}, { x: 0, y: 0 }), Infinity);
  assert.equal(distanceToPath({ getPointAtLength: () => ({ x: 0, y: 0 }), getTotalLength: () => 0 }, { x: 0, y: 0 }), Infinity);
});
