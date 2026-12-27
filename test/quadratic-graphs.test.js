import test from 'node:test';
import assert from 'node:assert/strict';
import { createRng } from '../lib/random.js';
import {
  checkQuadraticGraphAnswer,
  generateQuadraticGraphQuestion,
} from '../QuadraticGraphs/logic.js';
import { QUADRATIC_GRAPHS_GGB_BASE64 } from '../QuadraticGraphs/applet-data.js';

test('QuadraticGraphs: covers both factored (type 1) and vertex (type 2) forms and accepts any equivalent form', () => {
  assert.ok(QUADRATIC_GRAPHS_GGB_BASE64.length > 2000);

  let sawType1 = false;
  let sawType2 = false;

  for (let s = 1; s <= 40; s += 1) {
    const q = generateQuadraticGraphQuestion(createRng(s));
    if (q.type === 1) sawType1 = true;
    if (q.type === 2) sawType2 = true;

    assert.equal(checkQuadraticGraphAnswer(q.answerExpr, q).correct, true, `seed ${s} rejected expanded`);
    assert.equal(checkQuadraticGraphAnswer(q.answerLatex, q).correct, true, `seed ${s} rejected natural latex`);
    assert.equal(checkQuadraticGraphAnswer(`y = ${q.answerLatex}`, q).correct, true, `seed ${s} rejected y = ...`);
    assert.equal(checkQuadraticGraphAnswer(`${q.answerExpr} + 1`, q).correct, false);
  }

  assert.ok(sawType1, 'Expected factored parabolas (type 1)');
  assert.ok(sawType2, 'Expected vertex parabolas (type 2)');
});

test('QuadraticGraphs: deterministic generation', () => {
  const q1 = generateQuadraticGraphQuestion(createRng(888));
  const q2 = generateQuadraticGraphQuestion(createRng(888));
  assert.deepEqual(q1, q2);
});
