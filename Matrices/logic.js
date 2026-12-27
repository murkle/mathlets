/**
 * Pure domain logic for Transformation Matrices (`Matrices/`).
 *
 * Modernized from mathlets.co.uk/Matrices/ with critical bug fixes:
 * - Fixed missing `break;` statements on cases 4, 5, and 6 (reflections in x-axis,
 *   y-axis, and y = x previously fell through and became y = -x!)
 * - Fixed `Math.floor(Math.random() * 11 + 1)` range bug that made case 0 (180° rotation) unreachable
 * - Replaces `eval()` with safe `evaluateExpression()` so fractions like `1/2` work cleanly
 * - Supports Level 0 (Single transformation) and Level 1 (Combined transformations — original default)
 */

import { evaluateExpression, normalizeMathInput } from '../lib/math-eval.js';

const ENLARGEMENT_FACTORS = Object.freeze([2, 3, 4, 5, 0.5]);

/**
 * Multiply two 2×2 matrices: M1 * M2 (applying M2 first, then M1).
 *
 * @param {[[number, number], [number, number]]} m1
 * @param {[[number, number], [number, number]]} m2
 * @returns {[[number, number], [number, number]]}
 */
export function multiplyMatrices(m1, m2) {
  return [
    [
      m1[0][0] * m2[0][0] + m1[0][1] * m2[1][0],
      m1[0][0] * m2[0][1] + m1[0][1] * m2[1][1],
    ],
    [
      m1[1][0] * m2[0][0] + m1[1][1] * m2[1][0],
      m1[1][0] * m2[0][1] + m1[1][1] * m2[1][1],
    ],
  ];
}

/**
 * Format a numeric matrix entry cleanly for LaTeX (using exact fractions for halves/quarters).
 */
export function formatMatrixEntryLatex(val) {
  if (Math.abs(val) < 1e-12) return '0';
  const rounded = Math.round(val);
  if (Math.abs(val - rounded) < 1e-9) return String(rounded);
  if (Math.abs(val * 2 - Math.round(val * 2)) < 1e-9) {
    const n = Math.round(val * 2);
    return n < 0 ? `-\\frac{${Math.abs(n)}}{2}` : `\\frac{${n}}{2}`;
  }
  if (Math.abs(val * 4 - Math.round(val * 4)) < 1e-9) {
    const n = Math.round(val * 4);
    return n < 0 ? `-\\frac{${Math.abs(n)}}{4}` : `\\frac{${n}}{4}`;
  }
  return String(Math.round(val * 1000) / 1000);
}

/**
 * Format a 2×2 matrix as a LaTeX pmatrix.
 *
 * @param {[[number, number], [number, number]]} m
 */
export function matrixToLatex(m) {
  return `\\begin{pmatrix} ${formatMatrixEntryLatex(m[0][0])} & ${formatMatrixEntryLatex(m[0][1])} \\\\ ${formatMatrixEntryLatex(m[1][0])} & ${formatMatrixEntryLatex(m[1][1])} \\end{pmatrix}`;
}

/**
 * Pick one of the 8 geometric transformations (weighted across cases 0..11,
 * matching original weights with all bugs fixed).
 *
 * @param {ReturnType<import('../lib/random.js').createRng>} rng
 */
export function pickRandomTransformation(rng) {
  const roll = rng.int(0, 11);

  switch (roll) {
    case 0:
      return {
        id: 'rot180',
        description: 'a rotation of 180° about the origin',
        matrix: [
          [-1, 0],
          [0, -1],
        ],
      };

    case 1:
    case 2:
    case 3: {
      const sf = rng.pick(ENLARGEMENT_FACTORS);
      const sfText = sf === 0.5 ? '½ (0.5)' : String(sf);
      return {
        id: 'enlarge',
        description: `an enlargement of scale factor ${sfText} (centre origin)`,
        matrix: [
          [sf, 0],
          [0, sf],
        ],
      };
    }

    case 4:
      return {
        id: 'refX',
        description: 'a reflection in the x-axis',
        matrix: [
          [1, 0],
          [0, -1],
        ],
      };

    case 5:
      return {
        id: 'refY',
        description: 'a reflection in the y-axis',
        matrix: [
          [-1, 0],
          [0, 1],
        ],
      };

    case 6:
      return {
        id: 'refYX',
        description: 'a reflection in the line y = x',
        matrix: [
          [0, 1],
          [1, 0],
        ],
      };

    case 7:
      return {
        id: 'refNegYX',
        description: 'a reflection in the line y = -x',
        matrix: [
          [0, -1],
          [-1, 0],
        ],
      };

    case 8:
    case 9:
      return {
        id: 'rot90acw',
        description: 'a rotation of 90° anticlockwise about the origin',
        matrix: [
          [0, -1],
          [1, 0],
        ],
      };

    default:
      return {
        id: 'rot90cw',
        description: 'a rotation of 90° clockwise about the origin',
        matrix: [
          [0, 1],
          [-1, 0],
        ],
      };
  }
}

