import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createExerciseStore,
  createMemoryStorage,
  listSavedLevels,
  loadPreference,
  makeStorageKey,
  savePreference,
} from '../lib/storage.js';

test('makeStorageKey scopes keys cleanly per mathlet and level', () => {
  assert.equal(makeStorageKey('circle-theorems', 'mixed'), 'mathlets:v1:circle-theorems:mixed');
  assert.equal(makeStorageKey('equations', 2), 'mathlets:v1:equations:2');
  assert.notEqual(
    makeStorageKey('circle-theorems', '1'),
    makeStorageKey('circle-theorems', '2'),
  );
  assert.notEqual(
    makeStorageKey('circle-theorems', 'default'),
    makeStorageKey('equations', 'default'),
  );
});

test('createExerciseStore preserves question seed and progress across simulated reloads', () => {
  const backend = createMemoryStorage();
  const firstVisit = createExerciseStore('circle-theorems', 'mixed', { backend });

  const initial = firstVisit.ensureSeed(() => 777123);
  assert.equal(initial.seed, 777123);
  firstVisit.update({ correct: 4, attempted: 5, streak: 3, bestStreak: 3 });

  // Simulate full page reload by creating a brand-new store instance on the same backend
  const afterReload = createExerciseStore('circle-theorems', 'mixed', { backend });
  const restored = afterReload.ensureSeed(() => 999999);

  assert.equal(restored.seed, initial.seed, 'Reload must keep the existing seed');
  assert.equal(restored.correct, 4);
  assert.equal(restored.attempted, 5);
  assert.equal(restored.streak, 3);
  assert.equal(restored.bestStreak, 3);
});

test('levels and mathlets maintain completely isolated persisted state', () => {
  const backend = createMemoryStorage();
  const ctMixed = createExerciseStore('circle-theorems', 'mixed', { backend });
  const ctCase6 = createExerciseStore('circle-theorems', '6', { backend });
  const eqLevel1 = createExerciseStore('equations', '1', { backend });

  ctMixed.ensureSeed(() => 100);
  ctCase6.ensureSeed(() => 200);
  eqLevel1.ensureSeed(() => 300);

  ctMixed.update({ correct: 10 });
  assert.equal(ctCase6.load().correct, 0);
  assert.equal(eqLevel1.load().correct, 0);

  assert.deepEqual(listSavedLevels('circle-theorems', backend), ['6', 'mixed']);
  assert.deepEqual(listSavedLevels('equations', backend), ['1']);
});

test('createExerciseStore recovers gracefully from corrupted JSON', () => {
  const backend = createMemoryStorage();
  const store = createExerciseStore('circle-theorems', 'mixed', { backend });
  backend.setItem(store.key, '{corrupt json');

  const state = store.load();
  assert.equal(state.seed, null);
  assert.equal(state.correct, 0);
  assert.equal(state.attempted, 0);
});

test('global preferences save and load cleanly', () => {
  const backend = createMemoryStorage();
  assert.equal(loadPreference('keypad', false, backend), false);
  savePreference('keypad', true, backend);
  assert.equal(loadPreference('keypad', false, backend), true);
});
