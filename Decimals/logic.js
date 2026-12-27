/**
 * Pure domain logic for Decimals (`Decimals/`).
 *
 * Modernized from mathlets.co.uk/Decimals/ covering all 4 cases with bug fixes:
 * - Uses exact scaled-integer arithmetic so decimal results never suffer float drift
 * - Fixes Case 3 bug where generated digits r3 and r4 were unused (had `r1+r1`)
 * - Fixes negative-answer crash (`eval(QUESTION + "-" + ans)` with negative `ans`)
 * - Caps Case 1 leading zeros at 3 (avoiding unreadable 9-zero strings like 0.0000000002)
 */

import { normalizeMathInput } from '../lib/math-eval.js';

/**
 * Format an exact integer divided by 10^scale as a clean decimal string
 * with no trailing fractional zeros and no scientific notation.
 *
 * @param {number} scaledInt Integer numerator
 * @param {number} scale Non-negative power of 10 denominator
 * @returns {string}
 */
export function formatScaledDecimal(scaledInt, scale) {
  const neg = scaledInt < 0;
  const abs = Math.abs(Math.round(scaledInt));
  if (scale <= 0) {
    const mult = 10 ** Math.abs(scale);
    return (neg ? '-' : '') + String(abs * mult);
  }
  const digits = String(abs).padStart(scale + 1, '0');
  const intPart = digits.slice(0, digits.length - scale);
  let fracPart = digits.slice(digits.length - scale).replace(/0+$/, '');
  const body = fracPart ? `${intPart}.${fracPart}` : intPart;
  return neg && body !== '0' ? `-${body}` : body;
}

/**
 * Generate a deterministic Decimals question across all 4 original cases.
 *
 * @param {ReturnType<import('../lib/random.js').createRng>} rng
 */
