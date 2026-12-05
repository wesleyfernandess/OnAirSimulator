// Testes da cobertura editorial de i18n para as 61 fases (issue #10).
// Verificam mapa por fase, tradução EN/ES, fallback PT, paridade estrutural
// e a integração com localizePhase sem mutação dos dados originais.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ALL_PHASES } from '../src/data/briefings.js';
import { localizePhase, t } from '../src/i18n/index.js';
import { PHASES_PT } from '../src/i18n/phases-pt.js';
import { PHASES_EN } from '../src/i18n/phases-en.js';
import { PHASES_ES } from '../src/i18n/phases-es.js';
import pt from '../src/i18n/pt.js';
import en from '../src/i18n/en.js';
import es from '../src/i18n/es.js';

const MAPS = { pt: PHASES_PT, en: PHASES_EN, es: PHASES_ES };
const DICTS = { pt, en, es };
const IDS = ALL_PHASES.map((phase) => phase.id).sort();
const HEADER_FIELDS = ['title', 'summary', 'client', 'chapter'];
// Nomes próprios e formas que coincidem legitimamente entre PT e ES.
const ES_SHARED_CLIENTS = new Set([
  'f2-podcast',
  'f20-kart',
  'c15-arena-esports-2',
  'c27-opera-legendas'
]);
const ES_SHARED_CHAPTERS = new Set(['f1-forum', 'f7-webinar', 'f14-entrevista']);
const F1_TO_F20 = IDS.filter((id) => id.startsWith('f') && !id.startsWith('f0-'));

function shapeOf(value, path = '', out = []) {
  if (Array.isArray(value)) {
    out.push(`${path}:array(${value.length})`);
    value.forEach((item, index) => shapeOf(item, `${path}[${index}]`, out));
  } else if (value && typeof value === 'object') {
    const keys = Object.keys(value).sort();
    out.push(`${path}:object(${keys.join(',')})`);
    for (const key of keys) shapeOf(value[key], path ? `${path}.${key}` : key, out);
  } else {
    out.push(`${path}:${typeof value}`);
  }
  return out;
}

test('mapas: 61 fases canônicas em pt/en/es, mesmos IDs e capas integradas', () => {
  assert.equal(ALL_PHASES.length, 61, 'ALL_PHASES precisa ter exatamente 61 fases');

  for (const [lang, map] of Object.entries(MAPS)) {
    assert.deepEqual(Object.keys(map).sort(), IDS, `${lang}: IDs do mapa divergem de ALL_PHASES`);
    assert.strictEqual(DICTS[lang].phases, map, `${lang}: dicionário precisa usar o mapa`);
  }

  // Os mesmos IDs nos três idiomas.
  assert.deepEqual(Object.keys(PHASES_EN).sort(), IDS);
  assert.deepEqual(Object.keys(PHASES_ES).sort(), IDS);
  assert.deepEqual(Object.keys(PHASES_PT).sort(), IDS);
});

test('conteúdo: nenhum valor vazio e rundown no formato [tempo, título, descrição]', () => {
  for (const [lang, map] of Object.entries(MAPS)) {
    for (const id of IDS) {
      const entry = map[id];
      assert.ok(entry && typeof entry === 'object', `${lang}/${id}: entrada ausente`);

      for (const field of HEADER_FIELDS) {
        assert.equal(typeof entry[field], 'string', `${lang}/${id}/${field}: precisa ser texto`);
        assert.ok(entry[field].trim().length > 0, `${lang}/${id}/${field}: texto vazio`);
      }

      if (entry.notes !== undefined) {
        assert.ok(Array.isArray(entry.notes) && entry.notes.length > 0, `${lang}/${id}: notes inválido`);
        for (const [index, note] of entry.notes.entries()) {
          assert.equal(typeof note, 'string', `${lang}/${id}/notes[${index}]: precisa ser texto`);
          assert.ok(note.trim().length > 0, `${lang}/${id}/notes[${index}]: texto vazio`);
        }
      }

      if (entry.rundown !== undefined) {
        assert.ok(Array.isArray(entry.rundown) && entry.rundown.length > 0, `${lang}/${id}: rundown inválido`);
        for (const [index, row] of entry.rundown.entries()) {
          assert.ok(Array.isArray(row) && row.length === 3, `${lang}/${id}/rundown[${index}]: precisa ter 3 colunas`);
          assert.match(row[0], /^\d{2}:\d{2}$/, `${lang}/${id}/rundown[${index}]: horário inválido`);
          assert.equal(typeof row[1], 'string', `${lang}/${id}/rundown[${index}]: título não textual`);
          assert.equal(typeof row[2], 'string', `${lang}/${id}/rundown[${index}]: descrição não textual`);
          assert.ok(row[1].trim() && row[2].trim(), `${lang}/${id}/rundown[${index}]: texto vazio`);
        }
      }
    }
  }
});

