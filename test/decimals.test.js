import test from 'node:test';
import assert from 'node:assert/strict';
import { createRng } from '../lib/random.js';
import { evaluateExpression } from '../lib/math-eval.js';
import {
  checkDecimalAnswer,
  formatScaledDecimal,
  generateDecimalQuestion,
} from '../Decimals/logic.js';

test('formatScaledDecimal formats exact positive and negative decimals without scientific notation', () => {
  assert.equal(formatScaledDecimal(6, 2), '0.06');
  assert.equal(formatScaledDecimal(30, 2), '0.3');
  assert.equal(formatScaledDecimal(-425, 3), '-0.425');
  assert.equal(formatScaledDecimal(120, 1), '12');
  assert.equal(formatScaledDecimal(0, 3), '0');
});

test('generateDecimalQuestion covers all 4 cases with exact numerical agreement', () => {
  const seenCases = new Set();
  for (let seed = 1; seed <= 120; seed += 1) {
    const q = generateDecimalQuestion(createRng(seed));
    seenCases.add(q.caseIndex);
    const evaluated = evaluateExpression(q.expression);
    assert.ok(
      Math.abs(evaluated - q.answer) < 1e-11,
      `Seed ${seed}: ${q.expression} evaluated to ${evaluated} vs ${q.answerText}`,
    );
    assert.equal(q.answerText.includes('e'), false, 'Answer text must not use scientific notation');
  }
  assert.deepEqual([...seenCases].sort(), [0, 1, 2, 3]);
});

test('checkDecimalAnswer accepts valid decimals including negatives and rejects unevaluated expressions', () => {
  const qPos = { answer: 0.06 };
  assert.equal(checkDecimalAnswer('0.06', qPos).correct, true);
  assert.equal(checkDecimalAnswer('.06', qPos).correct, true);
  assert.equal(checkDecimalAnswer('0.060', qPos).correct, true);
  assert.equal(checkDecimalAnswer('0.6', qPos).correct, false);
  assert.equal(checkDecimalAnswer('0.2 * 0.3', qPos).valid, false);

  // Original bug fix: negative decimal answers must work cleanly
  const qNeg = { answer: -0.35 };
  assert.equal(checkDecimalAnswer('-0.35', qNeg).correct, true);
  assert.equal(checkDecimalAnswer('', qNeg).valid, false);
});
