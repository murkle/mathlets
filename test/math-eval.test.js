import test from 'node:test';
import assert from 'node:assert/strict';
import {
  areExpressionsEquivalent,
  checkNumericAnswer,
  evaluateExpression,
  normalizeMathInput,
} from '../lib/math-eval.js';

test('evaluateExpression handles arithmetic precedence, powers, and functions safely', () => {
  assert.equal(evaluateExpression('2 + 3 * 4'), 14);
  assert.equal(evaluateExpression('(2 + 3) * 4'), 20);
  assert.equal(evaluateExpression('2^3^2'), 512);
  assert.equal(evaluateExpression('-2^2'), -4);
  assert.equal(evaluateExpression('(-2)^2'), 4);
  assert.equal(evaluateExpression('sqrt(81) + abs(-5)'), 14);
  assert.ok(Math.abs(evaluateExpression('2pi') - 2 * Math.PI) < 1e-9);
});

test('normalizeMathInput handles GeoGebra JLM / LaTeX syntax and degree marks', () => {
  assert.equal(normalizeMathInput('64^{\\circ}', { stripDegrees: true }), '64');
  assert.equal(normalizeMathInput('64°', { stripDegrees: true }), '64');
  assert.equal(normalizeMathInput('x = 107°', { stripDegrees: true }), '107');
  assert.equal(evaluateExpression('\\frac{128}{2}'), 64);
  assert.equal(evaluateExpression('\\frac{\\sqrt{16} + 6}{2}'), 5);
  assert.equal(evaluateExpression('2 \\times 32'), 64);
  assert.equal(evaluateExpression('180 - 107'), 73);
});

test('areExpressionsEquivalent detects algebraic equivalence', () => {
  assert.equal(areExpressionsEquivalent('2(x + 3)', '2x + 6'), true);
  assert.equal(areExpressionsEquivalent('(x - 1)(x + 1)', 'x^2 - 1'), true);
  assert.equal(areExpressionsEquivalent('\\frac{x^2 - 1}{x - 1}', 'x + 1'), true);
  assert.equal(areExpressionsEquivalent('2x + 3', '2x + 4'), false);
  assert.equal(areExpressionsEquivalent('invalid((', 'x'), false);
});

test('checkNumericAnswer grades valid, invalid, and degree-annotated inputs', () => {
  const ok1 = checkNumericAnswer('64', 64, { stripDegrees: true });
  assert.equal(ok1.valid, true);
  assert.equal(ok1.correct, true);

  const ok2 = checkNumericAnswer('180 - 116^{\\circ}', 64, { stripDegrees: true });
  assert.equal(ok2.valid, true);
  assert.equal(ok2.correct, true);

  const wrong = checkNumericAnswer('65', 64, { stripDegrees: true });
  assert.equal(wrong.valid, true);
  assert.equal(wrong.correct, false);

  const empty = checkNumericAnswer('   ', 64, { stripDegrees: true });
  assert.equal(empty.valid, false);
  assert.equal(empty.correct, false);

  const bad = checkNumericAnswer('foo + bar', 64, { stripDegrees: true });
  assert.equal(bad.valid, false);
  assert.equal(bad.correct, false);
});

test('math-eval supports trig powers, reciprocal trig, exponentials, and restricted domains', () => {
  assert.equal(areExpressionsEquivalent('\\sin^{2}\\left(x\\right)', '(sin(x))^2'), true);
  assert.equal(areExpressionsEquivalent('sin^2(x) + cos^2(x)', '1'), true);
  assert.equal(areExpressionsEquivalent('sec^2(x)', '1 / cos(x)^2'), true);
  assert.equal(areExpressionsEquivalent('-csc^2(x)', '-1 / sin(x)^2'), true);
  assert.equal(areExpressionsEquivalent('3e^{3x}', '3*exp(3*x)'), true);
  assert.equal(areExpressionsEquivalent("dy/dx = 2\\sin(x)\\cos(x)", 'sin(2x)'), true);
  assert.equal(areExpressionsEquivalent('1/(x*ln(x))', '(1/x)/ln(x)'), true);
  assert.equal(areExpressionsEquivalent('1/(2*sqrt(x))', '0.5*x^(-1/2)'), true);
});

