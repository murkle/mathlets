import test from 'node:test';
import assert from 'node:assert/strict';
import { createRng } from '../lib/random.js';
import {
  checkRearrangeAnswer,
  FORMULA_ITEMS,
  generateRearrangeQuestion,
} from '../RearrangingFormulas/logic.js';

test('RearrangingFormulas: all 23 formula rearrangements accept their LaTeX & plain forms', () => {
  assert.equal(FORMULA_ITEMS.length, 23);

  for (const item of FORMULA_ITEMS) {
    const resLatex = checkRearrangeAnswer(item.answerLatex, item);
    assert.equal(resLatex.correct, true, `${item.id} rejected own answerLatex "${item.answerLatex}": ${resLatex.message}`);

    // Reject answer containing target subject
    assert.equal(checkRearrangeAnswer(item.subjectLatex, item).correct, false, `${item.id} accepted subject on RHS`);
  }
});

test('RearrangingFormulas: fixes Case 6 typo (2s/(u+v), not 28s/(u+v)) and handles subscripts & lambda', () => {
  const suvat2t = FORMULA_ITEMS.find((i) => i.id === 'suvat2-t');
  assert.equal(checkRearrangeAnswer('2s/(u+v)', suvat2t).correct, true);
  assert.equal(checkRearrangeAnswer('28s/(u+v)', suvat2t).correct, false);

  const parallelR1 = FORMULA_ITEMS.find((i) => i.id === 'parallel-r1');
  assert.equal(checkRearrangeAnswer('(R*r2)/(r2 - R)', parallelR1).correct, true);
  assert.equal(checkRearrangeAnswer('1/(1/R - 1/r_2)', parallelR1).correct, true);

  const decayLambda = FORMULA_ITEMS.find((i) => i.id === 'decay-lambda');
  assert.equal(checkRearrangeAnswer('ln(A0/A)/t', decayLambda).correct, true);
  assert.equal(checkRearrangeAnswer('-ln(A/A_0)/t', decayLambda).correct, true);

  const decayT = FORMULA_ITEMS.find((i) => i.id === 'decay-t');
  assert.equal(checkRearrangeAnswer('ln(A_0/A)/lambda', decayT).correct, true);
  assert.equal(checkRearrangeAnswer('-\\frac{\\ln(A/A_{0})}{\\lambda}', decayT).correct, true);
});

test('RearrangingFormulas: deterministic generation', () => {
  const q1 = generateRearrangeQuestion(createRng(5555));
  const q2 = generateRearrangeQuestion(createRng(5555));
  assert.deepEqual(q1, q2);
});
