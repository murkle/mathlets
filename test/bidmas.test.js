import test from 'node:test';
import assert from 'node:assert/strict';
import { createRng } from '../lib/random.js';
import { evaluateExpression } from '../lib/math-eval.js';
import { checkBidmasAnswer, evaluateExactInteger, generateBidmasQuestion } from '../BIDMAS/logic.js';

test('generateBidmasQuestion produces deterministic exact-integer expressions across 500 seeds covering all GCSE families', () => {
  const q1 = generateBidmasQuestion(createRng(12345));
  const q2 = generateBidmasQuestion(createRng(12345));
  assert.deepEqual(q1, q2);

  let sawBrackets = false;
  let sawIndices = false;
  let sawCubes = false;
  let sawRoots = false;
  let sawNegBase = false;
  let sawFractionBar = false;

  for (let seed = 1; seed <= 500; seed += 1) {
    const q = generateBidmasQuestion(createRng(seed));
    assert.ok(Number.isInteger(q.answer), `Seed ${seed} must yield exact integer, got ${q.answer}`);
    const evaluated = evaluateExpression(q.expression);
    assert.ok(
      Number.isFinite(evaluated) && Math.abs(evaluated - q.answer) < 1e-9,
      `Mismatch on seed ${seed}: ${q.expression} evaluated to ${evaluated}, expected ${q.answer}`,
    );
    assert.ok(q.latex.length > 0);
    assert.ok(q.steps.length >= 1);
    assert.equal(checkBidmasAnswer(String(q.answer), q).correct, true);
    if (q.hasBrackets) sawBrackets = true;
    if (q.hasIndices) sawIndices = true;
    if (q.hasCubes) sawCubes = true;
    if (q.hasRoots) sawRoots = true;
    if (q.hasNegBase) sawNegBase = true;
    if (q.hasFractionBar) sawFractionBar = true;
  }

  assert.ok(sawBrackets, 'Should generate expressions with brackets');
  assert.ok(sawIndices, 'Should generate expressions with indices');
  assert.ok(sawCubes, 'Should generate expressions with cubes');
  assert.ok(sawRoots, 'Should generate expressions with square roots');
  assert.ok(sawNegBase, 'Should generate negative-base power traps');
  assert.ok(sawFractionBar, 'Should generate fraction-bar implicit-bracket expressions');
});

test('evaluateExactInteger rejects division by zero and non-integers and respects -a^2 vs (-a)^2', () => {
  assert.equal(evaluateExactInteger('1/0'), null);
  assert.equal(evaluateExactInteger('5/2'), null);
  assert.equal(evaluateExactInteger('(2+3)*4'), 20);
  assert.equal(evaluateExactInteger('2-3^2'), -7);
  assert.equal(evaluateExactInteger('-3^2+4*2'), -1);
  assert.equal(evaluateExactInteger('(-3)^2+4*2'), 17);
  assert.equal(evaluateExactInteger('10-(-2)^3'), 18);
  assert.equal(evaluateExactInteger('2*sqrt(3^2+4^2)-3'), 7);
});

test('checkBidmasAnswer requires a single evaluated integer and handles negatives', () => {
  const q = { answer: -7 };
  assert.equal(checkBidmasAnswer('-7', q).correct, true);
  assert.equal(checkBidmasAnswer(' -7 ', q).correct, true);
  assert.equal(checkBidmasAnswer('7', q).correct, false);
  assert.equal(checkBidmasAnswer('2 - 9', q).valid, false, 'Must reject unevaluated expressions');
  assert.equal(checkBidmasAnswer('', q).valid, false);
});
