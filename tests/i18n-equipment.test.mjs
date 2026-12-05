// Cobertura e integridade das traduções do catálogo (issue #10).
// Os mapas ainda não estão ligados em localizeEquipment: o integrador faz essa ligação.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG } from '../src/data/equipment.js';
import { localizeEquipment } from '../src/i18n/index.js';
import { en } from '../src/i18n/en.js';
import { es } from '../src/i18n/es.js';
import { EQUIPMENT_EN } from '../src/i18n/equipment-en.js';
import { EQUIPMENT_ES } from '../src/i18n/equipment-es.js';

const ids = Object.keys(CATALOG);
const MAPS = Object.freeze({ en: EQUIPMENT_EN, es: EQUIPMENT_ES });
const DICTS = Object.freeze({ en, es });
const FIELDS = Object.freeze(['name', 'desc', 'cat']);

// Mesmo mapa independente de idioma de CATEGORY_KEYS (src/i18n/index.js).
const CATEGORY_SLUG = Object.freeze({
  'Vídeo': 'video',
  'Computadores': 'computers',
  'Áudio': 'audio',
  'Rede': 'network',
  'Energia': 'power',
  'Suporte e equipe': 'support',
  'Iluminação': 'lighting',
  'Local': 'local'
});

// 12 equipamentos icônicos: câmeras, corte, áudio, energia, iluminação e equipe.
const ICONIC = Object.freeze([
  'cam-fixa', 'cam-mirrorless', 'pc', 'mesa-som', 'cam-ptz', 'ifb-tx',
  'nobreak', 'gerador-caracteres', 'controlador-dmx', 'fone-broadcast',
  'servidor-replay-4', 'caixa-ativa'
]);

// Amostra aleatória reproduzível: LCG (seed 20261205, a=1664525, c=1013904223)
// sobre os ids com nome efetivamente traduzido nas duas línguas e cat != Local.
const RANDOM_DETERMINISTIC = Object.freeze([
  'praticavel-palco', 'processador-audio-2x4', 'amp-palco', 'processadora-led-8k',
  'gravador-audio-8', 'cinegrafista', 'cap-sdi-2', 'switch-hdmi',
  'encoder-rede-sdi', 'cap-hdmi', 'coordenador', 'processador-audio-4x8'
]);

const isText = (value) => typeof value === 'string' && value.trim().length > 0;

function randomSample(count) {
  const pool = ids.filter((id) =>
    EQUIPMENT_EN[id].name !== CATALOG[id].name &&
    EQUIPMENT_ES[id].name !== CATALOG[id].name &&
    CATALOG[id].cat !== 'Local'
  );
  let state = 20261205;
  const picked = new Set();
  while (picked.size < count) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    picked.add(pool[state % pool.length]);
  }
  return [...picked];
}

test('CATALOG é fechado em 420 equipamentos com ids únicos', () => {
  assert.equal(ids.length, 420);
  assert.equal(new Set(ids).size, 420);
});

test('EN e ES cobrem exatamente os mesmos 420 ids do CATALOG', () => {
  for (const [lang, map] of Object.entries(MAPS)) {
    const keys = Object.keys(map);
    assert.equal(keys.length, 420, lang);
    assert.equal(new Set(keys).size, 420, lang);
    assert.deepEqual([...keys].sort(), [...ids].sort(), lang);
  }
  assert.deepEqual(Object.keys(EQUIPMENT_EN).sort(), Object.keys(EQUIPMENT_ES).sort());
});

test('nenhum campo traduzido está vazio', () => {
  for (const [lang, map] of Object.entries(MAPS)) {
    for (const id of ids) {
      const entry = map[id];
      assert.ok(entry && typeof entry === 'object' && !Array.isArray(entry), `${lang}:${id}`);
      for (const field of FIELDS) {
        assert.ok(isText(entry[field]), `${lang}:${id}.${field}`);
      }
    }
  }
});

test('cat traduzido é consistente com categories.* dos dicionários', () => {
  for (const [lang, map] of Object.entries(MAPS)) {
    for (const id of ids) {
      const slug = CATEGORY_SLUG[CATALOG[id].cat];
      assert.ok(slug, `${lang}:${id}: slug ausente para ${CATALOG[id].cat}`);
      assert.equal(map[id].cat, DICTS[lang].categories[slug], `${lang}:${id}.cat`);
    }
  }
});

test('nenhuma tradução contém caractere de substituição U+FFFD', () => {
  for (const [lang, map] of Object.entries(MAPS)) {
    for (const [id, entry] of Object.entries(map)) {
      for (const field of FIELDS) {
        assert.equal(entry[field].includes('\uFFFD'), false, `${lang}:${id}.${field}`);
      }
    }
  }
});

test('amostra icônica e amostra determinística têm name/desc/cat diferentes do PT', () => {
  assert.equal(ICONIC.length, 12);
  assert.equal(RANDOM_DETERMINISTIC.length, 12);
  assert.equal(new Set(ICONIC).size, 12);
  assert.equal(new Set(RANDOM_DETERMINISTIC).size, 12);
  assert.deepEqual(randomSample(12), [...RANDOM_DETERMINISTIC]);

  for (const id of [...ICONIC, ...RANDOM_DETERMINISTIC]) {
    const original = CATALOG[id];
    assert.ok(original, `id icônico/determinístico ausente: ${id}`);
    for (const [lang, map] of Object.entries(MAPS)) {
      for (const field of FIELDS) {
        assert.notEqual(map[id][field], original[field], `${lang}:${id}.${field}`);
      }
    }
  }
});

test('cópia localizada preserva id, price, ports e roles e não muta o original', () => {
  for (const lang of ['pt', 'en', 'es']) {
    for (const item of Object.values(CATALOG)) {
      const originalId = item.id;
      const originalPrice = item.price;
      const originalPorts = JSON.stringify(item.ports);
      const originalRoles = JSON.stringify(item.roles);
      const copy = localizeEquipment(lang, item);

      assert.notStrictEqual(copy, item, `${lang}:${item.id}`);
      assert.equal(copy.id, item.id, `${lang}:${item.id}.id`);
      assert.equal(copy.price, item.price, `${lang}:${item.id}.price`);
      assert.deepEqual(copy.ports, item.ports, `${lang}:${item.id}.ports`);
      assert.deepEqual(copy.roles, item.roles, `${lang}:${item.id}.roles`);

      assert.equal(item.id, originalId, `${lang}:${item.id}.id original`);
      assert.equal(item.price, originalPrice, `${lang}:${item.id}.price original`);
      assert.equal(JSON.stringify(item.ports), originalPorts, `${lang}:${item.id}.ports original`);
      assert.equal(JSON.stringify(item.roles), originalRoles, `${lang}:${item.id}.roles original`);
    }
  }
});