export function generateDecimalQuestion(rng) {
  const caseIndex = rng.int(0, 3);

  if (caseIndex === 0) {
    // Case 0: 0.r1 × 0.r2
    const r1 = rng.int(1, 9);
    const r2 = rng.int(1, 9);
    const productInt = r1 * r2;
    const answerText = formatScaledDecimal(productInt, 2);
    const aText = `0.${r1}`;
    const bText = `0.${r2}`;
    return {
      caseIndex,
      latex: `${aText} \\times ${bText}`,
      expression: `${aText}*${bText}`,
      answer: Number(answerText),
      answerText,
      hint: `Multiply ${r1} × ${r2} = ${productInt}, then count the total decimal places (2).`,
      steps: [
        {
          note: 'Multiply the digits ignoring the decimal points:',
          latex: `${r1} \\times ${r2} = ${productInt}`,
        },
        {
          note: 'Both numbers have 1 decimal place (2 decimal places in total):',
          latex: `${aText} \\times ${bText} = ${answerText}`,
        },
      ],
    };
  }

  if (caseIndex === 1) {
    // Case 1: r1.r2 × 0.(0..0)r3
    const zeroCount = rng.int(0, 3);
    const zeros = '0'.repeat(zeroCount);
    const r1 = rng.int(1, 4);
    const r2 = rng.int(1, 9);
    const r3 = rng.int(1, 2);

    const aInt = r1 * 10 + r2; // scale 1
    const bScale = zeroCount + 1;
    const totalScale = 1 + bScale;
    const productInt = aInt * r3;
    const answerText = formatScaledDecimal(productInt, totalScale);

    const aText = `${r1}.${r2}`;
    const bText = `0.${zeros}${r3}`;

    return {
      caseIndex,
      latex: `${aText} \\times ${bText}`,
      expression: `${aText}*${bText}`,
      answer: Number(answerText),
      answerText,
      hint: `Multiply ${aInt} × ${r3} = ${productInt}, then place the decimal point using 1 + ${bScale} = ${totalScale} decimal places.`,
      steps: [
        {
          note: 'Multiply the significant digits:',
          latex: `${aInt} \\times ${r3} = ${productInt}`,
        },
        {
          note: `Count decimal places: 1 + ${bScale} = ${totalScale} decimal places in total:`,
          latex: `${aText} \\times ${bText} = ${answerText}`,
        },
      ],
    };
  }

  if (caseIndex === 2) {
    // Case 2: r1.r2 ÷ 0.(0..0)r3 with r3 in {1, 2, 5}
    const zeroCount = rng.int(0, 2);
    const zeros = '0'.repeat(zeroCount);
    const r1 = rng.int(1, 2);
    const r2 = rng.int(1, 5);
    const r3 = rng.pick([1, 2, 5]);

    const aText = `${r1}.${r2}`;
    const bText = `0.${zeros}${r3}`;
    const shift = zeroCount + 1; // multiply top & bottom by 10^shift to make divisor an integer `r3`
    const factor = 10 ** shift;
    const numeratorInt = (r1 * 10 + r2) * 10 ** (shift - 1);
    // Multiply numerator by 10 before dividing by r3 (in {1,2,5}) so result is exact integer at scale 1
    const scaledQuotient = (numeratorInt * 10) / r3;
    const answerText = formatScaledDecimal(scaledQuotient, 1);

    return {
      caseIndex,
      latex: `${aText} \\div ${bText}`,
      expression: `${aText}/${bText}`,
      answer: Number(answerText),
      answerText,
      hint: `Multiply both numbers by ${factor} to make the divisor a whole number (${r3}), then divide.`,
      steps: [
        {
          note: `Multiply both numerator and denominator by ${factor} to remove the decimal from the divisor:`,
          latex: `\\frac{${aText}}{${bText}} = \\frac{${numeratorInt}}{${r3}}`,
        },
        {
          note: 'Divide to get the exact decimal:',
          latex: `\\frac{${numeratorInt}}{${r3}} = ${answerText}`,
        },
      ],
    };
  }

  // Case 3: r1.r2 ± 0.r3r4 ± 0.0r5r6 (fixed from original where r3, r4 were unused)
  const r1 = rng.int(1, 9);
  const r2 = rng.int(1, 9);
  const r3 = rng.int(1, 9);
  const r4 = rng.int(1, 9);
  const r5 = rng.int(1, 9);
  const r6 = rng.int(1, 9);

  const s1 = rng.boolean(0.5) ? '+' : '-';
  const s2 = rng.boolean(0.5) ? '+' : '-';

  const t1Text = `${r1}.${r2}`;
  const t2Text = `0.${r3}${r4}`;
  const t3Text = `0.0${r5}${r6}`;

  // Exact thousandths integer arithmetic
  const t1Thou = r1 * 1000 + r2 * 100;
  const t2Thou = r3 * 100 + r4 * 10;
  const t3Thou = r5 * 10 + r6;

  const midThou = s1 === '+' ? t1Thou + t2Thou : t1Thou - t2Thou;
  const finalThou = s2 === '+' ? midThou + t3Thou : midThou - t3Thou;

  const midText = formatScaledDecimal(midThou, 3);
  const answerText = formatScaledDecimal(finalThou, 3);

  return {
    caseIndex,
    latex: `${t1Text} ${s1} ${t2Text} ${s2} ${t3Text}`,
    expression: `${t1Text}${s1}${t2Text}${s2}${t3Text}`,
    answer: Number(answerText),
    answerText,
    hint: 'Line up the decimal points vertically (padding with trailing zeros to thousandths) and work from left to right.',
    steps: [
      {
        note: 'First combine the left two numbers (lining up decimal points):',
        latex: `${t1Text}0 ${s1} ${t2Text} = ${midText}`,
      },
      {
        note: 'Then combine with the third decimal:',
        latex: `${midText} ${s2} ${t3Text} = ${answerText}`,
      },
    ],
  };
}

/**
 * Grade a student's Decimal answer. Requires a single evaluated decimal number
 * (accepts leading sign like `-0.42`, rejects unevaluated expressions).
 *
 * @param {string} rawInput
 * @param {{ answer: number }} question
 */
export function checkDecimalAnswer(rawInput, question) {
  const normalized = normalizeMathInput(rawInput);
  if (!normalized) {
    return { valid: false, correct: false, message: 'Please enter a decimal number.' };
  }

  const compact = normalized.replace(/\s+/g, '');
  if (!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(compact)) {
    return {
      valid: false,
      correct: false,
      message: 'Please give your answer as a single decimal number (e.g. 1.32 or 0.06).',
    };
  }

  const numericValue = Number(compact);
  if (!Number.isFinite(numericValue)) {
    return { valid: false, correct: false, message: 'Please enter a valid decimal number.' };
  }

  const correct = Math.abs(numericValue - question.answer) < 1e-11;
  return {
    valid: true,
    correct,
    numericValue,
    message: correct ? 'Correct!' : 'Not quite — double-check your decimal place value and try again.',
  };
}
