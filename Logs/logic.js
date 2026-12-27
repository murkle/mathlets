/**
 * Pure domain logic for Logarithms (`Logs/`).
 *
 * Modernized from mathlets.co.uk/Logs/ covering all 12 cases with bug fixes:
 * - Fixed cases 11 & 12 allowing `base = 1` (where log_1(1) is undefined / NaN)
 * - Fixed case 11 crash `arg.indexOf is not a function` when `arg` was numeric
 * - Exact rational answers & LaTeX worked solutions rendered via GeoGebra JLM
 * - Safe answer evaluation via `lib/math-eval.js` (accepts integers, fractions, decimals)
 */

import { checkNumericAnswer } from '../lib/math-eval.js';

/**
 * Exact table of all fixed cases 1..10 from mathlets.co.uk/Logs/index.html.
 * Each entry stores `{ arg, argLatex, num, den }` so every answer and worked
 * solution is exact with zero floating-point inaccuracy.
 */
export const LOG_FIXED_CASES = Object.freeze([
  {
    caseId: 1,
    base: 2,
    items: [
      { arg: '1/8', argLatex: '\\frac{1}{8}', num: -3, den: 1 },
      { arg: '1/4', argLatex: '\\frac{1}{4}', num: -2, den: 1 },
      { arg: '1/2', argLatex: '\\frac{1}{2}', num: -1, den: 1 },
      { arg: '1', argLatex: '1', num: 0, den: 1 },
      { arg: '2', argLatex: '2', num: 1, den: 1 },
      { arg: '4', argLatex: '4', num: 2, den: 1 },
      { arg: '8', argLatex: '8', num: 3, den: 1 },
      { arg: '16', argLatex: '16', num: 4, den: 1 },
      { arg: '32', argLatex: '32', num: 5, den: 1 },
    ],
  },
  {
    caseId: 2,
    base: 3,
    items: [
      { arg: '1/9', argLatex: '\\frac{1}{9}', num: -2, den: 1 },
      { arg: '1/3', argLatex: '\\frac{1}{3}', num: -1, den: 1 },
      { arg: '1', argLatex: '1', num: 0, den: 1 },
      { arg: '3', argLatex: '3', num: 1, den: 1 },
      { arg: '9', argLatex: '9', num: 2, den: 1 },
      { arg: '27', argLatex: '27', num: 3, den: 1 },
    ],
  },
  {
    caseId: 3,
    base: 4,
    items: [
      { arg: '2', argLatex: '2', num: 1, den: 2 },
      { arg: '4', argLatex: '4', num: 1, den: 1 },
      { arg: '1/4', argLatex: '\\frac{1}{4}', num: -1, den: 1 },
      { arg: '1/2', argLatex: '\\frac{1}{2}', num: -1, den: 2 },
      { arg: '0.25', argLatex: '0.25', num: -1, den: 1 },
    ],
  },
  {
    caseId: 4,
    base: 5,
    items: [
      { arg: '1/5', argLatex: '\\frac{1}{5}', num: -1, den: 1 },
      { arg: '0.2', argLatex: '0.2', num: -1, den: 1 },
      { arg: '1/25', argLatex: '\\frac{1}{25}', num: -2, den: 1 },
      { arg: '25', argLatex: '25', num: 2, den: 1 },
      { arg: '125', argLatex: '125', num: 3, den: 1 },
    ],
  },
  {
    caseId: 5,
    base: 6,
    items: [
      { arg: '1/6', argLatex: '\\frac{1}{6}', num: -1, den: 1 },
      { arg: '36', argLatex: '36', num: 2, den: 1 },
      { arg: '6', argLatex: '6', num: 1, den: 1 },
    ],
  },
  {
    caseId: 6,
    base: 7,
    items: [
      { arg: '1/7', argLatex: '\\frac{1}{7}', num: -1, den: 1 },
      { arg: '1', argLatex: '1', num: 0, den: 1 },
      { arg: '49', argLatex: '49', num: 2, den: 1 },
      { arg: '7', argLatex: '7', num: 1, den: 1 },
    ],
  },
  {
    caseId: 7,
    base: 8,
    items: [
      { arg: '2', argLatex: '2', num: 1, den: 3 },
      { arg: '4', argLatex: '4', num: 2, den: 3 },
      { arg: '8', argLatex: '8', num: 1, den: 1 },
      { arg: '1/8', argLatex: '\\frac{1}{8}', num: -1, den: 1 },
      { arg: '64', argLatex: '64', num: 2, den: 1 },
    ],
  },
  {
    caseId: 8,
    base: 9,
    items: [
      { arg: '1/9', argLatex: '\\frac{1}{9}', num: -1, den: 1 },
      { arg: '1/3', argLatex: '\\frac{1}{3}', num: -1, den: 2 },
      { arg: '1', argLatex: '1', num: 0, den: 1 },
      { arg: '3', argLatex: '3', num: 1, den: 2 },
      { arg: '9', argLatex: '9', num: 1, den: 1 },
      { arg: '81', argLatex: '81', num: 2, den: 1 },
    ],
  },
  {
    caseId: 9,
    base: 81,
    items: [
      { arg: '9', argLatex: '9', num: 1, den: 2 },
      { arg: '1/9', argLatex: '\\frac{1}{9}', num: -1, den: 2 },
    ],
  },
  {
    caseId: 10,
    base: 100,
    items: [
      { arg: '1/10', argLatex: '\\frac{1}{10}', num: -1, den: 2 },
      { arg: '10', argLatex: '10', num: 1, den: 2 },
      { arg: '0.1', argLatex: '0.1', num: -1, den: 2 },
    ],
  },
]);

