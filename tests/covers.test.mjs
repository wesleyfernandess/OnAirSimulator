// Capas das 61 fases: presença, dimensões 1280x720, integridade dos títulos
// e existência do contato sheet. Nenhum texto é lido dos WebPs: a fonte
// canônica de ids/títulos/capítulos é src/data/briefings.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ALL_PHASES } from '../src/data/briefings.js';
import { COVERS, coverFor, coverChapters } from '../src/data/covers.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WIDTH = 1280;
const HEIGHT = 720;
const IDS = ALL_PHASES.map((phase) => phase.id);
const CONTACT = path.join(ROOT, 'homologacao', 'evidencias', 'covers-contato.png');

// WebP pode ser VP8 (lossy), VP8L (lossless) ou VP8X (estendido).
function webpSize(buffer) {
  assert.equal(buffer.toString('ascii', 0, 4), 'RIFF', 'cabeçalho RIFF ausente');
  assert.equal(buffer.toString('ascii', 8, 12), 'WEBP', 'assinatura WEBP ausente');
  assert.ok(buffer.length >= 30, 'WebP truncado');
  const chunk = buffer.toString('ascii', 12, 16);
  if (chunk === 'VP8X') {
    return [buffer.readUIntLE(24, 3) + 1, buffer.readUIntLE(27, 3) + 1];
  }
  if (chunk === 'VP8 ') {
    assert.equal(buffer[23], 0x9d, 'sync code VP8 inválido');
    assert.equal(buffer[24], 0x01);
    assert.equal(buffer[25], 0x2a);
    return [buffer.readUInt16LE(26) & 0x3fff, buffer.readUInt16LE(28) & 0x3fff];
  }
  if (chunk === 'VP8L') {
    assert.equal(buffer[20], 0x2f, 'sync code VP8L inválido');
    return [
      1 + (buffer[21] | ((buffer[22] & 0x3f) << 8)),
      1 + (((buffer[22] & 0xc0) >> 6) | (buffer[23] << 2) | ((buffer[24] & 0x0f) << 10))
    ];
  }
  throw new Error(`chunk WebP desconhecido: ${chunk}`);
}

test('mapa: 61 capas, uma por fase canônica', () => {
  assert.equal(IDS.length, 61);
  assert.deepEqual(Object.keys(COVERS).sort(), [...IDS].sort());
  for (const phase of ALL_PHASES) {
    const expected = `assets/covers/${phase.id}.webp`;
    assert.equal(COVERS[phase.id], expected, `${phase.id}: caminho divergente`);
    assert.equal(coverFor(phase.id), expected, `${phase.id}: coverFor divergente`);
  }
  assert.equal(coverFor('fase-que-nao-existe'), null);
  assert.equal(coverFor('toString'), null);
  assert.deepEqual(Object.keys(coverChapters).sort(),
    [...new Set(ALL_PHASES.map((phase) => phase.chapter))].sort());
  for (const motif of Object.values(coverChapters)) {
    assert.match(motif, /^[a-z]+$/);
  }
  assert.equal(new Set(Object.values(coverChapters)).size, 8, 'uma silhueta por capítulo');
});

test('arquivos: 61 WebPs não vazios em 1280x720', () => {
  for (const phase of ALL_PHASES) {
    const target = path.join(ROOT, 'assets', 'covers', `${phase.id}.webp`);
    assert.ok(fs.existsSync(target), `${phase.id}: capa ausente`);
    const stat = fs.statSync(target);
    assert.ok(stat.size > 0, `${phase.id}: arquivo vazio`);
    const [width, height] = webpSize(fs.readFileSync(target));
    assert.equal(width, WIDTH, `${phase.id}: largura ${width}`);
    assert.equal(height, HEIGHT, `${phase.id}: altura ${height}`);
  }
  const files = fs.readdirSync(path.join(ROOT, 'assets', 'covers')).filter((name) => name.endsWith('.webp'));
  assert.equal(files.length, 61, 'deve haver exatamente 61 capas');
});

test('textos: nenhum U+FFFD nos títulos, capítulos ou caminhos', () => {
  const values = [
    ...ALL_PHASES.flatMap((phase) => [phase.id, phase.title, phase.chapter]),
    ...Object.values(COVERS),
    ...Object.keys(coverChapters),
    ...Object.values(coverChapters)
  ];
  for (const value of values) {
    assert.ok(!value.includes('\uFFFD'), `caractere de substituição em: ${value}`);
  }
});

test('contato sheet: PNG com 12 capas representativas', () => {
  assert.ok(fs.existsSync(CONTACT), 'contato sheet ausente');
  const stat = fs.statSync(CONTACT);
  assert.ok(stat.size > 0, 'contato sheet vazio');
  const buffer = fs.readFileSync(CONTACT);
  assert.equal(buffer.toString('hex', 0, 8), '89504e470d0a1a0a', 'assinatura PNG ausente');
  assert.equal(buffer.toString('ascii', 12, 16), 'IHDR');
  assert.ok(buffer.readUInt32BE(16) >= 1200, 'contato sheet muito estreito');
  assert.ok(buffer.readUInt32BE(20) >= 600, 'contato sheet muito baixo');
});
