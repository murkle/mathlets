import test from 'node:test';
import assert from 'node:assert/strict';
import { createRng } from '../lib/random.js';
import { evaluateExpression } from '../lib/math-eval.js';
import { checkBidmasAnswer, evaluateExactInteger, generateBidmasQuestion } from '../BIDMAS/logic.js';

test('generateBidmasQuestion produces deterministic exact-integer expressions across 150 seeds', () => {
  const q1 = generateBidmasQuestion(createRng(12345));
  const q2 = generateBidmasQuestion(createRng(12345));
  assert.deepEqual(q1, q2);

  let sawBrackets = false;
  let sawIndices = false;

  for (let seed = 1; seed <= 150; seed += 1) {
    const q = generateBidmasQuestion(createRng(seed));
    assert.ok(Number.isInteger(q.answer), `Seed ${seed} must yield exact integer`);
    const evaluated = evaluateExpression(q.expression);
    assert.ok(Math.abs(evaluated - q.answer) < 1e-9, `Mismatch on seed ${seed}: ${q.expression}`);
    assert.ok(q.latex.length > 0);
    assert.ok(q.steps.length >= 1);
    if (q.hasBrackets) sawBrackets = true;
    if (q.hasIndices) sawIndices = true;
  }

  assert.ok(sawBrackets, 'Should generate expressions with brackets');
  assert.ok(sawIndices, 'Should generate expressions with indices');
});

test('evaluateExactInteger rejects division by zero and non-integers', () => {
  assert.equal(evaluateExactInteger('1/0'), null);
  assert.equal(evaluateExactInteger('5/2'), null);
  assert.equal(evaluateExactInteger('(2+3)*4'), 20);
  assert.equal(evaluateExactInteger('2-3^2'), -7);
});

test('checkBidmasAnswer requires a single evaluated integer and handles negatives', () => {
  const q = { answer: -7 };
  assert.equal(checkBidmasAnswer('-7', q).correct, true);
  assert.equal(checkBidmasAnswer(' -7 ', q).correct, true);
  assert.equal(checkBidmasAnswer('7', q).correct, false);
  assert.equal(checkBidmasAnswer('2 - 9', q).valid, false, 'Must reject unevaluated expressions');
  assert.equal(checkBidmasAnswer('', q).valid, false);
});
