import test from 'node:test';
import assert from 'node:assert/strict';
import { createRng } from '../lib/random.js';
import {
  buildFactoriseCase,
  CANNOT_FACTORISE_TOKEN,
  checkFactoriseAnswer,
  generateFactoriseQuestion,
} from '../factorise/logic.js';

test('Factorise: all 26 cases (0–25) generate valid questions and accept their exact factorisations', () => {
  for (let c = 0; c <= 25; c += 1) {
    const rng = createRng(2000 + c * 31);
    const q = buildFactoriseCase(rng, c, 3);
    assert.ok(q.latex.length > 0, `case ${c} missing latex`);

    if (q.cannotBeFactorised) {
      assert.equal(checkFactoriseAnswer(CANNOT_FACTORISE_TOKEN, q).correct, true);
      assert.equal(checkFactoriseAnswer('n', q).correct, true);
      assert.equal(checkFactoriseAnswer('x^2 + 1', q).correct, false);
    } else {
      const res = checkFactoriseAnswer(q.answerLatex, q);
      assert.equal(
        res.correct,
        true,
        `case ${c} rejected own answerLatex "${q.answerLatex}": ${res.message}`,
      );
      // Expanded form alone must be rejected as not factorised
      assert.equal(
        checkFactoriseAnswer(q.expandedExpr, q).correct,
        false,
        `case ${c} should reject unfactorised "${q.expandedExpr}"`,
      );
    }
  }
});

test('Factorise: accepts factor reordering, squared notation, and rejects partial factorisations', () => {
  // Case 10: (x+1)^2
  const q10 = buildFactoriseCase(createRng(11), 10, 1);
  assert.equal(checkFactoriseAnswer('(x+1)^2', q10).correct, true);
  assert.equal(checkFactoriseAnswer('(x+1)(x+1)', q10).correct, true);
  assert.equal(checkFactoriseAnswer('(1+x)^2', q10).correct, true);

  // Case 2: -x-y
  const q2 = buildFactoriseCase(createRng(12), 2, 0);
  assert.equal(checkFactoriseAnswer('-(x+y)', q2).correct, true);
  assert.equal(checkFactoriseAnswer('-1(x+y)', q2).correct, true);
  assert.equal(checkFactoriseAnswer('-x-y', q2).correct, false);

  // Case 18 (fixed missing break bug!): (x-a)(x-b)
  const q18 = buildFactoriseCase(createRng(18), 18, 1);
  assert.equal(q18.factors.length, 2);
  assert.ok(q18.factors[0].startsWith('x - '), 'Case 18 should not fall through to Case 19 (2x...)');

  // Case 22: c(ax+b)(x+d) must reject partially factorised (cax+cb)(x+d)
  const q22 = buildFactoriseCase(createRng(22), 22, 2);
  assert.equal(checkFactoriseAnswer(q22.latex, q22).correct, false);
  assert.equal(checkFactoriseAnswer(q22.answerLatex, q22).correct, true);
});

test('Factorise: deterministic across all 4 levels', () => {
  for (const level of ['0', '1', '2', '3']) {
    const q1 = generateFactoriseQuestion(createRng(9001), level);
    const q2 = generateFactoriseQuestion(createRng(9001), level);
    assert.deepEqual(q1, q2);
  }
});
