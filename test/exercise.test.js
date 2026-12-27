import test from 'node:test';
import assert from 'node:assert/strict';
import { bindQuickAdvance, createExerciseController } from '../lib/exercise.js';
import { createMemoryStorage } from '../lib/storage.js';

function makeController(backend, level = 'mixed', onStateChange) {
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
    onStateChange,
  });
}

function makeFakeButton(initialText = 'Check Answer') {
  const classes = new Set(['btn', 'btn--primary']);
  const attrs = new Map();
  const listeners = new Map();
  let focused = false;
  return {
    tagName: 'BUTTON',
    textContent: initialText,
    classList: {
      add(c) { classes.add(c); },
      remove(c) { classes.delete(c); },
      contains(c) { return classes.has(c); },
      toggle(c, force) {
        if (force === undefined) {
          if (classes.has(c)) classes.delete(c);
          else classes.add(c);
        } else if (force) {
          classes.add(c);
        } else {
          classes.delete(c);
        }
      },
    },
    setAttribute(k, v) { attrs.set(k, String(v)); },
    getAttribute(k) { return attrs.get(k) ?? null; },
    addEventListener(type, fn) { listeners.set(type, fn); },
    removeEventListener(type) { listeners.delete(type); },
    click() { return listeners.get('click')?.(); },
    focus() { focused = true; },
    isFocused: () => focused,
    closest(selector) {
      return selector.includes('button') ? this : null;
    },
  };
}

function makeFakeDocument() {
  const listeners = [];
  return {
    addEventListener(type, fn, capture) {
      listeners.push({ type, fn, capture: Boolean(capture) });
    },
    removeEventListener(type, fn, capture) {
      const idx = listeners.findIndex(
        (l) => l.type === type && l.fn === fn && l.capture === Boolean(capture),
      );
      if (idx >= 0) listeners.splice(idx, 1);
    },
    async dispatchKeydown(evt) {
      for (const l of listeners.filter((x) => x.type === 'keydown')) {
        await l.fn(evt);
      }
    },
  };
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

test('bindQuickAdvance morphs Check Answer to New Question on correct answer and advances on second Enter', async () => {
  const backend = createMemoryStorage();
  const checkBtn = makeFakeButton('Check Answer');
  const nextBtn = makeFakeButton('New Question →');
  const fakeDoc = makeFakeDocument();
  let clock = 1000;
  let currentInput = '';
  let quick = null;

  const ctrl = makeController(backend, 'mixed', (snap) => {
    quick?.sync(snap);
  });

  quick = bindQuickAdvance({
    controller: ctrl,
    checkBtn,
    nextBtn,
    onSubmit: () => ctrl.submitAnswer(currentInput),
    onNext: async () => {
      currentInput = '';
      await ctrl.nextQuestion();
    },
    targetDocument: fakeDoc,
    now: () => clock,
  });

  const q1 = await ctrl.init();
  assert.equal(checkBtn.textContent, 'Check Answer');
  assert.equal(checkBtn.classList.contains('btn--primary'), true);
  assert.equal(checkBtn.classList.contains('btn--success'), false);

  // Wrong answer keeps button as "Check Answer" and second Enter does NOT advance
  currentInput = String(q1.question.answer + 1);
  await quick.submit();
  assert.equal(ctrl.getSnapshot().feedback.status, 'incorrect');
  assert.equal(checkBtn.textContent, 'Check Answer');
  assert.equal(checkBtn.classList.contains('btn--success'), false);

  clock += 400;
  await fakeDoc.dispatchKeydown({ key: 'Enter', target: { closest: () => null }, preventDefault() {} });
  assert.equal(ctrl.getSnapshot().state.questionNumber, 1);

  // First Enter with correct answer marks correct & morphs button to "New Question →"
  clock += 400;
  currentInput = String(q1.question.answer);
  await quick.submit();
  assert.equal(ctrl.getSnapshot().feedback.status, 'correct');
  assert.equal(checkBtn.textContent, 'New Question →');
  assert.equal(checkBtn.classList.contains('btn--success'), true);
  assert.equal(checkBtn.classList.contains('btn--primary'), false);
  assert.equal(checkBtn.getAttribute('data-action'), 'next');

  // Same physical Enter keystroke also firing document keydown 5ms later must NOT double-advance
  clock += 5;
  await fakeDoc.dispatchKeydown({ key: 'Enter', target: { closest: () => null }, preventDefault() {} });
  assert.equal(ctrl.getSnapshot().state.questionNumber, 1);

  // Pressing Enter while focused on another button/link/select must NOT hijack it
  clock += 400;
  await fakeDoc.dispatchKeydown({
    key: 'Enter',
    target: { closest: (sel) => (sel.includes('button') ? {} : null) },
    preventDefault() {},
  });
  assert.equal(ctrl.getSnapshot().state.questionNumber, 1);

  // Pressing Enter a second time (after cooldown) on body/editor advances to Question #2 and restores button
  clock += 400;
  let prevented = false;
  let stopped = false;
  await fakeDoc.dispatchKeydown({
    key: 'Enter',
    target: { closest: () => null },
    preventDefault() { prevented = true; },
    stopPropagation() { stopped = true; },
  });
  assert.equal(prevented, true);
  assert.equal(stopped, true);
  assert.equal(ctrl.getSnapshot().state.questionNumber, 2);
  assert.equal(checkBtn.textContent, 'Check Answer');
  assert.equal(checkBtn.classList.contains('btn--primary'), true);
  assert.equal(checkBtn.classList.contains('btn--success'), false);

  // Clicking the morphed button also advances to Question #3
  const q2 = ctrl.getSnapshot();
  currentInput = String(q2.question.answer);
  await checkBtn.click();
  assert.equal(checkBtn.textContent, 'New Question →');
  assert.equal(ctrl.getSnapshot().state.questionNumber, 2);

  await checkBtn.click();
  assert.equal(ctrl.getSnapshot().state.questionNumber, 3);
  assert.equal(checkBtn.textContent, 'Check Answer');

  quick.destroy();
});
