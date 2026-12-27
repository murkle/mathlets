import test from 'node:test';
import assert from 'node:assert/strict';
import { createRng } from '../lib/random.js';
import {
  applyGradientQuestionToApplet,
  checkGradientAnswer,
  generateGradientQuestion,
  UNDEFINED_GRADIENT_TOKEN,
} from '../Gradient/logic.js';
import { GRADIENT_GGB_BASE64 } from '../Gradient/applet-data.js';

test('Gradient: generates integer, fractional, zero, and vertical lines and grades all accurately', () => {
  assert.ok(GRADIENT_GGB_BASE64.length > 500);
  let sawVertical = false;
  let sawFraction = false;
  let sawZero = false;

  for (let s = 1; s <= 80; s += 1) {
    const q = generateGradientQuestion(createRng(s));
    if (q.vertical) {
      sawVertical = true;
      assert.equal(checkGradientAnswer(UNDEFINED_GRADIENT_TOKEN, q).correct, true);
      assert.equal(checkGradientAnswer('u', q).correct, true);
      assert.equal(checkGradientAnswer('undefined', q).correct, true);
      assert.equal(checkGradientAnswer('0', q).correct, false);
    } else {
      if (q.gradient.den > 1) sawFraction = true;
      if (q.gradient.num === 0) sawZero = true;
      assert.equal(checkGradientAnswer(q.answerExpr, q).correct, true);
      assert.equal(checkGradientAnswer(q.answerLatex, q).correct, true);
      assert.equal(checkGradientAnswer(UNDEFINED_GRADIENT_TOKEN, q).correct, false);
    }
  }

  assert.ok(sawVertical, 'Expected vertical lines in pool');
  assert.ok(sawFraction, 'Expected fractional gradients in pool');
  assert.ok(sawZero, 'Expected horizontal (0) gradients in pool');
});

test('Gradient: applies fixed/evalCommand lifecycle to GeoGebra API', () => {
  const log = [];
  const fakeApi = {
    setFixed(obj, val) {
      log.push(`fixed:${obj}:${val}`);
    },
    evalCommand(cmd) {
      log.push(`cmd:${cmd}`);
    },
  };
  const q = generateGradientQuestion(createRng(42));
  applyGradientQuestionToApplet(fakeApi, q);
  assert.equal(log[0], 'fixed:f:false');
  assert.equal(log[1], `cmd:${q.ggbCommand}`);
  assert.equal(log[2], 'fixed:f:true');
});
