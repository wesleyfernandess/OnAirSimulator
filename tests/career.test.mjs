// Progressão de cargos: assistente -> operador -> cargos técnicos.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CAREER_ROLES, roleFor, nextRole } from '../src/data/career.js';

const career = (tutorial = false) => ({ version: 1, xp: 0, phases: tutorial ? { 'f0-tutorial': { bestStars: 1 } } : {} });

test('carreira: começa como assistente de montagem', () => {
  assert.equal(roleFor(career(false), 1), 'Assistente de montagem');
  assert.equal(roleFor(null, 1), 'Assistente de montagem');
});

test('carreira: concluir o tutorial promove a operador de montagem mesmo com nível 1', () => {
  assert.equal(roleFor(career(true), 1), 'Operador de montagem');
});

test('carreira: níveis avançados sobem a cargos técnicos', () => {
  assert.equal(roleFor(career(true), 3), 'Operador de corte');
  assert.equal(roleFor(career(true), 5), 'Técnico de vídeo');
  assert.equal(roleFor(career(true), 7), 'Coordenador técnico');
  assert.equal(roleFor(career(true), 10), 'Diretor técnico');
});

test('carreira: lista de cargos é única, ordenada e tem próximo', () => {
  assert.ok(CAREER_ROLES.length >= 6);
  assert.equal(new Set(CAREER_ROLES.map((r) => r.name)).size, CAREER_ROLES.length);
  for (let i = 1; i < CAREER_ROLES.length; i++) {
    assert.ok(CAREER_ROLES[i].minLevel > CAREER_ROLES[i - 1].minLevel);
  }
  assert.equal(nextRole('Assistente de montagem').name, 'Operador de montagem');
  assert.equal(nextRole('Diretor técnico'), null);
});
