/**
 * Pure domain logic for Rounding & Bounds (`rounding/`).
 *
 * Modernized from mathlets.co.uk/rounding/ with bug fixes:
 * - Fixes default level bug (original defaulted to GCSE Level 2 even when linked as Level 1)
 * - Uses exact decimal-string arithmetic for rounding & bounds (eliminating binary
 *   floating-point half-way errors like 1.005 -> 1.00 and `substr(0,10)` scientific-notation bugs)
 * - Fixes empty-string check bug (`"" * 1 == 0`)
 * - Level 0 (Level 1): Decimal places, powers of 10, and significant figures
 * - Level 1 (Level 2): Includes Upper & Lower Error Bounds (`lower ≤ x < upper`)
 */

import { normalizeMathInput } from '../lib/math-eval.js';

const DP_LABELS = Object.freeze({
  '-3': 'the nearest 1000',
  '-2': 'the nearest 100',
  '-1': 'the nearest 10',
  0: 'the nearest whole number',
  1: '1 decimal place',
  2: '2 decimal places',
  3: '3 decimal places',
  4: '4 decimal places',
});

const SF_LABELS = Object.freeze({
  1: '1 significant figure',
  2: '2 significant figures',
  3: '3 significant figures',
});

/**
 * Format an exact integer value `scaledInt * 10^pow10` as a plain decimal string
 * (never scientific notation, no unnecessary trailing decimal zeros).
 *
 * @param {number | bigint} scaledInt
 * @param {number} pow10 Power of 10 multiplier (negative => decimal places)
 * @returns {string}
 */
export function formatExactDecimal(scaledInt, pow10) {
  const n = BigInt(scaledInt);
  const neg = n < 0n;
  const absStr = (neg ? -n : n).toString();

  if (absStr === '0') return '0';

  if (pow10 >= 0) {
    return (neg ? '-' : '') + absStr + '0'.repeat(pow10);
  }

  const decPlaces = -pow10;
  const padded = absStr.padStart(decPlaces + 1, '0');
  const intPart = padded.slice(0, padded.length - decPlaces);
  const fracPart = padded.slice(padded.length - decPlaces).replace(/0+$/, '');
  const body = fracPart ? `${intPart}.${fracPart}` : intPart;
  return neg ? `-${body}` : body;
}

/**
 * Parse a plain positive decimal string into `{ digits, decIndex }`:
 * value = (integer from `digits`) * 10^(decIndex - digits.length).
 *
 * @param {string} numStr
 */
function parsePositiveDecimal(numStr) {
  const clean = String(numStr).trim();
  const [intPartRaw, fracPartRaw = ''] = clean.split('.');
  const intPart = intPartRaw.replace(/^0+/, '') || '0';
  const fracPart = fracPartRaw.replace(/0+$/, '');
  const combined = (intPart === '0' ? '' : intPart) + fracPart;
  const firstNonZero = combined.search(/[1-9]/);
  if (firstNonZero === -1) {
    return { sigDigits: '0', firstPlacePow10: 0, rawInt: 0n, pow10: 0 };
  }
  const sigDigits = combined.slice(firstNonZero);
  const firstPlacePow10 =
    intPart !== '0' ? intPart.length - 1 : -(fracPart.search(/[1-9]/) + 1);
  return {
    sigDigits,
    firstPlacePow10,
    rawInt: BigInt(sigDigits),
    pow10: firstPlacePow10 - (sigDigits.length - 1),
  };
}

/**
 * Exact half-up rounding of a decimal string to `dp` decimal places
 * (negative `dp` rounds to nearest 10, 100, 1000).
 *
 * @param {string} numStr
 * @param {number} dp
 * @returns {string}
 */
export function roundDecimalToDp(numStr, dp) {
  const parsed = parsePositiveDecimal(numStr);
  if (parsed.sigDigits === '0') return '0';

  // Target unit is 10^(-dp)
  const targetPow10 = -dp;
  const dropDigits = targetPow10 - parsed.pow10;
  if (dropDigits <= 0) {
    return formatExactDecimal(parsed.rawInt, parsed.pow10);
  }

  const divisor = 10n ** BigInt(dropDigits);
  const half = divisor / 2n;
  const quotient = parsed.rawInt / divisor;
  const remainder = parsed.rawInt % divisor;
  const roundedInt = remainder >= half ? quotient + 1n : quotient;

  return formatExactDecimal(roundedInt, targetPow10);
}

/**
 * Exact half-up rounding of a positive decimal string to `sf` significant figures.
 *
 * @param {string} numStr
 * @param {number} sf
 * @returns {string}
 */
