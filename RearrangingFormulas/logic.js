/**
 * Pure question generation, domain-safe variable normalization, and symbolic
 * equivalence grading for Rearranging Formulas (`RearrangingFormulas/`).
 *
 * Covers all 12 physics & mathematics formulas (23 rearrangements) from
 * mathlets.co.uk/RearrangingFormulas, fixing the original Case 6 typo
 * (`28*s/(u+v)` -> `2*s/(u+v)`) and removing unsafe `eval(...)` calls.
 */

import {
  areNumbersEqual,
  evaluateExpression,
  normalizeMathInput,
  parseExpression,
} from '../lib/math-eval.js';

/**
 * Normalize subscripts (`r_1`, `r_2`, `A_0`) and Greek `\lambda` into single-letter
 * tokens (`p`, `q`, `B`, `L`) so implicit multiplication (`R r_2`, `u t`, `m c^2`)
 * parses cleanly in `lib/math-eval.js`.
 *
 * @param {string} raw
 * @param {{ subjectLatex: string, subjectToken: string }} question
 */
export function normalizeRearrangeInput(raw, question) {
  let s = String(raw ?? '').trim();
  if (!s) return '';

  // Strip LaTeX sizing/spacing first
  s = s
    .replace(/\\left\s*/g, '')
    .replace(/\\right\s*/g, '')
    .replace(/\\nbsp/g, ' ')
    .replace(/\\[,;:!]/g, ' ');

  // Map special multi-char / Greek / subscripted variables to single-letter tokens
  s = s
    .replace(/\\lambda\b/gi, 'L')
    .replace(/λ/g, 'L')
    .replace(/\blambda\b/gi, 'L')
    .replace(/A_\{0\}|A_0|A₀|\bA0\b/g, 'B')
    .replace(/r_\{1\}|r_1|r₁|\br1\b/g, 'p')
    .replace(/r_\{2\}|r_2|r₂|\br2\b/g, 'q')
    .replace(/√/g, 'sqrt');

  // Strip optional "<subject> =" prefix (e.g. "I = V/R" or "L = ln(2)/T")
  const subj = question?.subjectToken;
  if (subj) {
    const eqIdx = s.indexOf('=');
    if (eqIdx !== -1) {
      const lhs = s.slice(0, eqIdx).trim();
      if (lhs === subj) {
        s = s.slice(eqIdx + 1).trim();
      }
    }
  }

  return normalizeMathInput(s);
}

/**
 * All 23 formula rearrangements grouped across the 12 original formulas.
 * Internal canonical tokens:
 *   r_1 -> p, r_2 -> q, A_0 -> B, lambda -> L
 */
