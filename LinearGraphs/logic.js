/**
 * Pure question generation, GeoGebra line plotting, and general linear-equation
 * grading for Linear Graphs (`LinearGraphs/`).
 *
 * Fixes the original switch fall-through bug (missing `break;` on cases 1 and 2)
 * so all 3 levels deliver distinct gradient difficulty:
 *   Level 0 (Year 7):       integer gradients ±1, ±2, ±3, horizontal & vertical
 *   Level 1 (Year 8):       adds halves and thirds (±1/2, ±1/3, ±3/2, ±2/3)
 *   Level 2 (Year 9/GCSE):  adds ±4/3, ±3/4 with less horizontal/vertical weight
 */

import {
  areNumbersEqual,
  evaluateExpression,
  normalizeMathInput,
  parseExpression,
} from '../lib/math-eval.js';

export const LEVEL_LABELS = Object.freeze({
  0: 'Year 7',
  1: 'Year 8',
  2: 'Year 9 / GCSE',
});

const POOLS = Object.freeze({
  0: [
    { num: 0, den: 1 },
    { num: 0, den: 1 },
    { num: 0, den: 1 },
    { num: 0, den: 1 },
    { num: 1, den: 1 },
    { num: 1, den: 1 },
    { num: -1, den: 1 },
    { num: -1, den: 1 },
    { num: 2, den: 1 },
    { num: -2, den: 1 },
    { num: 3, den: 1 },
    { num: -3, den: 1 },
  ],
  1: [
    { num: 0, den: 1 },
    { num: 0, den: 1 },
    { num: 1, den: 1 },
    { num: -1, den: 1 },
    { num: 2, den: 1 },
    { num: -2, den: 1 },
    { num: 3, den: 1 },
    { num: -3, den: 1 },
    { num: 1, den: 2 },
    { num: -1, den: 2 },
    { num: 1, den: 3 },
    { num: -1, den: 3 },
    { num: 3, den: 2 },
    { num: -3, den: 2 },
    { num: 2, den: 3 },
    { num: -2, den: 3 },
  ],
  2: [
    { num: 0, den: 1 },
    { num: 0, den: 1 },
    { num: 1, den: 1 },
    { num: -1, den: 1 },
    { num: 2, den: 1 },
    { num: -2, den: 1 },
    { num: 3, den: 1 },
    { num: -3, den: 1 },
    { num: 1, den: 2 },
    { num: -1, den: 2 },
    { num: 1, den: 3 },
    { num: -1, den: 3 },
    { num: 3, den: 2 },
    { num: -3, den: 2 },
    { num: 2, den: 3 },
    { num: -2, den: 3 },
    { num: 4, den: 3 },
    { num: -4, den: 3 },
    { num: 3, den: 4 },
    { num: -3, den: 4 },
  ],
});

function formatSlopeLatex(m) {
  if (m.den === 1) return String(m.num);
  if (m.num < 0) return `-\\frac{${Math.abs(m.num)}}{${m.den}}`;
  return `\\frac{${m.num}}{${m.den}}`;
}

function formatLineLatex(m, b) {
  if (m.num === 0) return `y = ${b}`;
  let mx;
  if (m.den === 1) {
    if (m.num === 1) mx = 'x';
    else if (m.num === -1) mx = '-x';
    else mx = `${m.num}x`;
  } else {
    mx = `${formatSlopeLatex(m)}x`;
  }
  if (b === 0) return `y = ${mx}`;
  return b > 0 ? `y = ${mx} + ${b}` : `y = ${mx} - ${Math.abs(b)}`;
}

function formatLineExpr(m, b) {
  if (m.num === 0) return `y = ${b}`;
  const mStr = m.den === 1 ? `${m.num}` : `(${m.num}/${m.den})`;
  if (b === 0) return `y = ${mStr}*x`;
  return b > 0 ? `y = ${mStr}*x + ${b}` : `y = ${mStr}*x - ${Math.abs(b)}`;
}

/**
 * Generate a deterministic Linear Graphs question.
 *
 * @param {import('../lib/random.js').SeededRandom} rng
 * @param {string | number} [level='0']
 */
export function generateLinearGraphQuestion(rng, level = '0') {
  const lvl = Math.min(2, Math.max(0, Number.parseInt(String(level), 10) || 0));
  const pool = POOLS[lvl];
  const m = pool[rng.int(0, pool.length - 1)];
  const b = rng.int(-4, 4);
  const vertical = m.num === 0 && rng.next() < 0.5;

  if (vertical) {
    return {
      level: lvl,
      vertical: true,
      gradient: null,
      intercept: b,
      ggbCommand: `f: x = ${b}`,
      answerExpr: `x = ${b}`,
      answerLatex: `x = ${b}`,
      hint: `Every point on this vertical line has the same x-coordinate (${b}).`,
      steps: [
        { note: `This vertical line crosses the x-axis at (${b}, 0):`, latex: `x = ${b}` },
      ],
    };
  }

  const answerLatex = formatLineLatex(m, b);
  const answerExpr = formatLineExpr(m, b);
  const x2 = m.den;
  const y2 = b + m.num;

  const hint =
    m.num === 0
      ? `This is a horizontal line where y is always ${b}.`
      : `Read the y-intercept c = ${b} where the line crosses the y-axis, and find the gradient m using (0, ${b}) and (${x2}, ${y2}).`;

  const steps =
    m.num === 0
      ? [{ note: `Every point on this horizontal line has y = ${b}:`, latex: `y = ${b}` }]
      : [
          { note: `Read the y-intercept c = ${b} and gradient from (0, ${b}) to (${x2}, ${y2}):`, latex: `m = \\frac{${y2} - (${b})}{${x2} - 0} = ${formatSlopeLatex(m)},\\quad c = ${b}` },
          { note: 'Substitute into y = mx + c:', latex: answerLatex },
        ];

  return {
    level: lvl,
    vertical: false,
    gradient: m,
    gradientValue: m.num / m.den,
    intercept: b,
    ggbCommand: `f: y = (${m.num}/${m.den})*x + (${b})`,
    answerExpr,
    answerLatex,
    hint,
    steps,
  };
}

