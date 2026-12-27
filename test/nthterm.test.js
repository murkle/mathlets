import test from 'node:test';
import assert from 'node:assert/strict';
import { createRng } from '../lib/random.js';
import {
  buildNthTermCase,
  checkNthTermAnswer,
  generateNthTermQuestion,
} from '../nthterm/logic.js';

test('nthTerm: all 7 sequence families generate non-constant sequences and accept equivalent formulas', () => {
  for (let c = 1; c <= 7; c += 1) {
    for (let s = 1; s <= 4; s += 1) {
      const q = buildNthTermCase(createRng(6000 + c * 50 + s), c, 1);
      assert.equal(q.terms.length, 8);
      assert.notEqual(q.terms[0], q.terms[1], `case ${c} generated constant sequence`);

      const okPlain = checkNthTermAnswer(q.answerExpr, q);
      assert.equal(okPlain.correct, true, `case ${c} rejected "${q.answerExpr}": ${okPlain.message}`);

      const okLatex = checkNthTermAnswer(q.answerLatex, q);
      assert.equal(okLatex.correct, true, `case ${c} rejected "${q.answerLatex}": ${okLatex.message}`);
    }
  }
});

test('nthTerm: accepts expanded/equivalent forms and warns when student types x instead of n', () => {
  const qTri = buildNthTermCase(createRng(77), 7, 1);
  assert.deepEqual(qTri.terms.slice(0, 5), [1, 3, 6, 10, 15]);
  assert.equal(checkNthTermAnswer('n(n+1)/2', qTri).correct, true);
  assert.equal(checkNthTermAnswer('(n^2 + n)/2', qTri).correct, true);
  assert.equal(checkNthTermAnswer('0.5n^2 + 0.5n', qTri).correct, true);

  const wrongVar = checkNthTermAnswer('x(x+1)/2', qTri);
  assert.equal(wrongVar.valid, false);
  assert.equal(wrongVar.correct, false);
});

test('nthTerm: deterministic across both levels', () => {
  for (const level of ['0', '1']) {
    const q1 = generateNthTermQuestion(createRng(2026), level);
    const q2 = generateNthTermQuestion(createRng(2026), level);
    assert.deepEqual(q1, q2);
  }
});