export const FORMULA_ITEMS = Object.freeze([
  // 1. V = I R
  {
    id: 'ohm-I',
    caseId: 1,
    formulaLatex: 'V = I R',
    subjectLatex: 'I',
    subjectToken: 'I',
    answerExpr: 'V / R',
    answerLatex: '\\frac{V}{R}',
    variables: ['V', 'R'],
    hint: 'Divide both sides by R to isolate I.',
    steps: [{ note: 'Divide both sides by R:', latex: 'I = \\frac{V}{R}' }],
  },
  {
    id: 'ohm-R',
    caseId: 1,
    formulaLatex: 'V = I R',
    subjectLatex: 'R',
    subjectToken: 'R',
    answerExpr: 'V / I',
    answerLatex: '\\frac{V}{I}',
    variables: ['V', 'I'],
    hint: 'Divide both sides by I to isolate R.',
    steps: [{ note: 'Divide both sides by I:', latex: 'R = \\frac{V}{I}' }],
  },

  // 2. P = I^2 R
  {
    id: 'power-R',
    caseId: 2,
    formulaLatex: 'P = I^{2} R',
    subjectLatex: 'R',
    subjectToken: 'R',
    answerExpr: 'P / (I^2)',
    answerLatex: '\\frac{P}{I^{2}}',
    variables: ['P', 'I'],
    hint: 'Divide both sides by I².',
    steps: [{ note: 'Divide both sides by I²:', latex: 'R = \\frac{P}{I^{2}}' }],
  },
  {
    id: 'power-I',
    caseId: 2,
    formulaLatex: 'P = I^{2} R',
    subjectLatex: 'I',
    subjectToken: 'I',
    answerExpr: 'sqrt(P / R)',
    answerLatex: '\\sqrt{\\frac{P}{R}}',
    variables: ['P', 'R'],
    hint: 'Divide both sides by R, then take the square root.',
    steps: [
      { note: 'Divide both sides by R:', latex: 'I^{2} = \\frac{P}{R}' },
      { note: 'Take the square root:', latex: 'I = \\sqrt{\\frac{P}{R}}' },
    ],
  },

  // 3. 1/R = 1/r_1 + 1/r_2
  {
    id: 'parallel-r1',
    caseId: 3,
    formulaLatex: '\\frac{1}{R} = \\frac{1}{r_{1}} + \\frac{1}{r_{2}}',
    subjectLatex: 'r_{1}',
    subjectToken: 'p',
    answerExpr: '(R * q) / (q - R)',
    answerLatex: '\\frac{R r_{2}}{r_{2} - R}',
    variables: ['R', 'q'],
    hint: 'Subtract 1/r₂ from both sides, combine into a single fraction, then take the reciprocal.',
    steps: [
      { note: 'Subtract 1/r₂ from both sides:', latex: '\\frac{1}{r_{1}} = \\frac{1}{R} - \\frac{1}{r_{2}} = \\frac{r_{2} - R}{R r_{2}}' },
      { note: 'Invert both sides:', latex: 'r_{1} = \\frac{R r_{2}}{r_{2} - R}' },
    ],
  },
  {
    id: 'parallel-r2',
    caseId: 3,
    formulaLatex: '\\frac{1}{R} = \\frac{1}{r_{1}} + \\frac{1}{r_{2}}',
    subjectLatex: 'r_{2}',
    subjectToken: 'q',
    answerExpr: '(R * p) / (p - R)',
    answerLatex: '\\frac{R r_{1}}{r_{1} - R}',
    variables: ['R', 'p'],
    hint: 'Subtract 1/r₁ from both sides, combine over a common denominator, then invert.',
    steps: [
      { note: 'Subtract 1/r₁ from both sides:', latex: '\\frac{1}{r_{2}} = \\frac{1}{R} - \\frac{1}{r_{1}} = \\frac{r_{1} - R}{R r_{1}}' },
      { note: 'Invert both sides:', latex: 'r_{2} = \\frac{R r_{1}}{r_{1} - R}' },
    ],
  },

  // 4. F = ma
  {
    id: 'newton-a',
    caseId: 4,
    formulaLatex: 'F = m a',
    subjectLatex: 'a',
    subjectToken: 'a',
    answerExpr: 'F / m',
    answerLatex: '\\frac{F}{m}',
    variables: ['F', 'm'],
    hint: 'Divide both sides by m.',
    steps: [{ note: 'Divide both sides by m:', latex: 'a = \\frac{F}{m}' }],
  },
  {
    id: 'newton-m',
    caseId: 4,
    formulaLatex: 'F = m a',
    subjectLatex: 'm',
    subjectToken: 'm',
    answerExpr: 'F / a',
    answerLatex: '\\frac{F}{a}',
    variables: ['F', 'a'],
    hint: 'Divide both sides by a.',
    steps: [{ note: 'Divide both sides by a:', latex: 'm = \\frac{F}{a}' }],
  },

  // 5. s = ut + (1/2)at^2
  {
    id: 'suvat1-u',
    caseId: 5,
    formulaLatex: 's = u t + \\frac{1}{2} a t^{2}',
    subjectLatex: 'u',
    subjectToken: 'u',
    answerExpr: '(s - 0.5 * a * t^2) / t',
    answerLatex: '\\frac{s - \\frac{1}{2} a t^{2}}{t}',
    variables: ['s', 'a', 't'],
    hint: 'Subtract ½at² from both sides, then divide by t.',
    steps: [
      { note: 'Subtract ½at²:', latex: 'u t = s - \\frac{1}{2} a t^{2}' },
      { note: 'Divide by t:', latex: 'u = \\frac{s - \\frac{1}{2} a t^{2}}{t} = \\frac{s}{t} - \\frac{1}{2} a t' },
    ],
  },
  {
    id: 'suvat1-a',
    caseId: 5,
    formulaLatex: 's = u t + \\frac{1}{2} a t^{2}',
    subjectLatex: 'a',
    subjectToken: 'a',
    answerExpr: '2 * (s - u * t) / (t^2)',
    answerLatex: '\\frac{2(s - u t)}{t^{2}}',
    variables: ['s', 'u', 't'],
    hint: 'Subtract ut from both sides, multiply by 2, then divide by t².',
    steps: [
      { note: 'Subtract ut and multiply by 2:', latex: 'a t^{2} = 2(s - u t)' },
      { note: 'Divide by t²:', latex: 'a = \\frac{2(s - u t)}{t^{2}}' },
    ],
  },

  // 6. s = (u + v)t / 2  (fixes original 28*s/(u+v) typo!)
  {
    id: 'suvat2-u',
    caseId: 6,
    formulaLatex: 's = \\frac{u + v}{2} t',
    subjectLatex: 'u',
    subjectToken: 'u',
    answerExpr: '(2 * s) / t - v',
    answerLatex: '\\frac{2 s}{t} - v',
    variables: ['s', 't', 'v'],
    hint: 'Multiply by 2, divide by t, then subtract v.',
    steps: [
      { note: 'Multiply by 2 and divide by t:', latex: 'u + v = \\frac{2 s}{t}' },
      { note: 'Subtract v:', latex: 'u = \\frac{2 s}{t} - v' },
    ],
  },
  {
    id: 'suvat2-t',
    caseId: 6,
    formulaLatex: 's = \\frac{u + v}{2} t',
    subjectLatex: 't',
    subjectToken: 't',
    answerExpr: '(2 * s) / (u + v)',
    answerLatex: '\\frac{2 s}{u + v}',
    variables: ['s', 'u', 'v'],
    hint: 'Multiply both sides by 2, then divide by (u + v).',
    steps: [
      { note: 'Multiply both sides by 2:', latex: '2 s = (u + v) t' },
      { note: 'Divide by (u + v):', latex: 't = \\frac{2 s}{u + v}' },
    ],
  },

  // 7. s = vt - (1/2)at^2
  {
    id: 'suvat3-v',
    caseId: 7,
    formulaLatex: 's = v t - \\frac{1}{2} a t^{2}',
    subjectLatex: 'v',
    subjectToken: 'v',
    answerExpr: '(s + 0.5 * a * t^2) / t',
    answerLatex: '\\frac{s + \\frac{1}{2} a t^{2}}{t}',
    variables: ['s', 'a', 't'],
    hint: 'Add ½at² to both sides, then divide by t.',
    steps: [
      { note: 'Add ½at²:', latex: 'v t = s + \\frac{1}{2} a t^{2}' },
      { note: 'Divide by t:', latex: 'v = \\frac{s + \\frac{1}{2} a t^{2}}{t}' },
    ],
  },
  {
    id: 'suvat3-a',
    caseId: 7,
    formulaLatex: 's = v t - \\frac{1}{2} a t^{2}',
    subjectLatex: 'a',
    subjectToken: 'a',
    answerExpr: '2 * (v * t - s) / (t^2)',
    answerLatex: '\\frac{2(v t - s)}{t^{2}}',
    variables: ['s', 'v', 't'],
    hint: 'Add ½at² to the left and subtract s from the right, then multiply by 2/t².',
    steps: [
      { note: 'Isolate ½at²:', latex: '\\frac{1}{2} a t^{2} = v t - s' },
      { note: 'Multiply by 2 and divide by t²:', latex: 'a = \\frac{2(v t - s)}{t^{2}}' },
    ],
  },

  // 8. v = u + at
  {
    id: 'suvat4-u',
    caseId: 8,
    formulaLatex: 'v = u + a t',
    subjectLatex: 'u',
    subjectToken: 'u',
    answerExpr: 'v - a * t',
    answerLatex: 'v - a t',
    variables: ['v', 'a', 't'],
    hint: 'Subtract at from both sides.',
    steps: [{ note: 'Subtract at from both sides:', latex: 'u = v - a t' }],
  },
  {
    id: 'suvat4-a',
    caseId: 8,
    formulaLatex: 'v = u + a t',
    subjectLatex: 'a',
    subjectToken: 'a',
    answerExpr: '(v - u) / t',
    answerLatex: '\\frac{v - u}{t}',
    variables: ['v', 'u', 't'],
    hint: 'Subtract u from both sides, then divide by t.',
    steps: [
      { note: 'Subtract u:', latex: 'a t = v - u' },
      { note: 'Divide by t:', latex: 'a = \\frac{v - u}{t}' },
    ],
  },

  // 9. v^2 = u^2 + 2as
  {
    id: 'suvat5-u',
    caseId: 9,
    formulaLatex: 'v^{2} = u^{2} + 2 a s',
    subjectLatex: 'u',
    subjectToken: 'u',
    answerExpr: 'sqrt(v^2 - 2 * a * s)',
    answerLatex: '\\sqrt{v^{2} - 2 a s}',
    variables: ['v', 'a', 's'],
    hint: 'Subtract 2as from both sides, then take the square root.',
    steps: [
      { note: 'Subtract 2as:', latex: 'u^{2} = v^{2} - 2 a s' },
      { note: 'Take the square root:', latex: 'u = \\sqrt{v^{2} - 2 a s}' },
    ],
  },
  {
    id: 'suvat5-a',
    caseId: 9,
    formulaLatex: 'v^{2} = u^{2} + 2 a s',
    subjectLatex: 'a',
    subjectToken: 'a',
    answerExpr: '(v^2 - u^2) / (2 * s)',
    answerLatex: '\\frac{v^{2} - u^{2}}{2 s}',
    variables: ['v', 'u', 's'],
    hint: 'Subtract u² from both sides, then divide by 2s.',
    steps: [
      { note: 'Subtract u²:', latex: '2 a s = v^{2} - u^{2}' },
      { note: 'Divide by 2s:', latex: 'a = \\frac{v^{2} - u^{2}}{2 s}' },
    ],
  },

  // 10. E = mc^2
  {
    id: 'einstein-m',
    caseId: 10,
    formulaLatex: 'E = m c^{2}',
    subjectLatex: 'm',
    subjectToken: 'm',
    answerExpr: 'E / (c^2)',
    answerLatex: '\\frac{E}{c^{2}}',
    variables: ['E', 'c'],
    hint: 'Divide both sides by c².',
    steps: [{ note: 'Divide both sides by c²:', latex: 'm = \\frac{E}{c^{2}}' }],
  },
  {
    id: 'einstein-c',
    caseId: 10,
    formulaLatex: 'E = m c^{2}',
    subjectLatex: 'c',
    subjectToken: 'c',
    answerExpr: 'sqrt(E / m)',
    answerLatex: '\\sqrt{\\frac{E}{m}}',
    variables: ['E', 'm'],
    hint: 'Divide both sides by m, then take the square root.',
    steps: [
      { note: 'Divide both sides by m:', latex: 'c^{2} = \\frac{E}{m}' },
      { note: 'Take the square root:', latex: 'c = \\sqrt{\\frac{E}{m}}' },
    ],
  },

  // 11. T = ln(2) / lambda
  {
    id: 'halflife-lambda',
    caseId: 11,
    formulaLatex: 'T = \\frac{\\ln(2)}{\\lambda}',
    subjectLatex: '\\lambda',
    subjectToken: 'L',
    answerExpr: 'ln(2) / T',
    answerLatex: '\\frac{\\ln(2)}{T}',
    variables: ['T'],
    hint: 'Multiply both sides by λ, then divide by T.',
    steps: [
      { note: 'Multiply by λ and divide by T:', latex: '\\lambda = \\frac{\\ln(2)}{T}' },
    ],
  },

  // 12. A = A_0 e^(-lambda t)
  {
    id: 'decay-lambda',
    caseId: 12,
    formulaLatex: 'A = A_{0} e^{-\\lambda t}',
    subjectLatex: '\\lambda',
    subjectToken: 'L',
    answerExpr: '-ln(A / B) / t',
    answerLatex: '-\\frac{\\ln\\left(\\frac{A}{A_{0}}\\right)}{t}',
    variables: ['A', 'B', 't'],
    hint: 'Divide by A₀, take the natural log ln of both sides, then divide by −t (note: ln(A₀/A)/t is also equivalent!).',
    steps: [
      { note: 'Divide both sides by A₀:', latex: '\\frac{A}{A_{0}} = e^{-\\lambda t}' },
      { note: 'Take natural logarithms:', latex: '\\ln\\left(\\frac{A}{A_{0}}\\right) = -\\lambda t' },
      { note: 'Divide by −t:', latex: '\\lambda = -\\frac{\\ln\\left(\\frac{A}{A_{0}}\\right)}{t} = \\frac{\\ln\\left(\\frac{A_{0}}{A}\\right)}{t}' },
    ],
  },
  {
    id: 'decay-t',
    caseId: 12,
    formulaLatex: 'A = A_{0} e^{-\\lambda t}',
    subjectLatex: 't',
    subjectToken: 't',
    answerExpr: '-ln(A / B) / L',
    answerLatex: '-\\frac{\\ln\\left(\\frac{A}{A_{0}}\\right)}{\\lambda}',
    variables: ['A', 'B', 'L'],
    hint: 'Divide by A₀, take ln of both sides, then divide by −λ (or write ln(A₀/A)/λ).',
    steps: [
      { note: 'Divide by A₀ and take ln:', latex: '\\ln\\left(\\frac{A}{A_{0}}\\right) = -\\lambda t' },
      { note: 'Divide by −λ:', latex: 't = -\\frac{\\ln\\left(\\frac{A}{A_{0}}\\right)}{\\lambda} = \\frac{\\ln\\left(\\frac{A_{0}}{A}\\right)}{\\lambda}' },
    ],
  },
]);