export function roundDecimalToSf(numStr, sf) {
  const parsed = parsePositiveDecimal(numStr);
  if (parsed.sigDigits === '0') return '0';

  const len = parsed.sigDigits.length;
  if (len <= sf) {
    return formatExactDecimal(parsed.rawInt, parsed.pow10);
  }

  const dropDigits = len - sf;
  const divisor = 10n ** BigInt(dropDigits);
  const half = divisor / 2n;
  const quotient = parsed.rawInt / divisor;
  const remainder = parsed.rawInt % divisor;
  const roundedInt = remainder >= half ? quotient + 1n : quotient;
  const targetPow10 = parsed.pow10 + dropDigits;

  return formatExactDecimal(roundedInt, targetPow10);
}

/**
 * Generate a random digit string of length `len` with non-zero first and last digits.
 */
function randomDigitString(rng, len) {
  let out = String(rng.int(1, 9));
  for (let i = 1; i < len - 1; i += 1) {
    out += String(rng.int(0, 9));
  }
  if (len > 1) {
    out += String(rng.int(1, 9));
  }
  return out;
}

/**
 * Generate a Rounding or Bounds question from a seeded RNG.
 * - Level `'0'` (Level 1): Case 1 (d.p. / powers of 10) or Case 2 (s.f.)
 * - Level `'1'` (Level 2): Cases 1 & 2 (50%) + Upper & Lower Bounds (50%)
 *
 * @param {ReturnType<import('../lib/random.js').createRng>} rng
 * @param {string} [level='0']
 */
export function generateRoundingQuestion(rng, level = '0') {
  const maxChoice = String(level) === '1' ? 4 : 2;
  const kind = rng.int(1, maxChoice);

  if (kind === 1) {
    // Decimal places or nearest 10/100/1000
    for (let attempt = 0; attempt < 40; attempt += 1) {
      const dp = rng.int(-3, 4);
      const digitCount = rng.int(4, 7);
      const digits = randomDigitString(rng, digitCount);
      // Place decimal point so the value is larger than the rounding unit and has extra digits to round
      const extraRight = rng.int(1, 3);
      const pow10 = -dp - extraRight;
      const valueText = formatExactDecimal(BigInt(digits), pow10);
      const answerText = roundDecimalToDp(valueText, dp);

      if (answerText === '0' || answerText === valueText) continue;

      const label = DP_LABELS[dp];
      return {
        mode: 'single',
        kind: 'dp',
        level: String(level),
        valueText,
        targetLabel: label,
        promptText: `Round ${valueText} to ${label}.`,
        promptLatex: `${valueText} \\quad \\text{(to ${label})}`,
        answer: Number(answerText),
        answerText,
        hint: `Identify the digit in the "${label}" column, then check the very next digit to its right (5 or more rounds up).`,
        steps: [
          {
            note: `Round ${valueText} to ${label}:`,
            latex: `${valueText} \\approx ${answerText}`,
          },
        ],
      };
    }
  }

  if (kind === 2) {
    // Significant figures (1, 2, or 3 s.f.)
    for (let attempt = 0; attempt < 40; attempt += 1) {
      const sf = rng.int(1, 3);
      const digitCount = rng.int(sf + 2, sf + 4);
      const digits = randomDigitString(rng, digitCount);
      // Exponent of the leading significant digit between -3 (0.00...) and 5 (hundreds of thousands)
      const firstPow10 = rng.int(-3, 5);
      const pow10 = firstPow10 - (digitCount - 1);
      const valueText = formatExactDecimal(BigInt(digits), pow10);
      const answerText = roundDecimalToSf(valueText, sf);

      if (answerText === '0' || answerText === valueText) continue;

      const label = SF_LABELS[sf];
      return {
        mode: 'single',
        kind: 'sf',
        level: String(level),
        valueText,
        targetLabel: label,
        promptText: `Round ${valueText} to ${label}.`,
        promptLatex: `${valueText} \\quad \\text{(to ${label})}`,
        answer: Number(answerText),
        answerText,
        hint: `Count ${sf} significant ${sf === 1 ? 'digit' : 'digits'} starting from the first non-zero digit, then check the next digit (5 or more rounds up).`,
        steps: [
          {
            note: `Count ${label} from the first non-zero digit and round:`,
            latex: `${valueText} \\approx ${answerText}`,
          },
        ],
      };
    }
  }

  // Upper & Lower Bounds (Level 2)
  const sf = rng.int(1, 3);
  const loMantissa = sf === 1 ? 2 : 10 ** (sf - 1) + 1;
  const hiMantissa = 10 ** sf - 1;
  let mantissa = rng.int(loMantissa, hiMantissa);
  // Avoid ambiguous trailing zeros on sf >= 2 (e.g. 200 to 2 s.f.) unless decimal
  if (sf >= 2 && mantissa % 10 === 0) {
    mantissa += rng.int(1, 9);
  }

  // Place value of the last significant figure: 10^unitPow10
  const firstPow10 = rng.int(-2, 3);
  const unitPow10 = firstPow10 - (sf - 1);

  const valueText = formatExactDecimal(BigInt(mantissa), unitPow10);
  const unitText = formatExactDecimal(1n, unitPow10);
  const halfUnitText = formatExactDecimal(5n, unitPow10 - 1);

  const lowerText = formatExactDecimal(BigInt(mantissa) * 10n - 5n, unitPow10 - 1);
  const upperText = formatExactDecimal(BigInt(mantissa) * 10n + 5n, unitPow10 - 1);
  const label = SF_LABELS[sf];

  return {
    mode: 'bounds',
    kind: 'bounds',
    level: String(level),
    valueText,
    targetLabel: label,
    promptText: `If x = ${valueText} when rounded to ${label}, find the error interval for x.`,
    promptLatex: `x = ${valueText} \\quad \\text{(rounded to ${label})}`,
    lower: Number(lowerText),
    upper: Number(upperText),
    lowerText,
    upperText,
    hint: `The rounding unit for ${label} here is ${unitText}. Subtract and add half of that (${halfUnitText}) to get the lower and upper bounds.`,
    steps: [
      {
        note: `The rounding accuracy (${label}) is ${unitText}, so half a unit is ${halfUnitText}:`,
        latex: `\\frac{${unitText}}{2} = ${halfUnitText}`,
      },
      {
        note: 'Subtract for the lower bound and add for the upper bound:',
        latex: `${lowerText} \\le x < ${upperText}`,
      },
    ],
  };
}