test('tradução: title/summary/client/chapter traduzidos em EN e ES', () => {
  for (const id of IDS) {
    const base = PHASES_PT[id];
    const english = PHASES_EN[id];
    const spanish = PHASES_ES[id];

    // Inglês diverge em todos os campos editoriais.
    for (const field of HEADER_FIELDS) {
      assert.notEqual(english[field], base[field], `en/${id}/${field}: não foi traduzido`);
    }

    // Espanhol diverge em título e resumo; nomes próprios e formas compartilhadas
    // (Fundamentos, Canal de entrevistas, Circuito Veloz...) são preservados.
    assert.notEqual(spanish.title, base.title, `es/${id}/title: não foi traduzido`);
    assert.notEqual(spanish.summary, base.summary, `es/${id}/summary: não foi traduzido`);
    if (!ES_SHARED_CLIENTS.has(id)) {
      assert.notEqual(spanish.client, base.client, `es/${id}/client: não foi traduzido`);
    }
    if (!ES_SHARED_CHAPTERS.has(id)) {
      assert.notEqual(spanish.chapter, base.chapter, `es/${id}/chapter: não foi traduzido`);
    }
  }
});

test('localizePhase EN: aplica mapa, preserva id/requirements e não muta a fase', () => {
  for (const phase of ALL_PHASES) {
    const snapshot = JSON.stringify(phase);
    const localized = localizePhase('en', phase);
    const entry = PHASES_EN[phase.id];

    assert.notStrictEqual(localized, phase, `${phase.id}: precisa devolver cópia`);
    assert.equal(localized.id, phase.id);
    assert.deepEqual(localized.requirements.map((r) => r.id), phase.requirements.map((r) => r.id), `${phase.id}: ids dos requisitos mudaram`);
    assert.deepEqual(localized.requirements.map((r) => r.check), phase.requirements.map((r) => r.check), `${phase.id}: checks mudaram`);
    assert.equal(localized.title, entry.title);
    assert.equal(localized.summary, entry.summary);
    assert.equal(localized.client, entry.client);
    assert.equal(localized.chapter, entry.chapter);
    assert.equal(JSON.stringify(phase), snapshot, `${phase.id}: fase original mutada`);

    if (Array.isArray(phase.notes)) {
      if (Array.isArray(entry.notes)) assert.deepEqual(localized.notes, entry.notes);
      else assert.deepEqual(localized.notes, phase.notes, `${phase.id}: notes deveria cair no PT`);
    }
    if (Array.isArray(phase.rundown)) {
      if (Array.isArray(entry.rundown)) assert.deepEqual(localized.rundown, entry.rundown);
      else assert.deepEqual(localized.rundown, phase.rundown, `${phase.id}: rundown deveria cair no PT`);
    }
  }
});

test('localizePhase ES: cobre fase de campanha e mantém horários do rundown', () => {
  const phase = ALL_PHASES.find((item) => item.id === 'c30-final-esportiva');
  assert.ok(phase);
  const localized = localizePhase('es', phase);

  assert.equal(localized.title, 'C30 · Gran final deportiva con enlace redundante');
  assert.equal(localized.chapter, 'Deportes');
  assert.equal(localized.id, phase.id);
  assert.deepEqual(localized.requirements.map((r) => r.id), phase.requirements.map((r) => r.id));
  assert.equal(phase.title, 'C30 · Grande final esportiva com link redundante');
});