/**
 * Positive domain-safe sample binding sets covering every formula cleanly
 * (e.g. v large so v^2 - 2as > 0; p, q > R > 0; A, B > 0 and A != B).
 */
const SAMPLE_BINDINGS = [
  { V: 7.3, I: 2.1, R: 1.4, P: 9.2, p: 4.1, q: 5.3, F: 8.4, m: 2.3, a: 1.1, s: 1.7, u: 2.4, v: 9.1, t: 1.9, E: 12.5, c: 2.7, T: 3.2, A: 2.1, B: 6.4, L: 0.73 },
  { V: 11.4, I: 3.7, R: 2.2, P: 14.8, p: 6.5, q: 7.9, F: 5.1, m: 3.4, a: 1.6, s: 2.3, u: 1.8, v: 11.3, t: 2.6, E: 19.2, c: 3.1, T: 4.5, A: 3.5, B: 8.9, L: 1.24 },
  { V: 5.9, I: 1.6, R: 0.85, P: 6.7, p: 3.2, q: 4.7, F: 13.2, m: 1.9, a: 0.9, s: 1.2, u: 3.1, v: 8.4, t: 3.3, E: 7.8, c: 1.8, T: 1.9, A: 1.7, B: 4.2, L: 0.51 },
  { V: 15.1, I: 4.3, R: 1.9, P: 21.3, p: 5.4, q: 8.1, F: 9.7, m: 4.1, a: 1.4, s: 1.9, u: 2.7, v: 10.6, t: 1.5, E: 25.4, c: 4.2, T: 6.1, A: 4.8, B: 11.2, L: 1.82 },
  { V: 8.6, I: 2.9, R: 1.1, P: 11.5, p: 2.9, q: 6.2, F: 6.8, m: 2.8, a: 0.7, s: 2.6, u: 1.5, v: 12.2, t: 2.2, E: 16.1, c: 2.3, T: 2.8, A: 2.9, B: 7.1, L: 0.96 },
];

