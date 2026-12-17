import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG } from '../src/data/equipment.js';
import { TUTORIAL, TUTORIAL_CONTRACT, tutorialText, tutorialStepById, tutorialNext, stepDone, freshTutorialState } from '../src/data/tutorial.js';

test('tutorial: contrato e oito etapas progressivas', () => {
  assert.equal(TUTORIAL_CONTRACT, 'onair.tutorial/1');
  assert.equal(TUTORIAL.length, 8);
  assert.deepEqual(TUTORIAL.map((s) => s.id), ['a1','a2','a3','a4','a5','a6','a7','a8']);
  assert.equal(tutorialNext('a7').id, 'a8');
  assert.equal(tutorialNext('a8'), null);
});

test('tutorial: idiomas oficiais', () => {
  for (const s of TUTORIAL) {
    for (const key of ['title', 'goal', 'hint']) {
      assert.ok(s[key].pt && s[key].en && s[key].es, `${s.id}/${key} incompleto`);
    }
  }
  assert.equal(tutorialText(TUTORIAL[0].title, 'en'), 'Power first');
});

test('tutorial: portas e equipamentos existem na main', () => {
  const state = freshTutorialState();
  const types = new Map(state.devices.map((d) => [d.uid, d.type]));
  for (const s of TUTORIAL) {
    for (const ref of [s.from, s.to]) {
      const type = types.get(ref.uid);
      assert.ok(type, `${s.id}: uid ${ref.uid} ausente`);
      assert.ok(CATALOG[type].ports.some((p) => p.id === ref.port), `${s.id}: porta ${ref.port} ausente em ${type}`);
    }
  }
});

test('tutorial: valida ações reais pelo estado', () => {
  const s = freshTutorialState(), step = TUTORIAL[0];
  assert.equal(stepDone(s, step), false);
  s.cables.push({ id: 'x', type: 'ac', from: { ...step.from }, to: { ...step.to } });
  assert.equal(stepDone(s, step), true);
});

test('tutorial: aceita lente por slot físico quando disponível', () => {
  const s = freshTutorialState(), step = tutorialStepById('a2');
  const host = s.devices.find((d) => d.uid === 'mirror#1');
  host.accessories = [{ uid: 'lente@mirror#1', slotId: 'lens', type: 'lente' }];
  assert.equal(stepDone(s, step), true);
});
