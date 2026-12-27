import test from 'node:test';
import assert from 'node:assert/strict';
import { createRng } from '../lib/random.js';
import {
  buildGraphTransformCase,
  checkGraphTransformAnswer,
  generateGraphTransformQuestion,
  INVERSE_FUNCTION_TOKEN,
} from '../GraphTransformations/logic.js';
import { GRAPH_TRANSFORMATIONS_GGB_BASE64 } from '../GraphTransformations/applet-data.js';

test('GraphTransformations: all 13 cases (GCSE 1–8 and C3 9–13) grade accurately including modulus & inverse', () => {
  assert.ok(GRAPH_TRANSFORMATIONS_GGB_BASE64.length > 1000);

  for (let c = 1; c <= 13; c += 1) {
    const q = buildGraphTransformCase({ caseId: c, lvl: c >= 9 ? 1 : 0, d: 2 });
    if (q.isInverse) {
      assert.equal(checkGraphTransformAnswer(INVERSE_FUNCTION_TOKEN, q).correct, true);
      assert.equal(checkGraphTransformAnswer('f^-1(x)', q).correct, true);
      assert.equal(checkGraphTransformAnswer('f(-x)', q).correct, false);
    } else {
      assert.equal(checkGraphTransformAnswer(q.answerExpr, q).correct, true, `case ${c} rejected own expr`);
      assert.equal(checkGraphTransformAnswer(q.answerLatex, q).correct, true, `case ${c} rejected own latex`);
      assert.equal(checkGraphTransformAnswer('f(x) + 99', q).correct, false, `case ${c} accepted wrong shift`);
      assert.equal(checkGraphTransformAnswer('g(x)', q).valid, false, `case ${c} should reject g(x)`);
    }
  }
});

test('GraphTransformations: accepts equivalent forms (0.5f(x), |f(x)|, abs(f(x))) and deterministic generation', () => {
  const q6 = buildGraphTransformCase({ caseId: 6 });
  assert.equal(checkGraphTransformAnswer('0.5f(x)', q6).correct, true);
  assert.equal(checkGraphTransformAnswer('\\frac{1}{2}f(x)', q6).correct, true);

  const q10 = buildGraphTransformCase({ caseId: 10, lvl: 1 });
  assert.equal(checkGraphTransformAnswer('|f(x)|', q10).correct, true);
  assert.equal(checkGraphTransformAnswer('\\left|f(x)\\right|', q10).correct, true);
  assert.equal(checkGraphTransformAnswer('abs(f(x))', q10).correct, true);
  assert.equal(checkGraphTransformAnswer('f(|x|)', q10).correct, false);

  for (const level of ['0', '1']) {
    const a = generateGraphTransformQuestion(createRng(3141), level);
    const b = generateGraphTransformQuestion(createRng(3141), level);
    assert.deepEqual(a, b);
  }
});
