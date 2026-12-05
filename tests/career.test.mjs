// Progressão de cargos: competência do primeiro dia + fases de cargo.
// Carreiras antigas (version 1) continuam na regra anterior para não perderem o cargo.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CAREER_ROLES, roleFor, nextRole, phaseUnlocked, missingRequirements, nextRoleHint } from '../src/data/career.js';
import { INTRO } from '../src/data/intro.js';

const phases = (ids) => Object.fromEntries(ids.map((id) => [id, { bestStars: 1, bestProfit: 0, plays: 1 }]));
const career = (ids = [], version = 2, xp = 0) => ({ version, xp, phases: phases(ids) });
const intro = INTRO.map((p) => p.id);

test('carreira: começa como assistente de montagem', () => {
  assert.equal(roleFor(null, 1), 'Assistente de montagem');
  assert.equal(roleFor(career([], 2), 1), 'Assistente de montagem');
});

test('carreira: uma etapa do primeiro dia ainda não promove', () => {
  assert.equal(roleFor(career(['f0-tutorial'], 2), 2), 'Assistente de montagem');
});

test('carreira: concluir as oito etapas promove a operador de montagem mesmo com nível 1', () => {
  assert.equal(roleFor(career(intro, 2), 1), 'Operador de montagem');
});

test('carreira: cargo operacional exige fase e teste prático de corte, não só XP', () => {
  assert.equal(roleFor(career(intro, 2, 900), 3), 'Operador de montagem');
  assert.equal(roleFor(career([...intro, 'f1-forum'], 2, 900), 3), 'Operador de montagem');
  // Montar as fases de corte não basta: sem o teste prático o cargo fica travado.
  assert.equal(roleFor(career([...intro, 'f1-forum', 'f6-futsal'], 2, 900), 3), 'Operador de montagem');
  assert.equal(roleFor(career([...intro, 'f1-forum', 'f6-futsal'], 2, 900), 10), 'Operador de montagem');
  const comTeste = { ...career([...intro, 'f1-forum', 'f6-futsal'], 2, 900), cut: { passed: true, bestPct: 90, scored: 12 } };
  assert.equal(roleFor(comTeste, 3), 'Operador de corte');
});

test('carreira antiga (version 1) preserva o cargo por tutorial/nível', () => {
  const legacy = career(['f0-tutorial'], 1);
  assert.equal(roleFor(legacy, 1), 'Operador de montagem');
  assert.equal(roleFor(legacy, 3), 'Operador de corte');
  assert.equal(roleFor(legacy, 5), 'Técnico de vídeo');
  assert.equal(roleFor(legacy, 7), 'Coordenador técnico');
  assert.equal(roleFor(legacy, 10), 'Diretor técnico');
});

test('carreira: lista de cargos é única, ordenada e tem próximo', () => {
  assert.ok(CAREER_ROLES.length >= 6);
  assert.equal(new Set(CAREER_ROLES.map((r) => r.name)).size, CAREER_ROLES.length);
  for (let i = 1; i < CAREER_ROLES.length; i++) {
    assert.ok(CAREER_ROLES[i].minLevel >= CAREER_ROLES[i - 1].minLevel, 'cargo fora de ordem');
  }
  assert.ok(CAREER_ROLES.slice(1).some((r, i) => r.minLevel > CAREER_ROLES[i].minLevel), 'a carreira precisa subir de nível');
  assert.equal(nextRole('Assistente de montagem').name, 'Operador de montagem');
  assert.equal(nextRole('Diretor técnico'), null);
});

test('fases: desbloqueio por conclusão, com save antigo preservado', () => {
  const a1 = INTRO[0], a2 = INTRO[1];
  const b1 = { id: 'b1-gravacao', minLevel: 1, requires: ['f0-08-avaliacao'] };
  const b2 = { id: 'b2-reuniao', minLevel: 1, requires: ['b1-gravacao'] };
  const forum = { id: 'f1-forum', minLevel: 1, requires: ['b2-reuniao'] };
  const vazio = career([], 2);
  assert.equal(phaseUnlocked(vazio, a1, 1), true);
  assert.equal(phaseUnlocked(vazio, a2, 1), false);
  assert.equal(phaseUnlocked(vazio, forum, 10), false);
  assert.deepEqual(missingRequirements(vazio, a2), [a1.id]);

  const antigo = career([], 1);
  assert.equal(phaseUnlocked(antigo, forum, 10), true, 'save antigo mantém o acesso por nível');
  assert.equal(phaseUnlocked({ version: 2, phases: phases(['f1-forum']) }, forum, 1), true, 'fase já jogada continua aberta');

  const posIntro = career(intro, 2);
  assert.equal(phaseUnlocked(posIntro, b1, 1), true);
  assert.equal(phaseUnlocked(posIntro, b2, 1), false);
  assert.equal(phaseUnlocked(posIntro, forum, 1), false);
  assert.equal(phaseUnlocked(career([...intro, 'b1-gravacao'], 2), b2, 1), true);
  assert.equal(phaseUnlocked(career([...intro, 'b1-gravacao', 'b2-reuniao'], 2), forum, 1), true);
});

test('carreira: próximo cargo informa etapas e níveis que faltam', () => {
  const hint = nextRoleHint(career([], 2), 1);
  assert.equal(hint.role, 'Operador de montagem');
  assert.equal(hint.missing.length, 8);
  const pronto = nextRoleHint(career(intro, 2, 900), 3);
  assert.equal(pronto.role, 'Operador de corte');
  assert.deepEqual(pronto.missing, ['f1-forum', 'f6-futsal']);
  assert.equal(pronto.cutRequired, true);
});
