/**
 * Pure domain logic for Percentages (`Percentages/`).
 *
 * Modernized from mathlets.co.uk/Percentages/ covering all 8 cases with bug fixes:
 * - Fixed Case 6 typo ("When an amount is d by..." -> "decreased by")
 * - Fixed Case 5 unformatted float display (e.g. "$262.20000000000005" -> exact 2 d.p.)
 * - Fixed no-op currency stripping (`exp.replace("$","")` without reassignment)
 * - Preserves and improves the "enter working OR final answer" feature with live
 *   safe evaluation via `lib/math-eval.js` (allowing `+`, `-`, `*`, `/`, `^`, brackets!)
 * - Level 0 (Level 1): Cases 0–4 (basic %, integer & decimal increase/decrease)
 * - Level 1 (Level 2): All Cases 0–7 (including reverse percentages & compound interest)
 */

import { evaluateExpression, normalizeMathInput } from '../lib/math-eval.js';

/**
 * Format a number cleanly to up to `maxDecimals` decimal places (trimmed) or fixed 2 d.p. for money.
 */
function fmtNumber(val, maxDecimals = 4) {
  return String(Number(val.toFixed(maxDecimals)));
}

function fmtMoney(val) {
  return val.toFixed(2);
}

/**
 * Generate a deterministic Percentages question across all 8 original cases.
 *
 * @param {ReturnType<import('../lib/random.js').createRng>} rng
 * @param {string} [level='0']
 */
export function generatePercentageQuestion(rng, level = '0') {
  const caseIndex = String(level) === '1' ? rng.int(0, 7) : rng.int(0, 4);

  switch (caseIndex) {
    case 0: {
      // Find b% of a
      const a = rng.int(100, 300);
      const b = rng.int(1, 20);
      const multiplier = fmtNumber(b / 100, 4);
      const answer = (a * b) / 100;
      return {
        caseIndex,
        promptText: `Find ${b}% of ${a}.`,
        promptLatex: `${b}\\% \\text{ of } ${a}`,
        answer,
        answerText: fmtNumber(answer, 2),
        tolerance: 0.01,
        hint: `Convert ${b}% to the decimal ${multiplier} and multiply by ${a}.`,
        steps: [
          {
            note: `Multiply ${a} by the percentage as a decimal (${multiplier}):`,
            latex: `${a} \\times ${multiplier} = ${fmtNumber(answer, 2)}`,
          },
        ],
      };
    }

    case 1: {
      // Increase a by b% (integer %)
      const a = rng.int(100, 300);
      const b = rng.int(1, 120);
      const multiplier = fmtNumber(1 + b / 100, 4);
      const answer = (a * (100 + b)) / 100;
      return {
        caseIndex,
        promptText: `Increase ${a} by ${b}%.`,
        promptLatex: `${a} \\text{ increased by } ${b}\\%`,
        answer,
        answerText: fmtNumber(answer, 2),
        tolerance: 0.01,
        hint: `Use the percentage multiplier 1 + ${fmtNumber(b / 100, 4)} = ${multiplier}.`,
        steps: [
          {
            note: `An increase of ${b}% multiplies by ${multiplier}:`,
            latex: `${a} \\times ${multiplier} = ${fmtNumber(answer, 2)}`,
          },
        ],
      };
    }

    case 2: {
      // Decrease a by b% (integer %)
      const a = rng.int(100, 300);
      const b = rng.int(1, 99);
      const multiplier = fmtNumber(1 - b / 100, 4);
      const answer = (a * (100 - b)) / 100;
      return {
        caseIndex,
        promptText: `Decrease ${a} by ${b}%.`,
        promptLatex: `${a} \\text{ decreased by } ${b}\\%`,
        answer,
        answerText: fmtNumber(answer, 2),
        tolerance: 0.01,
        hint: `Use the percentage multiplier 1 - ${fmtNumber(b / 100, 4)} = ${multiplier}.`,
        steps: [
          {
            note: `A decrease of ${b}% multiplies by ${multiplier}:`,
            latex: `${a} \\times ${multiplier} = ${fmtNumber(answer, 2)}`,
          },
        ],
      };
    }

    case 3: {
      // Increase a by decimal b% (1 d.p.)
      const a = rng.int(100, 300);
      let bTenths = rng.int(11, 89);
      if (bTenths % 10 === 0) bTenths += 1;
      const b = bTenths / 10;
      const multiplier = fmtNumber(1 + b / 100, 4);
      const answer = (a * (1000 + bTenths)) / 1000;
      return {
        caseIndex,
        promptText: `Increase ${a} by ${b}%.`,
        promptLatex: `${a} \\text{ increased by } ${b}\\%`,
        answer,
        answerText: fmtNumber(answer, 4),
        tolerance: 0.01,
        hint: `Convert ${b}% to ${fmtNumber(b / 100, 4)}, add 1 to get ${multiplier}, and multiply.`,
        steps: [
          {
            note: `An increase of ${b}% multiplies by ${multiplier}:`,
            latex: `${a} \\times ${multiplier} = ${fmtNumber(answer, 4)}`,
          },
        ],
      };
    }

    case 4: {
      // Decrease a by decimal b% (1 d.p.)
      const a = rng.int(100, 300);
      let bTenths = rng.int(11, 89);
      if (bTenths % 10 === 0) bTenths += 1;
      const b = bTenths / 10;
      const multiplier = fmtNumber(1 - b / 100, 4);
      const answer = (a * (1000 - bTenths)) / 1000;
      return {
        caseIndex,
        promptText: `Decrease ${a} by ${b}%.`,
        promptLatex: `${a} \\text{ decreased by } ${b}\\%`,
        answer,
        answerText: fmtNumber(answer, 4),
        tolerance: 0.01,
        hint: `Convert ${b}% to ${fmtNumber(b / 100, 4)}, subtract from 1 to get ${multiplier}, and multiply.`,
        steps: [
          {
            note: `A decrease of ${b}% multiplies by ${multiplier}:`,
            latex: `${a} \\times ${multiplier} = ${fmtNumber(answer, 4)}`,
          },
        ],
      };
    }

    case 5: {
      // Reverse percentage (increase) — fixes original unformatted float `$c` bug
      const a = rng.int(100, 300);
      const b = rng.int(1, 90);
      const c = (a * (100 + b)) / 100;
      const cText = fmtMoney(c);
      const multiplier = fmtNumber(1 + b / 100, 4);
      return {
        caseIndex,
        promptText: `When an amount is increased by ${b}%, it becomes £${cText}. Find the original amount.`,
        promptLatex: `\\text{Original} \\times ${multiplier} = ${cText}`,
        answer: a,
        answerText: String(a),
        tolerance: 0.01,
        hint: `An increase of ${b}% corresponds to multiplying by ${multiplier}. Divide £${cText} by ${multiplier} to reverse it.`,
        steps: [
          {
            note: `Reverse the ${b}% increase by dividing by ${multiplier}:`,
            latex: `\\frac{${cText}}{${multiplier}} = ${a}`,
          },
        ],
      };
    }

    case 6: {
      // Reverse percentage (decrease) — fixes original "is d by" typo
      const a = rng.int(100, 300);
      const b = rng.int(1, 90);
      const c = (a * (100 - b)) / 100;
      const cText = fmtMoney(c);
      const multiplier = fmtNumber(1 - b / 100, 4);
      return {
        caseIndex,
        promptText: `When an amount is decreased by ${b}%, it becomes £${cText}. Find the original amount.`,
        promptLatex: `\\text{Original} \\times ${multiplier} = ${cText}`,
        answer: a,
        answerText: String(a),
        tolerance: 0.01,
        hint: `A decrease of ${b}% leaves ${100 - b}% (multiplier ${multiplier}). Divide £${cText} by ${multiplier}.`,
        steps: [
          {
            note: `Reverse the ${b}% decrease by dividing by ${multiplier}:`,
            latex: `\\frac{${cText}}{${multiplier}} = ${a}`,
          },
        ],
      };
    }

    default: {
      // Case 7: Compound interest
      const a = rng.int(100, 300);
      const b = rng.int(2, 8);
      const years = rng.int(3, 9);
      const multiplier = fmtNumber(1 + b / 100, 4);
      const answer = a * (1 + b / 100) ** years;
      return {
        caseIndex: 7,
        promptText: `Find how much money you will have after ${years} years if you invest £${a} at ${b}% p.a. compound interest.`,
        promptLatex: `${a} \\times ${multiplier}^{${years}}`,
        answer,
        answerText: fmtMoney(answer),
        tolerance: 0.01,
        hint: `Multiply £${a} by ${multiplier} raised to the power of ${years} (you can type the working directly!).`,
        steps: [
          {
            note: `Apply the annual multiplier ${multiplier} for ${years} years:`,
            latex: `${a} \\times ${multiplier}^{${years}} \\approx ${fmtMoney(answer)}`,
          },
        ],
      };
    }
  }
}

