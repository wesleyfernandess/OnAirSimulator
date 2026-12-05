// Testes dos mapas de tradução de label/hint dos requisitos (issue #10).
// Os mapas são dados puros, ligados pelo integrador; localizePhase continua
// preservando `requirements` por contrato (o fallback PT é documentado).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ALL_PHASES } from '../src/data/briefings.js';
import { localizePhase } from '../src/i18n/index.js';
import { REQUIREMENTS_EN } from '../src/i18n/requirements-en.js';
import { REQUIREMENTS_ES } from '../src/i18n/requirements-es.js';

const MAPS = { en: REQUIREMENTS_EN, es: REQUIREMENTS_ES };
const IDS = ALL_PHASES.map((phase) => phase.id);
// Base canônica da pendência: 60 fases / 848 requisitos. A suíte acompanha
// ALL_PHASES (61/860 após a inclusão concorrente de c31), sem endurecer números.
const EXPECTED_REQUIREMENTS = ALL_PHASES.reduce((n, phase) => n + phase.requirements.length, 0);
const FLAT = ALL_PHASES.flatMap((phase) =>
  phase.requirements.map((req) => ({ phaseId: phase.id, reqId: req.id, req }))
);
const DETERMINISTIC_SAMPLE = Array.from({ length: 20 }, (_, i) => FLAT[(41 * i) % FLAT.length]);
const ACRONYMS = ['SDI', 'HDMI', 'XLR', 'NDI', 'GC', 'PA', 'IFB', 'PTZ', 'tally', 'PoE', 'AC'];

function requirementIds(map, phaseId) {
  return Object.keys(map[phaseId] || {}).sort();
}

test('cobertura: todas as fases e todos os pares fase/requisito dos mapas EN/ES', () => {
  assert.ok(ALL_PHASES.length >= 60, 'a base canônica tem pelo menos 60 fases');
  assert.ok(EXPECTED_REQUIREMENTS >= 848, 'a base canônica tem pelo menos 848 requisitos');

  for (const [lang, map] of Object.entries(MAPS)) {
    assert.deepEqual(Object.keys(map).sort(), [...IDS].sort(), `${lang}: fases divergem de ALL_PHASES`);
    let count = 0;
    for (const phase of ALL_PHASES) {
      assert.deepEqual(
        requirementIds(map, phase.id),
        phase.requirements.map((req) => req.id).sort(),
        `${lang}/${phase.id}: IDs de requisitos divergem`
      );
      count += phase.requirements.length;
    }
    assert.equal(count, EXPECTED_REQUIREMENTS, `${lang}: contagem de requisitos divergente`);
  }
});

test('paridade: EN e ES têm exatamente as mesmas chaves de fase e requisito', () => {
  assert.deepEqual(Object.keys(MAPS.en).sort(), Object.keys(MAPS.es).sort());
  for (const phaseId of Object.keys(MAPS.en)) {
    assert.deepEqual(requirementIds(MAPS.en, phaseId), requirementIds(MAPS.es, phaseId));
  }
});

test('conteúdo: label/hint não vazios, sem U+FFFD e apenas os campos esperados', () => {
  for (const [lang, map] of Object.entries(MAPS)) {
    for (const phase of ALL_PHASES) {
      for (const req of phase.requirements) {
        const entry = map[phase.id][req.id];
        assert.deepEqual(Object.keys(entry).sort(), ['hint', 'label'], `${lang}/${phase.id}/${req.id}: forma inválida`);
        for (const field of ['label', 'hint']) {
          assert.equal(typeof entry[field], 'string', `${lang}/${phase.id}/${req.id}/${field}: não textual`);
          assert.ok(entry[field].trim().length > 0, `${lang}/${phase.id}/${req.id}/${field}: vazio`);
          assert.ok(!entry[field].includes('\uFFFD'), `${lang}/${phase.id}/${req.id}/${field}: U+FFFD`);
        }
      }
    }
  }
});

