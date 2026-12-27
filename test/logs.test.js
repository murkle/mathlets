import test from 'node:test';
import assert from 'node:assert/strict';
import { createRng } from '../lib/random.js';
import { evaluateExpression } from '../lib/math-eval.js';
import {
  LOG_FIXED_CASES,
  checkLogAnswer,
  formatRationalLatex,
  generateLogQuestion,
} from '../Logs/logic.js';

test('all fixed logarithm cases satisfy base^answer = arg exactly', () => {
  for (const group of LOG_FIXED_CASES) {
    assert.ok(group.base >= 2);
    for (const item of group.items) {
      const argVal = evaluateExpression(item.arg);
      const exactAnswer = item.num / item.den;
      const reconstructed = group.base ** exactAnswer;
      assert.ok(
        Math.abs(reconstructed - argVal) < 1e-9,
        `log_${group.base}(${item.arg}) expected ${exactAnswer}`,
      );
    }
  }
});

test('generateLogQuestion covers all 12 cases and never generates base = 1 (original bug fix)', () => {
  const seenCases = new Set();
  for (let seed = 1; seed <= 300; seed += 1) {
    const q = generateLogQuestion(createRng(seed));
    seenCases.add(q.caseIndex);
    assert.ok(q.base >= 2, `Base must be >= 2 (got ${q.base} on seed ${seed})`);
    assert.equal(typeof q.arg, 'string', 'arg must always be a string');
    assert.ok(Number.isFinite(q.answer), `Answer must be finite (seed ${seed})`);
    const argVal = evaluateExpression(q.arg);
    assert.ok(Math.abs(q.base ** q.answer - argVal) < 1e-9);
  }
  assert.equal(seenCases.size, 12, 'All 12 logarithm cases should be reachable');
});

test('checkLogAnswer accepts integers, plain fractions, LaTeX fractions, and decimals', () => {
  const qHalf = { answer: -0.5, answerDen: 2 };
  assert.equal(checkLogAnswer('-1/2', qHalf).correct, true);
  assert.equal(checkLogAnswer('-0.5', qHalf).correct, true);
  assert.equal(checkLogAnswer('-\\frac{1}{2}', qHalf).correct, true);
  assert.equal(checkLogAnswer('0.5', qHalf).correct, false);

  const qThird = { answer: 2 / 3, answerDen: 3 };
  assert.equal(checkLogAnswer('2/3', qThird).correct, true);
  assert.equal(checkLogAnswer('\\frac{2}{3}', qThird).correct, true);
  assert.equal(checkLogAnswer('0.67', qThird).correct, false);
  assert.equal(checkLogAnswer('', qThird).valid, false);

  assert.equal(formatRationalLatex(-1, 2), '-\\frac{1}{2}');
  assert.equal(formatRationalLatex(2, 3), '\\frac{2}{3}');
  assert.equal(formatRationalLatex(-3, 1), '-3');
});