test('localizePhase: fase sem mapa preserva o PT inteiro (fallback documentado)', () => {
  const fake = {
    id: 'fase-fora-do-mapa',
    title: 'Fase fictícia · sem tradução',
    summary: 'Resumo em português que deve sobreviver ao fallback.',
    client: 'Cliente fictício',
    chapter: 'Esportes',
    notes: ['Nota em português.'],
    rundown: [['00:00', 'Abertura', 'Cartela em português.']],
    requirements: [{ id: 'r1', check: { type: 'allActive' } }]
  };
  const snapshot = JSON.stringify(fake);

  for (const lang of ['en', 'es']) {
    const localized = localizePhase(lang, fake);
    assert.notStrictEqual(localized, fake);
    assert.equal(localized.title, fake.title, `${lang}: título deveria ficar em PT`);
    assert.equal(localized.summary, fake.summary);
    assert.equal(localized.client, fake.client);
    assert.equal(localized.chapter, fake.chapter);
    assert.deepEqual(localized.notes, fake.notes);
    assert.deepEqual(localized.rundown, fake.rundown);
    assert.strictEqual(localized.requirements, fake.requirements);
    assert.notStrictEqual(localized.notes, fake.notes);
    assert.notStrictEqual(localized.rundown[0], fake.rundown[0]);
  }
  assert.equal(JSON.stringify(fake), snapshot);
});

test('paridade: EN e ES têm exatamente a mesma estrutura de chaves', () => {
  assert.deepEqual(shapeOf(PHASES_EN), shapeOf(PHASES_ES));
  assert.deepEqual(shapeOf(PHASES_PT), shapeOf(PHASES_EN));
});

test('cobertura parcial: notes/rundown em pelo menos 20 fases, iguais nos três idiomas', () => {
  const withNotes = IDS.filter((id) => Array.isArray(PHASES_EN[id].notes));
  const withRundown = IDS.filter((id) => Array.isArray(PHASES_EN[id].rundown));

  assert.ok(withNotes.length >= 20, `notes em ${withNotes.length} fases; mínimo 20`);
  assert.deepEqual(withNotes, F1_TO_F20, 'notes/rundown devem cobrir F1-F20');
  assert.deepEqual(withRundown, F1_TO_F20);

  for (const id of F1_TO_F20) {
    assert.equal(PHASES_EN[id].notes.length, PHASES_PT[id].notes.length, `${id}: notes EN/PT`);
    assert.equal(PHASES_ES[id].notes.length, PHASES_PT[id].notes.length, `${id}: notes ES/PT`);
    assert.equal(PHASES_EN[id].rundown.length, PHASES_PT[id].rundown.length, `${id}: rundown EN/PT`);
    assert.equal(PHASES_ES[id].rundown.length, PHASES_PT[id].rundown.length, `${id}: rundown ES/PT`);
  }

  // Fora de F1-F20, notes/rundown ficam no original PT e são preservados.
  const outside = IDS.filter((id) => !F1_TO_F20.includes(id));
  assert.ok(outside.length > 0);
  for (const id of outside) {
    assert.equal(PHASES_EN[id].notes, undefined, `${id}: EN não deveria ter notes`);
    assert.equal(PHASES_ES[id].notes, undefined, `${id}: ES não deveria ter notes`);
    assert.equal(PHASES_EN[id].rundown, undefined, `${id}: EN não deveria ter rundown`);
    assert.equal(PHASES_ES[id].rundown, undefined, `${id}: ES não deveria ter rundown`);
  }
});

test('integração: t() também enxerga o conteúdo das fases', () => {
  assert.strictEqual(t('en', 'phases.f1-forum.title'), PHASES_EN['f1-forum'].title);
  assert.strictEqual(t('es', 'phases.c1-esports.title'), PHASES_ES['c1-esports'].title);
  assert.strictEqual(t('pt', 'phases.f20-kart.title'), PHASES_PT['f20-kart'].title);
});