test('tradução: amostra determinística de 20 requisitos difere do PT em EN e ES', () => {
  assert.equal(DETERMINISTIC_SAMPLE.length, 20);
  assert.equal(new Set(DETERMINISTIC_SAMPLE.map((s) => `${s.phaseId}/${s.reqId}`)).size, 20);
  for (const { phaseId, reqId, req } of DETERMINISTIC_SAMPLE) {
    for (const [lang, map] of Object.entries(MAPS)) {
      const entry = map[phaseId][reqId];
      assert.notEqual(entry.label, req.label, `${lang}/${phaseId}/${reqId}: label igual ao PT`);
      assert.notEqual(entry.hint, req.hint, `${lang}/${phaseId}/${reqId}: hint igual ao PT`);
    }
  }
});

test('siglas e IDs preservados nas traduções', () => {
  for (const { phaseId, reqId, req } of FLAT) {
    for (const [lang, map] of Object.entries(MAPS)) {
      const entry = map[phaseId][reqId];
      for (const acronym of ACRONYMS) {
        if (req.label.includes(acronym)) {
          assert.ok(entry.label.toLowerCase().includes(acronym.toLowerCase()), `${lang}/${phaseId}/${reqId}: ${acronym} perdido no label`);
        }
        if (req.hint.includes(acronym)) {
          assert.ok(entry.hint.toLowerCase().includes(acronym.toLowerCase()), `${lang}/${phaseId}/${reqId}: ${acronym} perdido no hint`);
        }
      }
    }
  }
});

test('localizePhase: fase sintética sem mapa preserva os requisitos originais', () => {
  const fake = {
    id: 'fase-sem-mapa-de-requisitos',
    title: 'Fase sintética',
    summary: 'Resumo em português.',
    client: 'Cliente fictício',
    chapter: 'Fundamentos',
    notes: ['Nota em português.'],
    rundown: [['00:00', 'Abertura', 'Cartela em português.']],
    requirements: [
      { id: 'r1', label: 'Rótulo em português', check: { type: 'allActive' }, hint: 'Dica em português.' }
    ]
  };
  const snapshot = JSON.stringify(fake);

  for (const lang of ['en', 'es']) {
    const localized = localizePhase(lang, fake);
    assert.notStrictEqual(localized, fake, `${lang}: deve devolver cópia`);
    assert.strictEqual(localized.requirements, fake.requirements, `${lang}: referência alterada`);
    assert.deepEqual(localized.requirements, fake.requirements, `${lang}: conteúdo alterado`);
    assert.equal(localized.title, fake.title, `${lang}: título deveria ficar em PT`);
  }
  assert.equal(JSON.stringify(fake), snapshot, 'fase sintética foi mutada');
});

test('localizePhase EN/ES: não altera id, check nem a referência original da fase real', () => {
  for (const phase of ALL_PHASES) {
    const snapshot = JSON.stringify(phase);
    const originalRequirements = phase.requirements;
    for (const [lang, map] of Object.entries(MAPS)) {
      const localized = localizePhase(lang, phase);
      assert.notStrictEqual(localized, phase, `${lang}/${phase.id}: deve devolver cópia`);
      assert.equal(localized.id, phase.id, `${lang}/${phase.id}: id alterado`);
      assert.equal(localized.requirements.length, phase.requirements.length, `${lang}/${phase.id}: tamanho alterado`);

      for (const [index, original] of phase.requirements.entries()) {
        const localizedReq = localized.requirements[index];
        assert.equal(localizedReq.id, original.id, `${lang}/${phase.id}/${original.id}: id alterado`);
        assert.deepEqual(localizedReq.check, original.check, `${lang}/${phase.id}/${original.id}: check alterado`);
        const translated = map[phase.id][original.id];
        assert.equal(localizedReq.label, translated.label, `${lang}/${phase.id}/${original.id}: label divergente`);
        assert.equal(localizedReq.hint, translated.hint, `${lang}/${phase.id}/${original.id}: hint divergente`);
      }
    }
    assert.strictEqual(phase.requirements, originalRequirements, `${phase.id}: array original trocado`);
    assert.equal(JSON.stringify(phase), snapshot, `${phase.id}: fase original mutada`);
  }
});
