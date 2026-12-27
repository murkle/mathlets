import test from 'node:test';
import assert from 'node:assert/strict';
import { createRng } from '../lib/random.js';
import {
  DIMENSION_CASES,
  DIMENSION_CHOICES,
  checkDimensionAnswer,
  generateDimensionQuestion,
} from '../dimensions/logic.js';

test('DIMENSION_CASES contains all 42 original cases covering Length, Area, Volume, and None', () => {
  assert.equal(DIMENSION_CASES.length, 42);
  assert.equal(DIMENSION_CHOICES.length, 4);

  const ids = DIMENSION_CASES.map((c) => c.id);
  for (let i = 1; i <= 42; i += 1) {
    assert.equal(ids[i - 1], i);
  }

  const rng = createRng(42);
  const answerCounts = new Map();
  for (const c of DIMENSION_CASES) {
    assert.ok([1, 2, 3, 4].includes(c.answer));
    const built = c.build(rng);
    assert.ok(built.latex.length > 0);
    assert.ok(built.dimLatex.length > 0);
    assert.ok(built.reason.length > 0);
    answerCounts.set(c.answer, (answerCounts.get(c.answer) ?? 0) + 1);
  }

  // Every answer category (1, 2, 3, 4) must be well represented
  for (const ans of [1, 2, 3, 4]) {
    assert.ok((answerCounts.get(ans) ?? 0) >= 5, `Expected >= 5 cases for choice ${ans}`);
  }
});

test('generateDimensionQuestion is deterministic and checkDimensionAnswer grades choices', () => {
  const q1 = generateDimensionQuestion(createRng(777));
  const q2 = generateDimensionQuestion(createRng(777));
  assert.deepEqual(q1, q2);

  assert.equal(checkDimensionAnswer(q1.answer, q1).correct, true);
  const wrong = (q1.answer % 4) + 1;
  assert.equal(checkDimensionAnswer(wrong, q1).correct, false);
  assert.equal(checkDimensionAnswer(99, q1).valid, false);
});
