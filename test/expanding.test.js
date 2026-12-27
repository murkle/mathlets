import test from 'node:test';
import assert from 'node:assert/strict';
import { createRng } from '../lib/random.js';
import {
  buildExpandCase,
  checkExpandAnswer,
  generateExpandQuestion,
} from '../Expanding/logic.js';

test('Expanding: all 20 cases expand accurately and accept their own answerExpr & JLM LaTeX', () => {
  for (let c = 1; c <= 20; c += 1) {
    const rng = createRng(1000 + c * 17);
    const q = buildExpandCase(rng, c, 3);
    assert.ok(q.latex.length > 0, `case ${c} missing latex`);
    assert.ok(q.steps.length >= 2, `case ${c} missing steps`);

    const resPlain = checkExpandAnswer(q.answerExpr, q);
    assert.equal(resPlain.correct, true, `case ${c} rejected own answerExpr "${q.answerExpr}": ${resPlain.message}`);

    const resLatex = checkExpandAnswer(q.answerLatex, q);
    assert.equal(resLatex.correct, true, `case ${c} rejected own answerLatex "${q.answerLatex}": ${resLatex.message}`);
  }
});

test('Expanding: rejects brackets and uncollected like terms', () => {
  const q = buildExpandCase(createRng(42), 13, 1); // (x + 1)^2
  assert.equal(q.answerExpr, 'x^2 + 2x + 1');

  assert.equal(checkExpandAnswer('(x + 1)^2', q).correct, false);
  assert.equal(checkExpandAnswer('x^2 + x + x + 1', q).correct, false);
  assert.equal(checkExpandAnswer('1 + 2x + x^2', q).correct, true);
  assert.equal(checkExpandAnswer('x^{2} + 2x + 1', q).correct, true);
});

test('Expanding: deterministic across all 4 levels', () => {
  for (const level of ['0', '1', '2', '3']) {
    const q1 = generateExpandQuestion(createRng(7777), level);
    const q2 = generateExpandQuestion(createRng(7777), level);
    assert.deepEqual(q1, q2);
  }
});
