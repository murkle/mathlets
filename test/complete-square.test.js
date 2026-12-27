import test from 'node:test';
import assert from 'node:assert/strict';
import { createRng } from '../lib/random.js';
import {
  buildCompleteSquareCase,
  checkCompleteSquareAnswer,
  generateCompleteSquareQuestion,
} from '../CompleteSquare/logic.js';

test('CompleteSquare: all 16 cases (0–15) accept exact completed square and reject expanded quadratic', () => {
  for (let c = 0; c <= 15; c += 1) {
    const rng = createRng(3000 + c * 23);
    const q = buildCompleteSquareCase(rng, c, c >= 4 ? 1 : 0);

    const okPlain = checkCompleteSquareAnswer(q.answerExpr, q);
    assert.equal(okPlain.correct, true, `case ${c} rejected own answerExpr "${q.answerExpr}": ${okPlain.message}`);

    const okLatex = checkCompleteSquareAnswer(q.answerLatex, q);
    assert.equal(okLatex.correct, true, `case ${c} rejected own answerLatex "${q.answerLatex}": ${okLatex.message}`);

    // Uncompleted original quadratic must be rejected
    const badOrig = checkCompleteSquareAnswer(q.questionExpr, q);
    assert.equal(badOrig.correct, false, `case ${c} should reject uncompleted "${q.questionExpr}"`);
  }
});

test('CompleteSquare: Level 2 actually generates cases 4–15 (fixes original bug) and accepts q - (x + p)^2', () => {
  const seen = new Set();
  for (let s = 1; s <= 120; s += 1) {
    const q = generateCompleteSquareQuestion(createRng(s), '1');
    assert.ok(q.caseId >= 4 && q.caseId <= 15, `Level 2 produced out-of-range case ${q.caseId}`);
    seen.add(q.caseId);
  }
  assert.ok(seen.size >= 10, `Expected broad Level 2 coverage, got ${seen.size} cases`);

  // Negative leading quadratic: accepts both -(x+p)^2 + q and q - (x+p)^2
  const qNeg = buildCompleteSquareCase(createRng(44), 8, 1);
  const alt = `${qNeg.q.num / qNeg.q.den} - (x + (${qNeg.p.num / qNeg.p.den}))^2`;
  assert.equal(checkCompleteSquareAnswer(alt, qNeg).correct, true);

  // Reject unsimplified constants outside bracket
  const q0 = buildCompleteSquareCase(createRng(55), 0, 0);
  const pVal = q0.p.num;
  const unsimplified = `(x + ${pVal})^2 - ${pVal * pVal} + ${q0.C}`;
  assert.equal(checkCompleteSquareAnswer(unsimplified, q0).correct, false);
});
