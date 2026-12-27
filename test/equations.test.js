import test from 'node:test';
import assert from 'node:assert/strict';
import { createRng } from '../lib/random.js';
import {
  checkEquationAnswer,
  formatFractionLatex,
  generateEquationQuestion,
} from '../Equations/logic.js';

test('generateEquationQuestion covers all 3 standard levels plus challenge with finite deduplicated roots', () => {
  for (const level of ['0', '1', '2', 'challenge']) {
    const seenCases = new Set();
    for (let seed = 1; seed <= 200; seed += 1) {
      const q = generateEquationQuestion(createRng(seed), level);
      seenCases.add(q.caseIndex);
      assert.ok(q.roots.length === 1 || q.roots.length === 2);
      for (const r of q.roots) {
        assert.ok(Number.isFinite(r.value), `Non-finite root on level ${level} seed ${seed}`);
      }
      if (q.roots.length === 2) {
        assert.ok(
          Math.abs(q.roots[0].value - q.roots[1].value) > 1e-8,
          `Duplicate roots not deduplicated on level ${level} seed ${seed}`,
        );
      }
      // Self-check using exact LaTeX roots joined with comma
      const expectedStr = q.roots.map((r) => r.latex).join(', ');
      assert.equal(
        checkEquationAnswer(expectedStr, q).correct,
        true,
        `Self-check failed for level ${level} case ${q.caseIndex}: ${expectedStr}`,
      );
    }
    if (level === 'challenge') {
      assert.deepEqual([...seenCases].sort(), ['challenge-1', 'challenge-2', 'challenge-3']);
    }
  }
});

test('checkEquationAnswer handles single roots, order-independent dual roots, fractions, and surds', () => {
  const qTwo = {
    roots: [
      { value: Math.sqrt(7) - 2, latex: '\\sqrt{7} - 2' },
      { value: -Math.sqrt(7) - 2, latex: '-\\sqrt{7} - 2' },
    ],
  };
  assert.equal(checkEquationAnswer('-2 - sqrt(7), sqrt(7) - 2', qTwo).correct, true);
  assert.equal(checkEquationAnswer('-2 + √7, -2 - √7', qTwo).correct, true);

  // Entering only 1 of 2 roots gives helpful prompt
  const oneOnly = checkEquationAnswer('sqrt(7) - 2', qTwo);
  assert.equal(oneOnly.correct, false);
  assert.match(oneOnly.message, /2 distinct solutions/i);

  const qFrac = { roots: [{ value: -2 / 3, latex: '-\\frac{2}{3}' }] };
  assert.equal(checkEquationAnswer('-2/3', qFrac).correct, true);
  assert.equal(checkEquationAnswer('-\\frac{2}{3}', qFrac).correct, true);
  assert.equal(checkEquationAnswer('', qFrac).valid, false);

  assert.equal(formatFractionLatex(-6, 9), '-\\frac{2}{3}');
  assert.equal(formatFractionLatex(4, -2), '-2');
});
