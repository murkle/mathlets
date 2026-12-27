/**
 * Pure question generation, GeoGebra line command binding, and answer grading
 * for Gradient of a Linear Graph (`Gradient/`).
 *
 * Replaces unsafe `eval("1*"+exp)` and exact float equality with exact rational
 * gradients, `checkNumericAnswer` (supporting fractions & JLM `\frac`), and
 * an explicit Undefined / Vertical button.
 */

import { checkNumericAnswer } from '../lib/math-eval.js';

export const UNDEFINED_GRADIENT_TOKEN = '__UNDEFINED_GRADIENT__';

const GRADIENT_POOL = Object.freeze([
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
  { num: 1, den: 2 },
  { num: -1, den: 2 },
  { num: 1, den: 3 },
  { num: -1, den: 3 },
  { num: 3, den: 2 },
  { num: -3, den: 2 },
  { num: 2, den: 3 },
  { num: -2, den: 3 },
]);

function formatFracLatex(f) {
  if (f.den === 1) return String(f.num);
  if (f.num < 0) return `-\\frac{${Math.abs(f.num)}}{${f.den}}`;
  return `\\frac{${f.num}}{${f.den}}`;
}

function formatFracExpr(f) {
  if (f.den === 1) return String(f.num);
  return `${f.num}/${f.den}`;
}

/**
 * Generate a deterministic Gradient question.
 *
 * @param {import('../lib/random.js').SeededRandom} rng
 */
export function generateGradientQuestion(rng) {
  const m = GRADIENT_POOL[rng.int(0, GRADIENT_POOL.length - 1)];
  const b = rng.int(-4, 4);
  const vertical = m.num === 0 && rng.next() < 0.5;

  if (vertical) {
    return {
      vertical: true,
      gradient: null,
      intercept: b,
      ggbCommand: `f: x = ${b}`,
      answerLatex: '\\text{Undefined (vertical line)}',
      answerExpr: UNDEFINED_GRADIENT_TOKEN,
      hint: 'Look at how x changes along this line: Δx = 0, and dividing by zero is undefined!',
      steps: [
        { note: 'The line is vertical with equation:', latex: `x = ${b}` },
        { note: 'Since Δx = 0, the gradient Δy / Δx is undefined (unbounded):', latex: '\\text{Gradient is undefined}' },
      ],
    };
  }

  const x1 = 0;
  const y1 = b;
  const x2 = m.den;
  const y2 = b + m.num;
  const gradLatex = formatFracLatex(m);

  let hint;
  if (m.num === 0) {
    hint = 'This line is horizontal — the y-value does not change as x increases.';
  } else {
    hint = `Pick two grid points on the line, such as (${x1}, ${y1}) and (${x2}, ${y2}), then compute (change in y) ÷ (change in x).`;
  }

  const steps =
    m.num === 0
      ? [
          { note: 'This is a horizontal line:', latex: `y = ${b}` },
          { note: 'Change in y is 0, so the gradient is 0:', latex: 'm = 0' },
        ]
      : [
          {
            note: `Read two lattice points on the line: (${x1}, ${y1}) and (${x2}, ${y2}):`,
            latex: `m = \\frac{y_{2} - y_{1}}{x_{2} - x_{1}} = \\frac{${y2} - (${y1})}{${x2} - ${x1}} = ${gradLatex}`,
          },
        ];

  return {
    vertical: false,
    gradient: m,
    gradientValue: m.num / m.den,
    intercept: b,
    ggbCommand: `f: y = (${m.num}/${m.den})*x + (${b})`,
    answerLatex: gradLatex,
    answerExpr: formatFracExpr(m),
    hint,
    steps,
  };
}

/**
 * Plot the red target line `f` inside the GeoGebra applet.
 *
 * @param {any} api
 * @param {ReturnType<typeof generateGradientQuestion>} question
 */
export function applyGradientQuestionToApplet(api, question) {
  if (!api || typeof api.evalCommand !== 'function') return;
  if (typeof api.setFixed === 'function') api.setFixed('f', false);
  api.evalCommand(question.ggbCommand);
  if (typeof api.setFixed === 'function') api.setFixed('f', true);
}

/**
 * Grade a student's gradient answer.
 *
 * @param {string} rawInput
 * @param {ReturnType<typeof generateGradientQuestion>} question
 */
export function checkGradientAnswer(rawInput, question) {
  const raw = String(rawInput ?? '').trim();
  if (!raw) {
    return { valid: false, correct: false, message: 'Please enter the gradient (or click Undefined / Vertical).' };
  }

  const lower = raw.toLowerCase();
  const claimedUndefined =
    raw === UNDEFINED_GRADIENT_TOKEN ||
    lower === 'u' ||
    lower === 'undefined' ||
    lower === 'unbounded' ||
    lower === 'inf' ||
    lower === 'infinity' ||
    lower === '∞' ||
    lower === '\\infty' ||
    lower === 'vertical';

  if (claimedUndefined) {
    if (question.vertical) {
      return {
        valid: true,
        correct: true,
        message: 'Correct! A vertical line has an undefined (unbounded) gradient.',
      };
    }
    return {
      valid: true,
      correct: false,
      message: 'This line is not vertical — remember gradient = (change in y) ÷ (change in x).',
    };
  }

  if (question.vertical) {
    return {
      valid: true,
      correct: false,
      message: 'This line is vertical (Δx = 0) — click Undefined / Vertical (or type u).',
    };
  }

  const res = checkNumericAnswer(raw, question.gradientValue, { tolerance: 1e-3 });
  if (!res.valid) {
    return {
      valid: false,
      correct: false,
      message: 'Enter a number or fraction such as 2, -1/3, or 1.5.',
    };
  }

  if (!res.correct) {
    return {
      valid: true,
      correct: false,
      message: 'Not quite — remember gradient = (change in y) ÷ (change in x), watching whether the line slopes up (+) or down (−).',
    };
  }

  return {
    valid: true,
    correct: true,
    message: 'Correct! You found the exact gradient of the line.',
  };
}
