import test from 'node:test';
import assert from 'node:assert/strict';
import { createRng } from '../lib/random.js';
import {
  checkSimplifyAnswer,
  generateSimplifyQuestion,
  simplifyBivariateTerms,
} from '../simplifying/logic.js';

test('simplifyBivariateTerms produces canonical simplified expressions', () => {
  assert.equal(
    simplifyBivariateTerms([
      { coeff: 5, px: 1, py: 0 },
      { coeff: -8, px: 1, py: 0 },
    ]).latex,
    '-3x',
  );
  assert.equal(
    simplifyBivariateTerms([
      { coeff: 3, px: 1, py: 0 },
      { coeff: -3, px: 1, py: 0 },
    ]).latex,
    '0',
  );
  assert.equal(
    simplifyBivariateTerms([
      { coeff: 2, px: 1, py: 0 },
      { coeff: -1, px: 0, py: 1 },
      { coeff: 4, px: 1, py: 0 },
    ]).latex,
    '6x - y',
  );
});

test('generateSimplifyQuestion covers all 15 cases across Levels 0, 1, 2 and self-checks cleanly', () => {
  const seenL2 = new Set();
  for (let seed = 1; seed <= 250; seed += 1) {
    const q0 = generateSimplifyQuestion(createRng(seed), '0');
    assert.ok(q0.caseIndex >= 0 && q0.caseIndex <= 10);

    const q2 = generateSimplifyQuestion(createRng(seed), '2');
    seenL2.add(q2.caseIndex);
    assert.ok(q2.caseIndex >= 0 && q2.caseIndex <= 14);

    if (q2.cannotSimplify) {
      assert.equal(checkSimplifyAnswer('__CANNOT_SIMPLIFY__', q2).correct, true);
      assert.equal(checkSimplifyAnswer('n', q2).correct, true);
    } else {
      assert.equal(
        checkSimplifyAnswer(q2.answerLatex, q2).correct,
        true,
        `Self-check failed on case ${q2.caseIndex} (${q2.latex} -> ${q2.answerLatex})`,
      );
    }
  }
  assert.equal(seenL2.size, 15, 'All 15 simplifying cases must be reachable at Level 3');
});

test('checkSimplifyAnswer enforces fully simplified form and rejects brackets, *, 1x, and uncollected terms', () => {
  const q1 = {
    cannotSimplify: false,
    expectedTermCount: 1,
    canonicalExpr: '12*x^2',
  };
  assert.equal(checkSimplifyAnswer('12x^2', q1).correct, true);
  assert.equal(checkSimplifyAnswer('12x^{2}', q1).correct, true);
  assert.equal(checkSimplifyAnswer('12*x^2', q1).correct, false);
  assert.equal(checkSimplifyAnswer('(3x)(4x)', q1).correct, false);
  assert.equal(checkSimplifyAnswer('6x^2 + 6x^2', q1).correct, false);

  const qUnit = {
    cannotSimplify: false,
    expectedTermCount: 1,
    canonicalExpr: 'x',
  };
  assert.equal(checkSimplifyAnswer('x', qUnit).correct, true);
  assert.equal(checkSimplifyAnswer('1x', qUnit).correct, false);
  assert.equal(checkSimplifyAnswer('x^1', qUnit).correct, false);

  const qUnlike = { cannotSimplify: true, expectedTermCount: -1, canonicalExpr: null };
  assert.equal(checkSimplifyAnswer('__CANNOT_SIMPLIFY__', qUnlike).correct, true);
  assert.equal(checkSimplifyAnswer('3x + 2y', qUnlike).correct, false);
});