/**
 * Generate a deterministic Transformation Matrices question.
 * - Level `'0'`: Single transformation
 * - Level `'1'` (default, matching original): Combined transformation (`first` followed by `second`)
 *
 * @param {ReturnType<import('../lib/random.js').createRng>} rng
 * @param {string} [level='1']
 */
export function generateMatrixQuestion(rng, level = '1') {
  if (String(level) === '0') {
    const t = pickRandomTransformation(rng);
    return {
      level: '0',
      transformations: [t],
      promptText: `Enter the 2×2 matrix that represents ${t.description}.`,
      answer: t.matrix,
      answerLatex: matrixToLatex(t.matrix),
      hint: 'Track where the unit vectors (1, 0) and (0, 1) move — their images form the first and second columns of the matrix.',
      steps: [
        {
          note: `Image of (1, 0) gives column 1 and image of (0, 1) gives column 2 for ${t.description}:`,
          latex: matrixToLatex(t.matrix),
        },
      ],
    };
  }

  // Level 1: Combined transformations — note order! `first` followed by `second` => M_second * M_first
  const second = pickRandomTransformation(rng);
  const first = pickRandomTransformation(rng);
  const combined = multiplyMatrices(second.matrix, first.matrix);

  return {
    level: '1',
    transformations: [first, second],
    promptText: `Enter the 2×2 matrix that represents ${first.description}, followed by ${second.description}.`,
    answer: combined,
    answerLatex: matrixToLatex(combined),
    hint: 'Remember matrix order! Applying transformation A followed by transformation B gives the matrix product B · A (or track (1, 0) and (0, 1) through both steps).',
    steps: [
      {
        note: `First transformation A (${first.description}) and second transformation B (${second.description}):`,
        latex: `A = ${matrixToLatex(first.matrix)}, \\quad B = ${matrixToLatex(second.matrix)}`,
      },
      {
        note: 'Multiply in reverse order (B · A) because A acts first:',
        latex: `B A = ${matrixToLatex(second.matrix)} ${matrixToLatex(first.matrix)} = ${matrixToLatex(combined)}`,
      },
    ],
  };
}

/**
 * Grade a 2×2 matrix input `{ m00, m01, m10, m11 }`.
 * Accepts integers, decimals (`0.5`), and fractions (`1/2`, `\frac{1}{2}`).
 *
 * @param {{ m00: string, m01: string, m10: string, m11: string }} rawInput
 * @param {{ answer: [[number, number], [number, number]] }} question
 */
export function checkMatrixAnswer(rawInput, question) {
  if (!rawInput || typeof rawInput !== 'object') {
    return { valid: false, correct: false, message: 'Please fill in all 4 matrix entries.' };
  }

  const keys = ['m00', 'm01', 'm10', 'm11'];
  const parsed = {};

  for (const key of keys) {
    const normalized = normalizeMathInput(rawInput[key]);
    if (!normalized) {
      return { valid: false, correct: false, message: 'Please fill in all 4 entries of the 2×2 matrix.' };
    }
    try {
      parsed[key] = evaluateExpression(normalized);
    } catch {
      return {
        valid: false,
        correct: false,
        message: 'Each matrix entry must be a valid number or fraction (e.g. 0, -1, 0.5, 1/2).',
      };
    }
  }

  const [[a, b], [c, d]] = question.answer;
  const eps = 1e-8;
  const correct =
    Math.abs(parsed.m00 - a) < eps &&
    Math.abs(parsed.m01 - b) < eps &&
    Math.abs(parsed.m10 - c) < eps &&
    Math.abs(parsed.m11 - d) < eps;

  return {
    valid: true,
    correct,
    message: correct
      ? 'Correct!'
      : 'Not quite — check where (1, 0) and (0, 1) map (and check multiplication order for combined transformations).',
  };
}
