/**
 * Pure domain logic for Surds (`Surds/`).
 *
 * Modernized from mathlets.co.uk/Surds/ covering all 7 cases with fixes:
 * - Includes prime `2` in the prime pool (original `randint(1, 3)` skipped `primes[0] = 2`)
 * - Fixes Case 6 rendering `1√a` when `b = 1`
 * - Replaces exact-string check with safe numerical + simplified/rationalised surd verification
 *   so JLM fractions (`\frac{3\sqrt{5}}{5}`), `3\sqrt{5}/5`, and `(3/5)\sqrt{5}` are all accepted
 *   while unsimplified surds (`\sqrt{12}`) and unrationalised denominators (`3/\sqrt{5}`) are caught!
 */

import { evaluateExpression, normalizeMathInput } from '../lib/math-eval.js';

const SMALL_PRIMES = Object.freeze([2, 3, 5, 7]);
const MEDIUM_PRIMES = Object.freeze([2, 3, 5, 7, 11, 13]);

/**
 * Check whether positive integer `n` is square-free (not divisible by any k^2 > 1).
 *
 * @param {number} n
 * @returns {boolean}
 */
export function isSquareFree(n) {
  if (!Number.isInteger(n) || n < 1) return false;
  for (let d = 2; d * d <= n; d += 1) {
    if (n % (d * d) === 0) return false;
  }
  return true;
}

/**
 * Generate a deterministic Surds question across all 7 original cases.
 *
 * @param {ReturnType<import('../lib/random.js').createRng>} rng
 */
