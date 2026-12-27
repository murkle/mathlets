import test from 'node:test';
import assert from 'node:assert/strict';
import { createRng } from '../lib/random.js';
import {
  checkLinearGraphAnswer,
  generateLinearGraphQuestion,
} from '../LinearGraphs/logic.js';
import { LINEAR_GRAPHS_GGB_BASE64 } from '../LinearGraphs/applet-data.js';

test('LinearGraphs: all 3 levels produce distinct pools (fixes original switch fall-through bug)', () => {
  assert.ok(LINEAR_GRAPHS_GGB_BASE64.length > 500);

  let l0Frac = 0;
  let l1Frac = 0;
  let l2FourThirds = 0;

  for (let s = 1; s <= 120; s += 1) {
    const q0 = generateLinearGraphQuestion(createRng(s), '0');
    if (!q0.vertical && q0.gradient.den > 1) l0Frac += 1;

    const q1 = generateLinearGraphQuestion(createRng(s), '1');
    if (!q1.vertical && q1.gradient.den > 1) l1Frac += 1;

    const q2 = generateLinearGraphQuestion(createRng(s), '2');
    if (!q2.vertical && (q2.gradient.den === 4 || Math.abs(q2.gradient.num) === 4)) l2FourThirds += 1;
  }

  assert.equal(l0Frac, 0, 'Year 7 should only have integer gradients');
  assert.ok(l1Frac > 10, 'Year 8 must include fractional gradients');
  assert.ok(l2FourThirds > 5, 'Year 9 / GCSE must include 4/3 and 3/4 gradients');
});

test('LinearGraphs: grades y=mx+c, rearranged linear forms, vertical lines, and rejects non-linear/degenerate equations', () => {
  const q = {
    vertical: false,
    gradient: { num: 2, den: 3 },
    gradientValue: 2 / 3,
    intercept: -1,
  };
  assert.equal(checkLinearGraphAnswer('y = (2/3)x - 1', q).correct, true);
  assert.equal(checkLinearGraphAnswer('y = \\frac{2}{3}x - 1', q).correct, true);
  assert.equal(checkLinearGraphAnswer('3y = 2x - 3', q).correct, true);
  assert.equal(checkLinearGraphAnswer('2x - 3y - 3 = 0', q).correct, true);
  assert.equal(checkLinearGraphAnswer('y = 2x - 1', q).correct, false);
  assert.equal(checkLinearGraphAnswer('0 = 0', q).correct, false);
  assert.equal(checkLinearGraphAnswer('2x - 1', q).valid, false);

  const qVert = { vertical: true, intercept: -3 };
  assert.equal(checkLinearGraphAnswer('x = -3', qVert).correct, true);
  assert.equal(checkLinearGraphAnswer('x + 3 = 0', qVert).correct, true);
  assert.equal(checkLinearGraphAnswer('y = -3', qVert).correct, false);
});