/**
 * Parse a single plain numeric answer strictly (rejects empty string & unevaluated expressions).
 */
function parseStrictDecimalInput(raw) {
  const normalized = normalizeMathInput(raw);
  if (!normalized) return { ok: false, value: null };
  const compact = normalized.replace(/\s+/g, '');
  if (!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(compact)) {
    return { ok: false, value: null };
  }
  const num = Number(compact);
  if (!Number.isFinite(num)) return { ok: false, value: null };
  return { ok: true, value: num };
}

/**
 * Grade a student's Rounding or Bounds answer.
 * - For single rounding questions: `rawInput` is a string.
 * - For bounds questions: `rawInput` is `{ lower: string, upper: string }`.
 *
 * @param {string | { lower: string, upper: string }} rawInput
 * @param {ReturnType<typeof generateRoundingQuestion>} question
 */
export function checkRoundingAnswer(rawInput, question) {
  if (question.mode === 'bounds') {
    const lowerRaw = typeof rawInput === 'object' && rawInput !== null ? rawInput.lower : '';
    const upperRaw = typeof rawInput === 'object' && rawInput !== null ? rawInput.upper : '';
    const lo = parseStrictDecimalInput(lowerRaw);
    const hi = parseStrictDecimalInput(upperRaw);

    if (!lo.ok || !hi.ok) {
      return {
        valid: false,
        correct: false,
        message: 'Please enter valid numbers for both the lower bound and upper bound.',
      };
    }

    const loOk = Math.abs(lo.value - question.lower) < 1e-12;
    const hiOk = Math.abs(hi.value - question.upper) < 1e-12;
    if (loOk && hiOk) {
      return { valid: true, correct: true, message: 'Correct!' };
    }
    if (loOk && !hiOk) {
      return {
        valid: true,
        correct: false,
        message: 'Your lower bound is correct, but check your upper bound.',
      };
    }
    if (!loOk && hiOk) {
      return {
        valid: true,
        correct: false,
        message: 'Your upper bound is correct, but check your lower bound.',
      };
    }
    return {
      valid: true,
      correct: false,
      message: 'Not quite — add and subtract half of the rounding unit.',
    };
  }

  const parsed = parseStrictDecimalInput(typeof rawInput === 'string' ? rawInput : '');
  if (!parsed.ok) {
    return {
      valid: false,
      correct: false,
      message: 'Please enter a single rounded number.',
    };
  }

  const correct = Math.abs(parsed.value - question.answer) < 1e-12;
  return {
    valid: true,
    correct,
    numericValue: parsed.value,
    message: correct ? 'Correct!' : 'Not quite — check which digit you are rounding to and try again.',
  };
}
