import test from 'node:test';
import assert from 'node:assert/strict';
import { createRng } from '../lib/random.js';
import {
  checkSurdAnswer,
  generateSurdQuestion,
  isSquareFree,
  normalizeSurdInput,
} from '../Surds/logic.js';

test('isSquareFree correctly classifies square-free vs divisible-by-square integers', () => {
  assert.equal(isSquareFree(2), true);
  assert.equal(isSquareFree(6), true);
  assert.equal(isSquareFree(15), true);
  assert.equal(isSquareFree(4), false);
  assert.equal(isSquareFree(12), false);
  assert.equal(isSquareFree(18), false);
});

test('generateSurdQuestion covers all 7 cases with exact simplified answers', () => {
  const seen = new Set();
  for (let seed = 1; seed <= 150; seed += 1) {
    const q = generateSurdQuestion(createRng(seed));
    seen.add(q.caseIndex);
    assert.ok(Number.isFinite(q.numericAnswer));
    assert.equal(checkSurdAnswer(q.answerLatex, q).correct, true, `Self-check failed on seed ${seed}`);
  }
  assert.deepEqual([...seen].sort((a, b) => a - b), [1, 2, 3, 4, 5, 6, 7]);
});

test('checkSurdAnswer enforces simplified & rationalised surd forms', () => {
  // sqrt(12) -> 2 sqrt(3)
  const qSimp = {
    numericAnswer: 2 * Math.sqrt(3),
    expectInteger: false,
    expectFraction: false,
  };
  assert.equal(checkSurdAnswer('2\\sqrt{3}', qSimp).correct, true);
  assert.equal(checkSurdAnswer('2√3', qSimp).correct, true);
  assert.equal(checkSurdAnswer('2*sqrt(3)', qSimp).correct, true);

  // Unsimplified sqrt(12) has same numeric value but must be rejected
  const unsimp = checkSurdAnswer('\\sqrt{12}', qSimp);
  assert.equal(unsimp.correct, false);
  assert.match(unsimp.message, /not fully simplified/i);

  // Rationalise 3 / sqrt(5) -> 3 sqrt(5) / 5
  const qRat = {
    numericAnswer: (3 * Math.sqrt(5)) / 5,
    expectInteger: false,
    expectFraction: true,
  };
  assert.equal(checkSurdAnswer('\\frac{3\\sqrt{5}}{5}', qRat).correct, true);
  assert.equal(checkSurdAnswer('3√5/5', qRat).correct, true);

  // Unrationalised 3/sqrt(5) must be rejected with clear hint
  const unrat = checkSurdAnswer('3/\\sqrt{5}', qRat);
  assert.equal(unrat.correct, false);
  assert.match(unrat.message, /rationalise/i);

  // Integer case: sqrt(5) * sqrt(5) = 5
  const qInt = { numericAnswer: 5, expectInteger: true, expectFraction: false };
  assert.equal(checkSurdAnswer('5', qInt).correct, true);
  assert.equal(checkSurdAnswer('\\sqrt{25}', qInt).correct, false);
  assert.equal(normalizeSurdInput('2√5'), '2sqrt(5)');
});