/**
 * Strip currency symbols and evaluate either a working expression (e.g. `250 * 1.05^4`)
 * or a final numeric answer safely via `lib/math-eval.js`.
 *
 * @param {string} rawInput
 */
export function evaluatePercentageWorking(rawInput) {
  const withoutCurrency = String(rawInput ?? '')
    .replace(/[£$€]/g, '')
    .replace(/\\£/g, '')
    .replace(/\\\$/g, '')
    .trim();

  if (!withoutCurrency) {
    return { valid: false, value: null, formatted: '' };
  }

  try {
    const normalized = normalizeMathInput(withoutCurrency);
    if (!normalized) return { valid: false, value: null, formatted: '' };
    const value = evaluateExpression(normalized);
    if (!Number.isFinite(value)) return { valid: false, value: null, formatted: '' };
    const rounded = Math.round(value * 1e9) / 1e9;
    return {
      valid: true,
      value,
      formatted: String(rounded),
    };
  } catch {
    return { valid: false, value: null, formatted: '' };
  }
}

/**
 * Grade a student's Percentage answer (accepts either working expression or final answer).
 *
 * @param {string} rawInput
 * @param {{ answer: number, tolerance?: number }} question
 */
export function checkPercentageAnswer(rawInput, question) {
  const evaluated = evaluatePercentageWorking(rawInput);
  if (!evaluated.valid) {
    return {
      valid: false,
      correct: false,
      message: 'Please enter a number or calculation (for example 200 × 1.15 or 230).',
    };
  }

  const tol = question.tolerance ?? 0.01;
  const correct = Math.abs(evaluated.value - question.answer) < tol;
  return {
    valid: true,
    correct,
    numericValue: evaluated.value,
    message: correct
      ? 'Correct!'
      : `Your expression evaluates to ${fmtNumber(evaluated.value, 2)} — check your percentage multiplier and try again.`,
  };
}
