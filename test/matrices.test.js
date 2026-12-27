import test from 'node:test';
import assert from 'node:assert/strict';
import { createRng } from '../lib/random.js';
import {
  checkMatrixAnswer,
  generateMatrixQuestion,
  matrixToLatex,
  multiplyMatrices,
  pickRandomTransformation,
} from '../Matrices/logic.js';

test('pickRandomTransformation reaches all 8 transformations (fixing original break & range bugs)', () => {
  const seenIds = new Set();
  for (let seed = 1; seed <= 300; seed += 1) {
    const t = pickRandomTransformation(createRng(seed));
    seenIds.add(t.id);
  }
  assert.deepEqual(
    [...seenIds].sort(),
    ['enlarge', 'refNegYX', 'refX', 'refY', 'refYX', 'rot180', 'rot90acw', 'rot90cw'],
  );
});

test('multiplyMatrices composes transformations in the right order (second * first)', () => {
  // Reflection in x-axis: [[1,0],[0,-1]], then 90° anticlockwise: [[0,-1],[1,0]]
  // Image of (1,0) -> (1,0) -> (0,1); Image of (0,1) -> (0,-1) -> (1,0) => [[0,1],[1,0]]
  const refX = [
    [1, 0],
    [0, -1],
  ];
  const rot90 = [
    [0, -1],
    [1, 0],
  ];
  assert.deepEqual(multiplyMatrices(rot90, refX), [
    [0, 1],
    [1, 0],
  ]);

  assert.equal(matrixToLatex([[0.5, 0], [0, 0.5]]), '\\begin{pmatrix} \\frac{1}{2} & 0 \\\\ 0 & \\frac{1}{2} \\end{pmatrix}');
});

test('generateMatrixQuestion and checkMatrixAnswer work for single and combined modes with fractions', () => {
  const qSingle = generateMatrixQuestion(createRng(12), '0');
  assert.equal(qSingle.transformations.length, 1);

  const qCombined = generateMatrixQuestion(createRng(12), '1');
  assert.equal(qCombined.transformations.length, 2);
  const expected = multiplyMatrices(
    qCombined.transformations[1].matrix,
    qCombined.transformations[0].matrix,
  );
  assert.deepEqual(qCombined.answer, expected);

  const qHalf = {
    answer: [
      [0.5, 0],
      [0, -0.5],
    ],
  };
  assert.equal(
    checkMatrixAnswer({ m00: '1/2', m01: '0', m10: '0', m11: '-\\frac{1}{2}' }, qHalf).correct,
    true,
  );
  assert.equal(
    checkMatrixAnswer({ m00: '0.5', m01: '0', m10: '0', m11: '-0.5' }, qHalf).correct,
    true,
  );
  assert.equal(
    checkMatrixAnswer({ m00: '0.5', m01: '', m10: '0', m11: '-0.5' }, qHalf).valid,
    false,
  );
});
