import test from 'node:test';
import assert from 'node:assert/strict';
import { createRng } from '../lib/random.js';
import {
  checkRoundingAnswer,
  formatExactDecimal,
  generateRoundingQuestion,
  roundDecimalToDp,
  roundDecimalToSf,
} from '../rounding/logic.js';

test('roundDecimalToDp and roundDecimalToSf avoid binary floating-point half-way bugs', () => {
  // Classic JS float trap: 1.005 * 100 === 100.49999999999999 -> must round UP to 1.01
  assert.equal(roundDecimalToDp('1.005', 2), '1.01');
  assert.equal(roundDecimalToDp('2.675', 2), '2.68');
  assert.equal(roundDecimalToDp('3456.7', -2), '3500');
  assert.equal(roundDecimalToDp('3449.9', -2), '3400');
  assert.equal(roundDecimalToDp('12.49', 0), '12');
  assert.equal(roundDecimalToDp('12.5', 0), '13');

  assert.equal(roundDecimalToSf('0.004567', 2), '0.0046');
  assert.equal(roundDecimalToSf('9.96', 2), '10');
  assert.equal(roundDecimalToSf('380011.875', 2), '380000');
  assert.equal(roundDecimalToSf('0', 2), '0');
  assert.equal(formatExactDecimal(125n, -4), '0.0125');
});

test('generateRoundingQuestion produces only rounding at Level 0 and includes bounds at Level 1', () => {
  const l0Kinds = new Set();
  for (let seed = 1; seed <= 80; seed += 1) {
    const q = generateRoundingQuestion(createRng(seed), '0');
    l0Kinds.add(q.kind);
    assert.equal(q.mode, 'single');
    assert.equal(q.valueText.includes('e'), false);
    assert.equal(q.answerText.includes('e'), false);
    assert.notEqual(q.answerText, q.valueText);
  }
  assert.deepEqual([...l0Kinds].sort(), ['dp', 'sf']);

  const l1Kinds = new Set();
  for (let seed = 1; seed <= 120; seed += 1) {
    const q = generateRoundingQuestion(createRng(seed), '1');
    l1Kinds.add(q.kind);
    if (q.mode === 'bounds') {
      assert.ok(q.lower < Number(q.valueText));
      assert.ok(q.upper > Number(q.valueText));
      assert.ok(Math.abs((q.lower + q.upper) / 2 - Number(q.valueText)) < 1e-9);
    }
  }
  assert.deepEqual([...l1Kinds].sort(), ['bounds', 'dp', 'sf']);
});

test('checkRoundingAnswer rejects empty input (original ""*1==0 bug) and checks bounds independently', () => {
  const qSingle = { mode: 'single', answer: 0 };
  assert.equal(checkRoundingAnswer('', qSingle).valid, false);
  assert.equal(checkRoundingAnswer('0', qSingle).correct, true);

  const qBounds = { mode: 'bounds', lower: 3.35, upper: 3.45 };
  assert.equal(checkRoundingAnswer({ lower: '3.35', upper: '3.45' }, qBounds).correct, true);
  assert.equal(checkRoundingAnswer({ lower: '3.35', upper: '' }, qBounds).valid, false);

  const loOnly = checkRoundingAnswer({ lower: '3.35', upper: '3.5' }, qBounds);
  assert.equal(loOnly.correct, false);
  assert.match(loOnly.message, /lower bound is correct/i);

  const hiOnly = checkRoundingAnswer({ lower: '3.3', upper: '3.45' }, qBounds);
  assert.equal(hiOnly.correct, false);
  assert.match(hiOnly.message, /upper bound is correct/i);
});
