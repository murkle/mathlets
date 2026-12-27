import test from 'node:test';
import assert from 'node:assert/strict';
import { createRng } from '../lib/random.js';
import {
  buildFractionCase,
  checkFractionAnswer,
  generateFractionQuestion,
} from '../Fractions/logic.js';

test('Fractions: all numeric cases (0–8) accept single fraction and reject uncombined expressions', () => {
  for (let c = 0; c <= 8; c += 1) {
    for (let s = 1; s <= 5; s += 1) {
      const q = buildFractionCase(createRng(4000 + c * 100 + s), c, 0);
      assert.equal(q.isAlgebraic, false);

      const okPlain = checkFractionAnswer(q.answerExpr, q);
      assert.equal(okPlain.correct, true, `case ${c} rejected "${q.answerExpr}": ${okPlain.message}`);

      const okLatex = checkFractionAnswer(q.answerLatex, q);
      assert.equal(okLatex.correct, true, `case ${c} rejected "${q.answerLatex}": ${okLatex.message}`);

      // Reject sum of two fractions
      const uncombined = `${q.answerExpr} + 0/1`;
      assert.equal(checkFractionAnswer(uncombined, q).correct, false);
    }
  }
});

test('Fractions: all algebraic cases (100–105) fix Case 101 x^2 bug and grade single algebraic fractions', () => {
  for (let c = 100; c <= 105; c += 1) {
    const q = buildFractionCase(createRng(5000 + c * 19), c, 1);
    assert.equal(q.isAlgebraic, true);
    if (c === 101) {
      assert.ok(q.latex.includes('x^{2}'), 'Case 101 must include x^2 denominator');
    }

    const okPlain = checkFractionAnswer(q.answerExpr, q);
    assert.equal(okPlain.correct, true, `case ${c} rejected "${q.answerExpr}": ${okPlain.message}`);

    const okLatex = checkFractionAnswer(q.answerLatex, q);
    assert.equal(okLatex.correct, true, `case ${c} rejected "${q.answerLatex}": ${okLatex.message}`);

    // Reject uncombined sum of fractions (two '/' operators)
    assert.equal(checkFractionAnswer('1/x + 1/x', q).correct, false);
  }
});

test('Fractions: deterministic across Numeric and Algebraic levels', () => {
  for (const level of ['0', '1']) {
    const q1 = generateFractionQuestion(createRng(1234), level);
    const q2 = generateFractionQuestion(createRng(1234), level);
    assert.deepEqual(q1, q2);
  }
});
