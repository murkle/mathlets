import test from 'node:test';
import assert from 'node:assert/strict';
import { createRng } from '../lib/random.js';
import { evaluateExpression } from '../lib/math-eval.js';
import {
  buildDifferentiateCase,
  checkDifferentiateAnswer,
  generateDifferentiateQuestion,
} from '../differentiate/logic.js';

const ALL_CASES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 99];

test('Differentiate: all cases match numerical central finite differences and accept own derivative', () => {
  const h = 1e-6;
  for (const c of ALL_CASES) {
    for (let s = 1; s <= 3; s += 1) {
      const q = buildDifferentiateCase(createRng(7000 + c * 37 + s), c, c >= 99 ? 2 : c >= 20 ? 1 : 0);
      assert.ok(q.samplePoints.length >= 4, `case ${c} (seed ${s}) had too few valid sample points for ${q.questionExpr}`);

      // Verify symbolic derivative numerically via central finite difference
      let checked = 0;
      for (const x of q.samplePoints) {
        let fPlus;
        let fMinus;
        let symDeriv;
        try {
          fPlus = evaluateExpression(q.questionExpr, { x: x + h });
          fMinus = evaluateExpression(q.questionExpr, { x: x - h });
          symDeriv = evaluateExpression(q.answerExpr, { x });
        } catch {
          continue;
        }
        const numDeriv = (fPlus - fMinus) / (2 * h);
        const scale = Math.max(1, Math.abs(numDeriv), Math.abs(symDeriv));
        assert.ok(
          Math.abs(numDeriv - symDeriv) <= 1e-3 * scale,
          `case ${c}: symbolic derivative "${q.answerExpr}" (${symDeriv}) disagrees with numeric (${numDeriv}) for "${q.questionExpr}" at x=${x}`,
        );
        checked += 1;
      }
      assert.ok(checked >= 3, `case ${c}: expected at least 3 finite-difference checks`);

      assert.equal(checkDifferentiateAnswer(q.answerExpr, q).correct, true, `case ${c} rejected own answerExpr`);
      assert.equal(checkDifferentiateAnswer(q.answerLatex, q).correct, true, `case ${c} rejected own answerLatex`);
    }
  }
});

test('Differentiate: accepts equivalent trig/index forms (e.g. sin(2x) for d/dx[sin^2(x)])', () => {
  const qSinSq = buildDifferentiateCase(createRng(1), 27, 1);
  assert.equal(checkDifferentiateAnswer('sin(2x)', qSinSq).correct, true);
  assert.equal(checkDifferentiateAnswer('2\\sin(x)\\cos(x)', qSinSq).correct, true);
  assert.equal(checkDifferentiateAnswer('cos^2(x)', qSinSq).correct, false);

  const qSqrt = buildDifferentiateCase(createRng(2), 2, 0);
  assert.equal(checkDifferentiateAnswer('0.5x^(-1/2)', qSqrt).correct, true);
  assert.equal(checkDifferentiateAnswer('\\frac{1}{2\\sqrt{x}}', qSqrt).correct, true);
  assert.equal(checkDifferentiateAnswer('dy/dx = 1/(2sqrt(x))', qSqrt).correct, true);
});

test('Differentiate: deterministic across Level 1, Level 2, and Challenge', () => {
  for (const level of ['0', '1', '2']) {
    const q1 = generateDifferentiateQuestion(createRng(4242), level);
    const q2 = generateDifferentiateQuestion(createRng(4242), level);
    assert.deepEqual(q1, q2);
  }
});