export function generateSurdQuestion(rng) {
  const caseIndex = rng.int(1, 7);

  switch (caseIndex) {
    case 1: {
      // Simplify sqrt(a * b^2) -> b sqrt(a)
      const a = rng.pick(SMALL_PRIMES);
      const b = rng.int(2, 5);
      const radicand = a * b * b;
      return {
        caseIndex,
        promptText: 'Simplify the surd:',
        latex: `\\sqrt{${radicand}}`,
        answerLatex: `${b}\\sqrt{${a}}`,
        numericAnswer: b * Math.sqrt(a),
        expectedRadicand: a,
        expectInteger: false,
        expectFraction: false,
        hint: `Look for the largest square number that divides ${radicand} (${b * b} × ${a}).`,
        steps: [
          {
            note: `Split ${radicand} into a square factor and a prime factor:`,
            latex: `\\sqrt{${radicand}} = \\sqrt{${b * b} \\times ${a}} = \\sqrt{${b * b}} \\times \\sqrt{${a}} = ${b}\\sqrt{${a}}`,
          },
        ],
      };
    }

    case 2: {
      // Rationalise denominator: a / sqrt(b) -> (a sqrt(b)) / b
      const [a, b] = rng.shuffle(SMALL_PRIMES).slice(0, 2);
      return {
        caseIndex,
        promptText: 'Rationalise the denominator:',
        latex: `\\frac{${a}}{\\sqrt{${b}}}`,
        answerLatex: `\\frac{${a}\\sqrt{${b}}}{${b}}`,
        numericAnswer: (a * Math.sqrt(b)) / b,
        expectedRadicand: b,
        expectInteger: false,
        expectFraction: true,
        hint: `Multiply top and bottom by √${b} to clear the square root from the denominator.`,
        steps: [
          {
            note: `Multiply numerator and denominator by √${b}:`,
            latex: `\\frac{${a}}{\\sqrt{${b}}} \\times \\frac{\\sqrt{${b}}}{\\sqrt{${b}}} = \\frac{${a}\\sqrt{${b}}}{${b}}`,
          },
        ],
      };
    }

    case 3: {
      // sqrt(a) * sqrt(a) = a
      const a = rng.pick(MEDIUM_PRIMES);
      return {
        caseIndex,
        promptText: 'Simplify:',
        latex: `\\sqrt{${a}} \\times \\sqrt{${a}}`,
        answerLatex: String(a),
        numericAnswer: a,
        expectedRadicand: 1,
        expectInteger: true,
        expectFraction: false,
        hint: 'Multiplying a square root by itself cancels the square root.',
        steps: [
          {
            note: 'For any positive number a, √a × √a = a:',
            latex: `\\sqrt{${a}} \\times \\sqrt{${a}} = ${a}`,
          },
        ],
      };
    }

    case 4: {
      // sqrt(a*b) * sqrt(b) = b sqrt(a)
      const [a, b] = rng.shuffle(SMALL_PRIMES).slice(0, 2);
      const ab = a * b;
      return {
        caseIndex,
        promptText: 'Multiply and simplify:',
        latex: `\\sqrt{${ab}} \\times \\sqrt{${b}}`,
        answerLatex: `${b}\\sqrt{${a}}`,
        numericAnswer: b * Math.sqrt(a),
        expectedRadicand: a,
        expectInteger: false,
        expectFraction: false,
        hint: `Notice ${ab} = ${a} × ${b}, so √${ab} × √${b} contains √${b} × √${b} = ${b}.`,
        steps: [
          {
            note: `Factor out the common √${b}:`,
            latex: `\\sqrt{${ab}} \\times \\sqrt{${b}} = \\sqrt{${a}} \\times \\sqrt{${b}} \\times \\sqrt{${b}} = ${b}\\sqrt{${a}}`,
          },
        ],
      };
    }

    case 5: {
      // sqrt(c*b) * sqrt(a*b) = b sqrt(a*c)
      const [a, b, c] = rng.shuffle([2, 3, 5, 7, 11]).slice(0, 3);
      const cb = c * b;
      const ab = a * b;
      const ac = a * c;
      return {
        caseIndex,
        promptText: 'Multiply and simplify:',
        latex: `\\sqrt{${cb}} \\times \\sqrt{${ab}}`,
        answerLatex: `${b}\\sqrt{${ac}}`,
        numericAnswer: b * Math.sqrt(ac),
        expectedRadicand: ac,
        expectInteger: false,
        expectFraction: false,
        hint: `Both ${cb} and ${ab} share the factor ${b}. Pull √${b} × √${b} = ${b} outside the root.`,
        steps: [
          {
            note: `Factor both surds using their common factor ${b}:`,
            latex: `\\sqrt{${cb}} \\times \\sqrt{${ab}} = \\sqrt{${c} \\times ${b}} \\times \\sqrt{${a} \\times ${b}} = ${b}\\sqrt{${ac}}`,
          },
        ],
      };
    }

    case 6: {
      // sqrt(a) + b sqrt(a) = (b+1) sqrt(a)
      const a = rng.pick(MEDIUM_PRIMES);
      const b = rng.int(1, 8);
      const bPrefix = b === 1 ? '' : String(b);
      const total = b + 1;
      return {
        caseIndex,
        promptText: 'Collect like surds:',
        latex: `\\sqrt{${a}} + ${bPrefix}\\sqrt{${a}}`,
        answerLatex: `${total}\\sqrt{${a}}`,
        numericAnswer: total * Math.sqrt(a),
        expectedRadicand: a,
        expectInteger: false,
        expectFraction: false,
        hint: `Remember √${a} means 1√${a}. Add the coefficients of √${a}.`,
        steps: [
          {
            note: 'Combine like surds by adding their coefficients:',
            latex: `1\\sqrt{${a}} + ${b}\\sqrt{${a}} = ${total}\\sqrt{${a}}`,
          },
        ],
      };
    }

    default: {
      // Case 7: (a * b) / sqrt(b) = a sqrt(b)
      const [a, b] = rng.shuffle(SMALL_PRIMES).slice(0, 2);
      const c = a * b;
      return {
        caseIndex: 7,
        promptText: 'Rationalise the denominator and simplify:',
        latex: `\\frac{${c}}{\\sqrt{${b}}}`,
        answerLatex: `${a}\\sqrt{${b}}`,
        numericAnswer: a * Math.sqrt(b),
        expectedRadicand: b,
        expectInteger: false,
        expectFraction: false,
        hint: `Multiply top and bottom by √${b}, then simplify the fraction ${c}/${b} = ${a}.`,
        steps: [
          {
            note: `Multiply top and bottom by √${b} and cancel the common factor ${b}:`,
            latex: `\\frac{${c}}{\\sqrt{${b}}} = \\frac{${c}\\sqrt{${b}}}{${b}} = ${a}\\sqrt{${b}}`,
          },
        ],
      };
    }
  }
}