/**
 * Generate a deterministic Rearranging Formulas question.
 *
 * @param {import('../lib/random.js').SeededRandom} rng
 */
export function generateRearrangeQuestion(rng) {
  const idx = rng.int(0, FORMULA_ITEMS.length - 1);
  return FORMULA_ITEMS[idx];
}

/**
 * Grade a student's rearranged RHS expression.
 *
 * @param {string} rawInput
 * @param {(typeof FORMULA_ITEMS)[number]} question
 */
export function checkRearrangeAnswer(rawInput, question) {
  const raw = String(rawInput ?? '').trim();
  if (!raw) {
    return { valid: false, correct: false, message: 'Please enter the rearranged formula.' };
  }

  const normalized = normalizeRearrangeInput(raw, question);
  try {
    parseExpression(normalized);
  } catch {
    return {
      valid: false,
      correct: false,
      message: 'Could not read that expression — check your brackets, fractions, and variable names.',
    };
  }

  // Reject answers that still contain the target subject on the RHS
  const subjRegex = new RegExp(`\\b${question.subjectToken}\\b`);
  if (subjRegex.test(normalized)) {
    return {
      valid: true,
      correct: false,
      message: 'Your right-hand side still contains the subject variable — isolate it completely on the left.',
    };
  }

  let matchedSamples = 0;
  for (const bindings of SAMPLE_BINDINGS) {
    let userVal;
    let expectedVal;
    try {
      userVal = evaluateExpression(normalized, bindings);
      expectedVal = evaluateExpression(question.answerExpr, bindings);
    } catch {
      return {
        valid: false,
        correct: false,
        message: 'Check that you used the exact variable letters (case-sensitive, e.g. V, I, R, A_0, λ) from the formula.',
      };
    }
    if (!areNumbersEqual(userVal, expectedVal, 1e-5)) {
      return {
        valid: true,
        correct: false,
        message: 'Not quite — check your algebra and signs (remember variable names are case-sensitive).',
      };
    }
    matchedSamples += 1;
  }

  return {
    valid: true,
    correct: matchedSamples === SAMPLE_BINDINGS.length,
    message: 'Correct! Formula rearranged accurately.',
  };
}