/**
 * Format an exact rational `{ num, den }` as clean LaTeX.
 */
export function formatRationalLatex(num, den) {
  if (den === 1) return String(num);
  if (num < 0) return `-\\frac{${Math.abs(num)}}{${den}}`;
  return `\\frac{${num}}{${den}}`;
}

/**
 * Generate a deterministic Logarithm question across all 12 original cases.
 *
 * @param {ReturnType<import('../lib/random.js').createRng>} rng
 */
export function generateLogQuestion(rng) {
  const caseIndex = rng.int(1, 12);
  let base;
  let arg;
  let argLatex;
  let num;
  let den;

  if (caseIndex <= 10) {
    const group = LOG_FIXED_CASES[caseIndex - 1];
    const item = rng.pick(group.items);
    base = group.base;
    arg = item.arg;
    argLatex = item.argLatex;
    num = item.num;
    den = item.den;
  } else if (caseIndex === 11) {
    // Bug fix from original: base must be >= 2 (log_1 is undefined) and arg must be string
    base = rng.int(2, 100);
    arg = String(base);
    argLatex = String(base);
    num = 1;
    den = 1;
  } else {
    // Case 12: log_b(1/b) = -1, with base >= 2
    base = rng.int(2, 100);
    arg = `1/${base}`;
    argLatex = `\\frac{1}{${base}}`;
    num = -1;
    den = 1;
  }

  const answer = num / den;
  const answerLatex = formatRationalLatex(num, den);
  const latex = `\\log_{${base}}\\left(${argLatex}\\right)`;

  const exponentLatex = den === 1 ? String(num) : answerLatex;
  const steps = [
    {
      note: 'Rewrite the logarithm in exponential form:',
      latex: `\\log_{${base}}\\left(${argLatex}\\right) = x \\iff ${base}^{x} = ${argLatex}`,
    },
    {
      note: 'Match the power of the base:',
      latex: `${base}^{${exponentLatex}} = ${argLatex} \\implies x = ${answerLatex}`,
    },
  ];

  return {
    caseIndex,
    base,
    arg,
    argLatex,
    latex,
    answer,
    answerNum: num,
    answerDen: den,
    answerLatex,
    hint: `Ask yourself: "${base} raised to what power equals ${arg}?" Remember negative powers give reciprocals and fractional powers give roots.`,
    steps,
  };
}

/**
 * Grade a student's Logarithm answer (supports integers, fractions like `1/3` or
 * JLM `\frac{-1}{2}`, and terminating decimals like `0.5`).
 *
 * @param {string} rawInput
 * @param {{ answer: number, answerDen: number }} question
 */
export function checkLogAnswer(rawInput, question) {
  const result = checkNumericAnswer(rawInput, question.answer, { tolerance: 1e-6 });
  if (!result.valid) {
    return {
      valid: false,
      correct: false,
      message: 'Please enter a number or fraction (for example 3, -1/2, or 0.5).',
    };
  }
  return {
    valid: true,
    correct: result.correct,
    numericValue: result.numericValue,
    message: result.correct
      ? 'Correct!'
      : question.answerDen > 1 && question.answerDen % 3 === 0
        ? 'Not quite — try entering an exact fraction (e.g. 1/3 or 2/3).'
        : 'Not quite — check the power of the base and try again.',
  };
}
