import test from 'node:test';
import assert from 'node:assert/strict';
import { createRng } from '../lib/random.js';
import {
  checkPercentageAnswer,
  evaluatePercentageWorking,
  generatePercentageQuestion,
} from '../Percentages/logic.js';

test('generatePercentageQuestion covers cases 0..4 at Level 0 and all 0..7 at Level 1 without typos or raw floats', () => {
  const l0Cases = new Set();
  for (let seed = 1; seed <= 120; seed += 1) {
    const q = generatePercentageQuestion(createRng(seed), '0');
    l0Cases.add(q.caseIndex);
    assert.ok(q.caseIndex >= 0 && q.caseIndex <= 4);
    assert.ok(Number.isFinite(q.answer));
  }
  assert.deepEqual([...l0Cases].sort((a, b) => a - b), [0, 1, 2, 3, 4]);

  const l1Cases = new Set();
  for (let seed = 1; seed <= 200; seed += 1) {
    const q = generatePercentageQuestion(createRng(seed), '1');
    l1Cases.add(q.caseIndex);
    // Original Case 6 typo fix: must say "decreased by", never "is d by"
    assert.equal(q.promptText.includes('is d by'), false);
    // Original Case 5 float formatting fix: no 000000000005 tails
    assert.equal(/\d{6,}/.test(q.promptText), false, `Unformatted float in "${q.promptText}"`);
  }
  assert.deepEqual([...l1Cases].sort((a, b) => a - b), [0, 1, 2, 3, 4, 5, 6, 7]);
});

test('evaluatePercentageWorking and checkPercentageAnswer support working expressions, currency symbols, and compound interest', () => {
  // Working expression with exponent (compound interest)
  const qCompound = { answer: 200 * 1.05 ** 4, tolerance: 0.01 };
  assert.equal(checkPercentageAnswer('200 * 1.05^4', qCompound).correct, true);
  assert.equal(checkPercentageAnswer('200 * (1 + 0.05)^4', qCompound).correct, true);
  assert.equal(checkPercentageAnswer('£243.10', qCompound).correct, true);
  assert.equal(checkPercentageAnswer('$243.10', qCompound).correct, true);
  assert.equal(checkPercentageAnswer('240', qCompound).correct, false);

  // Reverse percentage fraction working
  const qReverse = { answer: 200, tolerance: 0.01 };
  assert.equal(checkPercentageAnswer('\\frac{230}{1.15}', qReverse).correct, true);
  assert.equal(checkPercentageAnswer('230 / (1 + 0.15)', qReverse).correct, true);
  assert.equal(checkPercentageAnswer('', qReverse).valid, false);

  const live = evaluatePercentageWorking('£150 * 1.2');
  assert.equal(live.valid, true);
  assert.equal(live.value, 180);
  assert.equal(live.formatted, '180');
});