/**
 * Plot the red target line `f` and hide any previous student attempt `input1`.
 */
export function applyLinearGraphToApplet(api, question) {
  if (!api || typeof api.evalCommand !== 'function') return;
  if (typeof api.setFixed === 'function') api.setFixed('f', false);
  api.evalCommand(question.ggbCommand);
  if (typeof api.setFixed === 'function') api.setFixed('f', true);
  if (typeof api.setVisible === 'function') api.setVisible('input1', false);
}

/**
 * Plot the student's submitted line `input1` in blue for visual comparison when incorrect.
 */
export function plotStudentLinearAttempt(api, eqString) {
  if (!api || typeof api.evalCommand !== 'function' || !eqString) return;
  try {
    if (typeof api.setErrorDialogsActive === 'function') api.setErrorDialogsActive(false);
    if (typeof api.setFixed === 'function') api.setFixed('input1', false);
    const ok = api.evalCommand(`input1: ${eqString}`);
    if (ok) {
      if (typeof api.setColor === 'function') api.setColor('input1', 29, 78, 216);
      if (typeof api.setVisible === 'function') api.setVisible('input1', true);
      if (typeof api.setFixed === 'function') api.setFixed('input1', true);
    }
  } catch {
    // Ignore GeoGebra preview plot errors; grading happens in pure JS
  }
}

/**
 * Grade any equivalent linear equation (`y = mx + c`, `ax + by = c`, `x = b`, etc.).
 *
 * @param {string} rawInput
 * @param {ReturnType<typeof generateLinearGraphQuestion>} question
 */
export function checkLinearGraphAnswer(rawInput, question) {
  const raw = String(rawInput ?? '').trim();
  if (!raw) {
    return { valid: false, correct: false, message: 'Please enter the equation of the line (e.g. y = 2x + 1 or x = -3).' };
  }

  const eqParts = raw.split('=');
  if (eqParts.length !== 2) {
    return {
      valid: false,
      correct: false,
      message: 'Please write a full equation containing "=" (e.g. y = 2x - 1 or x = 3).',
    };
  }

  const lhsNorm = normalizeMathInput(eqParts[0]);
  const rhsNorm = normalizeMathInput(eqParts[1]);
  if (!lhsNorm || !rhsNorm) {
    return {
      valid: false,
      correct: false,
      message: 'Both sides of the equation must be non-empty (e.g. y = 2x + 1).',
    };
  }

  const diffExpr = `(${lhsNorm}) - (${rhsNorm})`;
  try {
    parseExpression(diffExpr);
  } catch {
    return {
      valid: false,
      correct: false,
      message: 'Could not read that equation — check your fractions, signs, and variable names (x and y).',
    };
  }

  const normalizedEq = `${lhsNorm} = ${rhsNorm}`;

  try {
    // Verify F(x, y) is linear (first-degree in x and y)
    const f00 = evaluateExpression(diffExpr, { x: 0.3, y: 0.7 });
    const f10 = evaluateExpression(diffExpr, { x: 1.3, y: 0.7 });
    const f20 = evaluateExpression(diffExpr, { x: 2.3, y: 0.7 });
    const f01 = evaluateExpression(diffExpr, { x: 0.3, y: 1.7 });
    const f02 = evaluateExpression(diffExpr, { x: 0.3, y: 2.7 });
    const f11 = evaluateExpression(diffExpr, { x: 1.3, y: 1.7 });

    const dx1 = f10 - f00;
    const dx2 = f20 - f10;
    const dy1 = f01 - f00;
    const dy2 = f02 - f01;
    const isLinear =
      areNumbersEqual(dx1, dx2, 1e-4) &&
      areNumbersEqual(dy1, dy2, 1e-4) &&
      areNumbersEqual(f11 - f00, dx1 + dy1, 1e-4) &&
      (Math.abs(dx1) > 1e-6 || Math.abs(dy1) > 1e-6);

    if (!isLinear) {
      return {
        valid: true,
        correct: false,
        plotEquation: normalizedEq,
        message: 'That is not a straight-line equation — write it in linear form such as y = mx + c or x = k.',
      };
    }

    // Check 3 points ON the target line and 1 point OFF it
    const onLinePoints = question.vertical
      ? [
          { x: question.intercept, y: -3 },
          { x: question.intercept, y: 0 },
          { x: question.intercept, y: 4.5 },
        ]
      : [
          { x: -3, y: question.gradientValue * -3 + question.intercept },
          { x: 0, y: question.intercept },
          { x: 4.5, y: question.gradientValue * 4.5 + question.intercept },
        ];

    const offLinePoint = question.vertical
      ? { x: question.intercept + 1, y: 0 }
      : { x: 0, y: question.intercept + 1 };

    const allOn = onLinePoints.every((pt) => Math.abs(evaluateExpression(diffExpr, pt)) < 1e-4);
    const isOff = Math.abs(evaluateExpression(diffExpr, offLinePoint)) > 1e-4;

    if (!allOn || !isOff) {
      return {
        valid: true,
        correct: false,
        plotEquation: normalizedEq,
        message: 'Not quite — compare your blue line with the red target line and adjust the gradient or intercept.',
      };
    }

    return {
      valid: true,
      correct: true,
      message: 'Correct! Your equation matches the red line exactly.',
    };
  } catch {
    return {
      valid: false,
      correct: false,
      message: 'Use only variables x and y in your linear equation.',
    };
  }
}