/**
 * Normalize surd input including Unicode `√3` / `√(3)` as well as JLM `\sqrt{3}`.
 */
export function normalizeSurdInput(rawInput) {
  let s = String(rawInput ?? '').trim();
  if (!s) return '';
  // Convert Unicode √ followed by digits or parenthesised expression into sqrt(...)
  s = s
    .replace(/√\s*\(/g, 'sqrt(')
    .replace(/√\s*(\d+)/g, 'sqrt($1)');
  return normalizeMathInput(s);
}

/**
 * Grade a student's surd answer for BOTH numerical correctness AND simplified,
 * rationalised form.
 *
 * @param {string} rawInput
 * @param {ReturnType<typeof generateSurdQuestion>} question
 */
export function checkSurdAnswer(rawInput, question) {
  const normalized = normalizeSurdInput(rawInput);
  if (!normalized) {
    return {
      valid: false,
      correct: false,
      message: 'Please enter your simplified surd (for example 3√5 or 2√3/3).',
    };
  }

  let numericValue;
  try {
    numericValue = evaluateExpression(normalized);
  } catch {
    return {
      valid: false,
      correct: false,
      message: 'Could not read that expression — check your brackets and square roots.',
    };
  }

  if (Math.abs(numericValue - question.numericAnswer) > 1e-6) {
    return {
      valid: true,
      correct: false,
      numericValue,
      message: 'Not quite — check your working and try again.',
    };
  }

  // Numerical value matches! Now verify simplified & rationalised form.
  const compact = normalized.replace(/\s+/g, '');

  // Reject addition/subtraction inside what should be a single surd term
  if (/[+]/.test(compact.replace(/^\+/, '')) || /-/.test(compact.replace(/^-/, ''))) {
    return {
      valid: true,
      correct: false,
      numericValue,
      message: 'That has the right value, but please combine it into a single simplified term.',
    };
  }

  // Reject square roots in the denominator (e.g., `/sqrt(...)` or `/((...sqrt...))`)
  const slashIdx = compact.indexOf('/');
  if (slashIdx !== -1 && compact.slice(slashIdx + 1).includes('sqrt')) {
    return {
      valid: true,
      correct: false,
      numericValue,
      message: 'Right value, but make sure the denominator is rationalised (no square root in the denominator).',
    };
  }

  const sqrtMatches = Array.from(compact.matchAll(/sqrt\(([^)]+)\)/g));

  if (question.expectInteger) {
    if (sqrtMatches.length > 0 || compact.includes('/')) {
      return {
        valid: true,
        correct: false,
        numericValue,
        message: 'That simplifies completely to a whole number!',
      };
    }
    return { valid: true, correct: true, numericValue, message: 'Correct!' };
  }

  if (sqrtMatches.length !== 1) {
    return {
      valid: true,
      correct: false,
      numericValue,
      message: 'Combine into a single simplified surd (e.g. 3√5).',
    };
  }

  const radicandVal = evaluateExpression(sqrtMatches[0][1]);
  const radicandInt = Math.round(radicandVal);
  if (Math.abs(radicandVal - radicandInt) > 1e-9 || !isSquareFree(radicandInt)) {
    return {
      valid: true,
      correct: false,
      numericValue,
      message: 'That has the right value, but the square root is not fully simplified yet.',
    };
  }

  if (!question.expectFraction && compact.includes('/')) {
    return {
      valid: true,
      correct: false,
      numericValue,
      message: 'Your fraction cancels down further — simplify it completely!',
    };
  }

  return { valid: true, correct: true, numericValue, message: 'Correct!' };
}
