import test from 'node:test';
import assert from 'node:assert/strict';
import { createExerciseController } from '../lib/exercise.js';
import { createMemoryStorage } from '../lib/storage.js';

function makeController(backend, level = 'mixed') {
  return createExerciseController({
    mathletId: 'demo-mathlet',
    level,
    backend,
    generateQuestion({ seed, rng, level: activeLevel }) {
      const a = rng.int(10, 50);
      const b = rng.int(1, 20);
      return {
        seed,
        level: activeLevel,
        prompt: `${a} + ${b}`,
        answer: a + b,
      };
    },
  });
}

test('ExerciseController preserves seed and question identically across page reloads', async () => {
  const backend = createMemoryStorage();
  const c1 = makeController(backend, 'mixed');
  const snap1 = await c1.init();

  // Simulate full browser reload with a brand-new controller sharing the same storage
  const c2 = makeController(backend, 'mixed');
  const snap2 = await c2.init();

  assert.equal(snap2.state.seed, snap1.state.seed);
  assert.deepEqual(snap2.question, snap1.question);
});

test('ExerciseController tracks score, streaks, hints, nextQuestion, and isolated levels', async () => {
  const backend = createMemoryStorage();
  const ctrl = makeController(backend, 'level-1');
  const initial = await ctrl.init();

  // Invalid input does not affect attempts
  const invalid = ctrl.submitAnswer('   ');
  assert.equal(invalid.status, 'invalid');
  assert.equal(ctrl.getSnapshot().state.attempted, 0);

  // Wrong answer increments attempted and resets streak
  const wrong = ctrl.submitAnswer(String(initial.question.answer + 5));
  assert.equal(wrong.status, 'incorrect');
  assert.equal(ctrl.getSnapshot().state.attempted, 1);
  assert.equal(ctrl.getSnapshot().state.correct, 0);
  assert.equal(ctrl.getSnapshot().state.streak, 0);

  // Hint reveals hint flag without altering score
  ctrl.showHint();
  assert.equal(ctrl.getSnapshot().hintVisible, true);

  // Correct answer updates score, streak, bestStreak, and reveals solution
  const ok = ctrl.submitAnswer(String(initial.question.answer));
  assert.equal(ok.status, 'correct');
  assert.equal(ctrl.getSnapshot().state.attempted, 2);
  assert.equal(ctrl.getSnapshot().state.correct, 1);
  assert.equal(ctrl.getSnapshot().state.streak, 1);
  assert.equal(ctrl.getSnapshot().state.bestStreak, 1);
  assert.equal(ctrl.getSnapshot().solutionVisible, true);

  // Re-submitting after already solved does not double-count score
  const dup = ctrl.submitAnswer(String(initial.question.answer));
  assert.equal(dup.alreadyAnswered, true);
  assert.equal(ctrl.getSnapshot().state.correct, 1);

  // Advancing generates a new distinct seed and persists it
  const nextSnap = await ctrl.nextQuestion();
  assert.notEqual(nextSnap.state.seed, initial.state.seed);
  assert.equal(nextSnap.state.questionNumber, 2);
  assert.equal(nextSnap.state.answeredCurrent, false);

  // Switching to level-2 isolates score & seed, switching back restores level-1
  const l2Snap = await ctrl.setLevel('level-2');
  assert.equal(l2Snap.state.attempted, 0);
  assert.equal(l2Snap.state.correct, 0);

  const backToL1 = await ctrl.setLevel('level-1');
  assert.equal(backToL1.state.seed, nextSnap.state.seed);
  assert.equal(backToL1.state.correct, 1);

  // Reset clears current level progress
  const afterReset = await ctrl.resetProgress();
  assert.equal(afterReset.state.attempted, 0);
  assert.equal(afterReset.state.correct, 0);
  assert.equal(afterReset.state.streak, 0);
});
