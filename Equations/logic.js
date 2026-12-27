/**
 * Pure domain logic for Equations (`Equations/`).
 *
 * Modernized from mathlets.co.uk/Equations/ covering all 35 standard cases (0..34)
 * across 3 levels (Year 7, KS3, GCSE) PLUS all 3 Challenge cases, with bug fixes:
 * - Fixed Case 2 (`x^2 = 0`) requiring two duplicate roots `[0, -0]`
 * - Fixed Case 30 & 31 repeated-root deduplication
 * - Fixed Challenge Case 2 division-by-zero guard (`a + b + c - d === 0`, not `a + b == c + d`)
 * - Fixed Challenge Case 1 extraneous-root check (`x !== -b && x !== -d`)
 * - Replaces `eval()` with safe `evaluateExpression()` supporting fractions, decimals, and surds
 */

import { evaluateExpression, normalizeMathInput } from '../lib/math-eval.js';

function gcd(a, b) {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

/**
 * Format an exact rational `num / den` as clean reduced LaTeX.
 */
export function formatFractionLatex(num, den) {
  if (num === 0) return '0';
  let n = num;
  let d = den;
  if (d < 0) {
    n = -n;
    d = -d;
  }
  const g = gcd(n, d);
  n /= g;
  d /= g;
  if (d === 1) return String(n);
  return n < 0 ? `-\\frac{${Math.abs(n)}}{${d}}` : `\\frac{${n}}{${d}}`;
}

/**
 * Format a linear term `coeff * x` cleanly without ugly `1x` or `-1x`.
 */
function fmtCoeffX(coeff) {
  if (coeff === 1) return 'x';
  if (coeff === -1) return '-x';
  return `${coeff}x`;
}

/**
 * Deduplicate roots within `1e-9` so repeated roots require only 1 answer.
 *
 * @param {Array<{ value: number, latex: string }>} roots
 */
function dedupeRoots(roots) {
  const unique = [];
  for (const r of roots) {
    const val = Math.abs(r.value) < 1e-12 ? 0 : r.value;
    if (!unique.some((u) => Math.abs(u.value - val) < 1e-9)) {
      unique.push({ value: val, latex: r.latex });
    }
  }
  return unique;
}

function generateChallengeQuestion(rng) {
  const which = rng.int(1, 3);

  if (which === 1) {
    // a/(x+b) + c/(x+d) = e with perfect-square discriminant
    for (let attempt = 0; attempt < 400; attempt += 1) {
      const a = rng.int(1, 9);
      const b = rng.int(1, 9);
      const c = rng.int(1, 9);
      let d = rng.int(1, 8);
      if (b === d) d += 1;
      const e = rng.nonZeroInt(-3, 3);

      const B = b * e + d * e - a - c;
      const C = e * b * d - a * d - c * b;
      const disc = B * B - 4 * e * C;
      if (disc < 0) continue;
      const sqrtDisc = Math.round(Math.sqrt(disc));
      if (sqrtDisc * sqrtDisc !== disc) continue;

      const r1Num = -B + sqrtDisc;
      const r2Num = -B - sqrtDisc;
      const denom = 2 * e;
      const r1 = r1Num / denom;
      const r2 = r2Num / denom;
      // Reject extraneous roots that zero out a denominator
      if (Math.abs(r1 + b) < 1e-9 || Math.abs(r1 + d) < 1e-9) continue;
      if (Math.abs(r2 + b) < 1e-9 || Math.abs(r2 + d) < 1e-9) continue;

      const roots = dedupeRoots([
        { value: r1, latex: formatFractionLatex(r1Num, denom) },
        { value: r2, latex: formatFractionLatex(r2Num, denom) },
      ]);
      return {
        caseIndex: 'challenge-1',
        lhs: `\\frac{${a}}{x+${b}} + \\frac{${c}}{x+${d}}`,
        rhs: String(e),
        roots,
        hint: `Multiply through by (x + ${b})(x + ${d}) to clear both denominators, then solve the resulting quadratic.`,
      };
    }
  }

  if (which === 2) {
    // (x - a)(x - b) = (x + c)(x - d)
    // x^2 - (a+b)x + ab = x^2 + (c-d)x - cd  =>  (a+b+c-d)x = ab + cd
    let a = rng.int(1, 9);
    const b = rng.int(1, 9);
    const c = rng.int(1, 9);
    const d = rng.int(1, 9);
    if (a + b + c - d === 0) {
      a += 1;
    }
    const num = a * b + c * d;
    const den = a + b + c - d;
    return {
      caseIndex: 'challenge-2',
      lhs: `(x - ${a})(x - ${b})`,
      rhs: `(x + ${c})(x - ${d})`,
      roots: dedupeRoots([{ value: num / den, latex: formatFractionLatex(num, den) }]),
      hint: 'Expand both sides — notice the x² terms cancel out, leaving a linear equation!',
    };
  }

  // Challenge 3: (x + a)^2 = (b x + c)^2
  const a = rng.int(1, 9);
  const b = rng.int(2, 9);
  const c = rng.int(1, 9);
  const roots = dedupeRoots([
    { value: (a - c) / (b - 1), latex: formatFractionLatex(a - c, b - 1) },
    { value: (-a - c) / (b + 1), latex: formatFractionLatex(-a - c, b + 1) },
  ]);
  return {
    caseIndex: 'challenge-3',
    lhs: `(x + ${a})^{2}`,
    rhs: `(${b}x + ${c})^{2}`,
    roots,
    hint: `Take the square root of both sides remembering ±: either x + ${a} = ${b}x + ${c} or x + ${a} = -(${b}x + ${c}).`,
  };
}

/**
 * Generate a deterministic Equations question for the specified level:
 * - `'0'`: Level 1 (Year 7, cases 0..15)
 * - `'1'`: Level 2 (KS3, cases 0..27)
 * - `'2'`: Level 3 (GCSE, 50% cases 20..34, 50% cases 0..19)
 * - `'challenge'`: Challenge questions (3 cases)
 *
 * @param {ReturnType<import('../lib/random.js').createRng>} rng
 * @param {string} [level='0']
 */
export function generateEquationQuestion(rng, level = '0') {
  const lvl = String(level);
  let built;

  if (lvl === 'challenge') {
    built = generateChallengeQuestion(rng);
  } else {
    let i;
    if (lvl === '0') i = rng.int(0, 15);
    else if (lvl === '1') i = rng.int(0, 27);
    else i = rng.boolean(0.5) ? rng.int(20, 34) : rng.int(0, 19);

    built = buildStandardEquation(rng, i);
  }

  // Randomly swap LHS and RHS (50% chance, matching original)
  const swapped = rng.boolean(0.5);
  const latex = swapped ? `${built.rhs} = ${built.lhs}` : `${built.lhs} = ${built.rhs}`;
  const answerLatex = built.roots.map((r) => `x = ${r.latex}`).join(', \\quad ');

  return {
    level: lvl,
    caseIndex: built.caseIndex,
    latex,
    roots: built.roots,
    rootCount: built.roots.length,
    answerLatex,
    hint: built.hint,
    steps: [
      {
        note: built.hint,
        latex: `${latex} \\implies ${answerLatex}`,
      },
    ],
  };
}

function buildStandardEquation(rng, i) {
  switch (i) {
    case 0: {
      const a = rng.nonZeroInt(-9, 9);
      const b = rng.int(-9, 9);
      return {
        caseIndex: 0,
        lhs: fmtCoeffX(a),
        rhs: String(b),
        roots: dedupeRoots([{ value: b / a, latex: formatFractionLatex(b, a) }]),
        hint: `Divide both sides by ${a}.`,
      };
    }

    case 1: {
      const a = rng.int(2, 9);
      const b = rng.int(-9, 9);
      return {
        caseIndex: 1,
        lhs: `\\frac{x}{${a}}`,
        rhs: String(b),
        roots: dedupeRoots([{ value: a * b, latex: String(a * b) }]),
        hint: `Multiply both sides by ${a}.`,
      };
    }

    case 2: {
      const a = rng.int(0, 9);
      const roots =
        a === 0
          ? [{ value: 0, latex: '0' }]
          : [
              { value: a, latex: String(a) },
              { value: -a, latex: String(-a) },
            ];
      return {
        caseIndex: 2,
        lhs: 'x^{2}',
        rhs: String(a * a),
        roots: dedupeRoots(roots),
        hint: a === 0 ? 'Only 0 squared equals 0.' : 'Take the square root of both sides — remember both positive and negative roots!',
      };
    }

    case 3: {
      const a = rng.int(1, 9);
      const b = rng.int(-9, 9);
      return {
        caseIndex: 3,
        lhs: `x + ${a}`,
        rhs: String(b),
        roots: dedupeRoots([{ value: b - a, latex: String(b - a) }]),
        hint: `Subtract ${a} from both sides.`,
      };
    }

    case 4: {
      const a = rng.int(1, 9);
      const b = rng.int(-9, 9);
      return {
        caseIndex: 4,
        lhs: `x - ${a}`,
        rhs: String(b),
        roots: dedupeRoots([{ value: b + a, latex: String(b + a) }]),
        hint: `Add ${a} to both sides.`,
      };
    }

    case 5: {
      const a = rng.int(-9, 9);
      const b = rng.int(-9, 9);
      return {
        caseIndex: 5,
        lhs: `${a} - x`,
        rhs: String(b),
        roots: dedupeRoots([{ value: a - b, latex: String(a - b) }]),
        hint: 'Add x to both sides and subtract the constant to isolate x.',
      };
    }

    case 6: {
      const a = rng.int(0, 9);
      return {
        caseIndex: 6,
        lhs: '\\sqrt{x}',
        rhs: String(a),
        roots: dedupeRoots([{ value: a * a, latex: String(a * a) }]),
        hint: 'Square both sides of the equation.',
      };
    }

    case 7: {
      const a = rng.int(2, 9);
      return {
        caseIndex: 7,
        lhs: '\\frac{1}{x}',
        rhs: String(a),
        roots: dedupeRoots([{ value: 1 / a, latex: formatFractionLatex(1, a) }]),
        hint: 'Take the reciprocal of both sides (or multiply by x and divide by the constant).',
      };
    }

    case 8: {
      const a = rng.int(2, 5);
      const b = rng.int(1, 9);
      const c = rng.int(2, 9);
      return {
        caseIndex: 8,
        lhs: `${a}(x + ${b})`,
        rhs: String(a * c),
        roots: dedupeRoots([{ value: c - b, latex: String(c - b) }]),
        hint: `Divide both sides by ${a} first, then subtract ${b}.`,
      };
    }

    case 9: {
      const a = rng.int(1, 9);
      let b = rng.int(1, 8);
      if (a === b) b += 1;
      return {
        caseIndex: 9,
        lhs: `(x - ${a})(x - ${b})`,
        rhs: '0',
        roots: dedupeRoots([
          { value: a, latex: String(a) },
          { value: b, latex: String(b) },
        ]),
        hint: 'Set each bracket equal to zero to find both solutions.',
      };
    }

    case 10: {
      const a = rng.int(1, 9);
      const b = rng.int(1, 9);
      return {
        caseIndex: 10,
        lhs: `(x - ${a})(x + ${b})`,
        rhs: '0',
        roots: dedupeRoots([
          { value: a, latex: String(a) },
          { value: -b, latex: String(-b) },
        ]),
        hint: 'Set each bracket equal to zero to find both solutions.',
      };
    }

    case 11: {
      const a = rng.int(1, 9);
      let b = rng.int(1, 8);
      if (a === b) b += 1;
      return {
        caseIndex: 11,
        lhs: `(x + ${a})(x + ${b})`,
        rhs: '0',
        roots: dedupeRoots([
          { value: -a, latex: String(-a) },
          { value: -b, latex: String(-b) },
        ]),
        hint: 'Set each bracket equal to zero to find both solutions.',
      };
    }

    case 12: {
      const a = rng.nonZeroInt(-9, 9);
      const b = rng.int(1, 9);
      const c = rng.nonZeroInt(-9, 9);
      return {
        caseIndex: 12,
        lhs: `${fmtCoeffX(a)} + ${b}`,
        rhs: String(c),
        roots: dedupeRoots([{ value: (c - b) / a, latex: formatFractionLatex(c - b, a) }]),
        hint: `Subtract ${b} from both sides, then divide by ${a}.`,
      };
    }

    case 13: {
      const a = rng.nonZeroInt(-9, 9);
      const b = rng.int(1, 9);
      const c = rng.nonZeroInt(-9, 9);
      return {
        caseIndex: 13,
        lhs: `${fmtCoeffX(a)} - ${b}`,
        rhs: String(c),
        roots: dedupeRoots([{ value: (c + b) / a, latex: formatFractionLatex(c + b, a) }]),
        hint: `Add ${b} to both sides, then divide by ${a}.`,
      };
    }

    case 14: {
      const a = rng.nonZeroInt(-9, 9);
      const b = rng.int(1, 9);
      const c = rng.nonZeroInt(-9, 9);
      let d = rng.int(1, 8);
      if (a === d) d += 1;
      return {
        caseIndex: 14,
        lhs: `${fmtCoeffX(a)} + ${b}`,
        rhs: `${c} + ${fmtCoeffX(d)}`,
        roots: dedupeRoots([{ value: (c - b) / (a - d), latex: formatFractionLatex(c - b, a - d) }]),
        hint: 'Collect the x terms on one side and the constant terms on the other.',
      };
    }

    case 15: {
      const a = rng.nonZeroInt(-9, 9);
      const b = rng.int(1, 9);
      const c = rng.nonZeroInt(-9, 9);
      let d = rng.int(1, 8);
      if (a === -d) d += 1;
      return {
        caseIndex: 15,
        lhs: `${fmtCoeffX(a)} + ${b}`,
        rhs: `${c} - ${fmtCoeffX(d)}`,
        roots: dedupeRoots([{ value: (c - b) / (a + d), latex: formatFractionLatex(c - b, a + d) }]),
        hint: `Add ${fmtCoeffX(d)} to both sides to gather x terms together, then isolate x.`,
      };
    }

    case 16: {
      let a = rng.int(2, 9);
      const b = rng.int(1, 9);
      const c = rng.int(-9, 9);
      if (a === b) a += 1;
      return {
        caseIndex: 16,
        lhs: `${a}(x + ${b})`,
        rhs: String(c),
        roots: dedupeRoots([{ value: (c - a * b) / a, latex: formatFractionLatex(c - a * b, a) }]),
        hint: `Expand the bracket or divide by ${a}, then subtract ${b}.`,
      };
    }

    case 17: {
      const a = rng.nonZeroInt(-9, 9);
      let b = rng.int(1, 9);
      const c = rng.nonZeroInt(-9, 9);
      if (c === b) b += 1;
      return {
        caseIndex: 17,
        lhs: `\\frac{${a}}{x + ${b}}`,
        rhs: String(c),
        roots: dedupeRoots([{ value: (a - b * c) / c, latex: formatFractionLatex(a - b * c, c) }]),
        hint: `Multiply both sides by (x + ${b}) first.`,
      };
    }

    case 18: {
      const a = rng.nonZeroInt(-9, 9);
      const b = rng.nonZeroInt(-9, 9);
      const c = rng.int(1, 9);
      return {
        caseIndex: 18,
        lhs: `\\frac{${a}}{x}`,
        rhs: `\\frac{${b}}{${c}}`,
        roots: dedupeRoots([{ value: (a * c) / b, latex: formatFractionLatex(a * c, b) }]),
        hint: 'Cross-multiply (or flip both fractions) to solve for x.',
      };
    }

    case 19: {
      const a = rng.int(2, 9);
      const b = rng.int(2, 9);
      const c = rng.int(-9, 9);
      return {
        caseIndex: 19,
        lhs: `\\frac{x}{${a}} + \\frac{x}{${b}}`,
        rhs: String(c),
        roots: dedupeRoots([{ value: (a * b * c) / (a + b), latex: formatFractionLatex(a * b * c, a + b) }]),
        hint: `Multiply both sides by ${a * b} (or combine the fractions over a common denominator).`,
      };
    }

    case 20: {
      const a = rng.int(2, 9);
      let b = rng.int(2, 8);
      if (b === a) b += 1;
      const c = rng.int(-9, 9);
      return {
        caseIndex: 20,
        lhs: `\\frac{x}{${a}} - \\frac{x}{${b}}`,
        rhs: String(c),
        roots: dedupeRoots([{ value: (a * b * c) / (b - a), latex: formatFractionLatex(a * b * c, b - a) }]),
        hint: 'Put both fractions over a common denominator (or multiply through by both denominators).',
      };
    }

    case 21: {
      const a = rng.int(1, 9);
      const b = rng.int(1, 9);
      const c = rng.nonZeroInt(-9, 9);
      return {
        caseIndex: 21,
        lhs: `\\frac{${a}}{x - ${b}}`,
        rhs: String(c),
        roots: dedupeRoots([{ value: (b * c + a) / c, latex: formatFractionLatex(b * c + a, c) }]),
        hint: `Multiply both sides by (x - ${b}), then solve for x.`,
      };
    }

    case 22: {
      const a = rng.int(1, 9);
      const b = rng.int(1, 9);
      let c = rng.int(1, 8);
      if (c === a) c += 1;
      return {
        caseIndex: 22,
        lhs: `\\frac{${fmtCoeffX(a)}}{x + ${b}}`,
        rhs: String(c),
        roots: dedupeRoots([{ value: (b * c) / (a - c), latex: formatFractionLatex(b * c, a - c) }]),
        hint: `Multiply both sides by (x + ${b}), expand, and collect x terms.`,
      };
    }

    case 23: {
      const a = rng.int(1, 9);
      const b = rng.int(1, 9);
      const c = rng.nonZeroInt(-9, 9);
      return {
        caseIndex: 23,
        lhs: `\\frac{${a}}{${b} - x}`,
        rhs: String(c),
        roots: dedupeRoots([{ value: (b * c - a) / c, latex: formatFractionLatex(b * c - a, c) }]),
        hint: `Multiply both sides by (${b} - x) first.`,
      };
    }

    case 24: {
      const a = rng.int(1, 9);
      return {
        caseIndex: 24,
        lhs: `\\frac{${a}}{x}`,
        rhs: `\\frac{x}{${a}}`,
        roots: dedupeRoots([
          { value: a, latex: String(a) },
          { value: -a, latex: String(-a) },
        ]),
        hint: `Cross-multiply to get x² = ${a * a}, and remember both ± solutions!`,
      };
    }

    case 25: {
      const a = rng.int(2, 99);
      const rootInt = Math.round(Math.sqrt(a));
      const isSq = rootInt * rootInt === a;
      const rPosLatex = isSq ? String(rootInt) : `\\sqrt{${a}}`;
      const rNegLatex = isSq ? String(-rootInt) : `-\\sqrt{${a}}`;
      return {
        caseIndex: 25,
        lhs: 'x^{2}',
        rhs: String(a),
        roots: dedupeRoots([
          { value: Math.sqrt(a), latex: rPosLatex },
          { value: -Math.sqrt(a), latex: rNegLatex },
        ]),
        hint: 'Take the square root of both sides — enter both positive and negative roots separated by a comma.',
      };
    }

    case 26: {
      const a = rng.int(1, 9);
      const b = rng.int(1, 9);
      return {
        caseIndex: 26,
        lhs: `(x + ${a})^{2}`,
        rhs: String(b * b),
        roots: dedupeRoots([
          { value: b - a, latex: String(b - a) },
          { value: -b - a, latex: String(-b - a) },
        ]),
        hint: `Take the square root of both sides: x + ${a} = ±${b}.`,
      };
    }

    case 27: {
      const a = rng.int(1, 9);
      const b = rng.int(1, 9);
      return {
        caseIndex: 27,
        lhs: `(x - ${a})^{2}`,
        rhs: String(b * b),
        roots: dedupeRoots([
          { value: b + a, latex: String(b + a) },
          { value: -b + a, latex: String(-b + a) },
        ]),
        hint: `Take the square root of both sides: x - ${a} = ±${b}.`,
      };
    }

    case 28: {
      const a = rng.int(1, 9);
      const b = rng.int(2, 99);
      const rootInt = Math.round(Math.sqrt(b));
      const isSq = rootInt * rootInt === b;
      return {
        caseIndex: 28,
        lhs: `(x + ${a})^{2}`,
        rhs: String(b),
        roots: dedupeRoots([
          { value: Math.sqrt(b) - a, latex: isSq ? String(rootInt - a) : `\\sqrt{${b}} - ${a}` },
          { value: -Math.sqrt(b) - a, latex: isSq ? String(-rootInt - a) : `-\\sqrt{${b}} - ${a}` },
        ]),
        hint: `Take ±√${b} of both sides, then subtract ${a}.`,
      };
    }

    case 29: {
      const a = rng.int(1, 9);
      const b = rng.int(2, 9);
      const c = rng.nonZeroInt(-9, 9);
      const d = rng.int(2, 9);
      const e = rng.int(-9, 9);
      const num = -a * d + b * c + b * d * e;
      const den = b + d;
      return {
        caseIndex: 29,
        lhs: `\\frac{x + ${a}}{${b}} - \\frac{${c} - x}{${d}}`,
        rhs: String(e),
        roots: dedupeRoots([{ value: num / den, latex: formatFractionLatex(num, den) }]),
        hint: `Multiply every term by ${b * d} to clear both denominators, being careful with the minus sign!`,
      };
    }

    case 30: {
      // (x + c)(b x + d) = 0 expanded
      const b = rng.int(1, 2);
      const c = rng.int(1, 9);
      const d = rng.int(1, 9);
      const lead = b === 1 ? '' : String(b);
      return {
        caseIndex: 30,
        lhs: `${lead}x^{2} + ${b * c + d}x + ${c * d}`,
        rhs: '0',
        roots: dedupeRoots([
          { value: -c, latex: String(-c) },
          { value: -d / b, latex: formatFractionLatex(-d, b) },
        ]),
        hint: 'Factorise the quadratic into two brackets and set each bracket to zero.',
      };
    }

    case 31: {
      const a = rng.int(1, 9);
      const b = rng.int(1, 9);
      const c = rng.int(1, 9);
      return {
        caseIndex: 31,
        lhs: `(x + ${a})(x + ${b})`,
        rhs: String((c + a) * (c + b)),
        roots: dedupeRoots([
          { value: -a - b - c, latex: String(-a - b - c) },
          { value: c, latex: String(c) },
        ]),
        hint: 'Expand the brackets, move everything to one side so it equals 0, and factorise.',
      };
    }

    case 32: {
      const a = rng.int(2, 9);
      const b = rng.int(1, 9);
      const c = rng.int(2, 9);
      const d = rng.int(1, 9);
      return {
        caseIndex: 32,
        lhs: `(${a}x + ${b})(${c}x + ${d})`,
        rhs: '0',
        roots: dedupeRoots([
          { value: -b / a, latex: formatFractionLatex(-b, a) },
          { value: -d / c, latex: formatFractionLatex(-d, c) },
        ]),
        hint: 'Set each linear bracket equal to zero and solve for x.',
      };
    }

    case 33: {
      const a = rng.int(2, 9);
      const b = rng.int(1, 9);
      const c = rng.int(2, 9);
      const d = rng.int(1, 9);
      return {
        caseIndex: 33,
        lhs: `(${a}x - ${b})(${c}x + ${d})`,
        rhs: '0',
        roots: dedupeRoots([
          { value: b / a, latex: formatFractionLatex(b, a) },
          { value: -d / c, latex: formatFractionLatex(-d, c) },
        ]),
        hint: 'Set each linear bracket equal to zero and solve for x.',
      };
    }

    default: {
      // Case 34
      const a = rng.int(2, 9);
      const b = rng.int(1, 9);
      const c = rng.int(2, 9);
      const d = rng.int(1, 9);
      return {
        caseIndex: 34,
        lhs: `(${a}x - ${b})(${c}x - ${d})`,
        rhs: '0',
        roots: dedupeRoots([
          { value: b / a, latex: formatFractionLatex(b, a) },
          { value: d / c, latex: formatFractionLatex(d, c) },
        ]),
        hint: 'Set each linear bracket equal to zero and solve for x.',
      };
    }
  }
}

/**
 * Grade a student's Equation solution (supports 1 or 2 comma-separated answers,
 * fractions, decimals, and surds entered via GeoGebra JLM `editor`).
 *
 * @param {string} rawInput
 * @param {{ roots: Array<{ value: number, latex: string }> }} question
 */
export function checkEquationAnswer(rawInput, question) {
  const text = String(rawInput ?? '').trim();
  if (!text) {
    return { valid: false, correct: false, message: 'Please enter a solution for x.' };
  }

  // Split multiple solutions by comma, semicolon, or "or"
  const rawParts = text
    .split(/\s*(?:,|;|\bor\b)\s*/i)
    .map((p) => p.trim())
    .filter(Boolean);

  if (rawParts.length === 0) {
    return { valid: false, correct: false, message: 'Please enter a solution for x.' };
  }

  const values = [];
  for (const part of rawParts) {
    const pre = part.replace(/√\s*\(/g, 'sqrt(').replace(/√\s*(\d+)/g, 'sqrt($1)');
    const normalized = normalizeMathInput(pre);
    if (!normalized) {
      return { valid: false, correct: false, message: 'Could not read one of your answers.' };
    }
    try {
      values.push(evaluateExpression(normalized));
    } catch {
      return {
        valid: false,
        correct: false,
        message: 'Enter numbers, fractions (e.g. 2/3), or surds (e.g. sqrt(5)), separated by a comma if there are 2 roots.',
      };
    }
  }

  const expected = question.roots.map((r) => r.value);
  const eps = 1e-6;

  if (expected.length === 1) {
    if (values.length > 1) {
      return {
        valid: true,
        correct: false,
        message: 'This equation only has 1 unique solution.',
      };
    }
    const ok = Math.abs(values[0] - expected[0]) < eps;
    return {
      valid: true,
      correct: ok,
      message: ok ? 'Correct!' : 'Not quite — substitute your value back into the equation to check.',
    };
  }

  // 2 distinct roots expected
  if (values.length === 1) {
    const matchesOne = expected.some((e) => Math.abs(values[0] - e) < eps);
    return {
      valid: true,
      correct: false,
      message: matchesOne
        ? 'You found one solution, but this equation has 2 distinct solutions — separate both with a comma (e.g. 2, -2).'
        : 'This equation has 2 distinct solutions — separate them with a comma (e.g. 2, -2).',
    };
  }

  if (values.length !== 2) {
    return {
      valid: true,
      correct: false,
      message: 'This equation has exactly 2 solutions — enter both separated by a comma.',
    };
  }

  const direct =
    Math.abs(values[0] - expected[0]) < eps && Math.abs(values[1] - expected[1]) < eps;
  const swapped =
    Math.abs(values[0] - expected[1]) < eps && Math.abs(values[1] - expected[0]) < eps;
  const ok = direct || swapped;

  return {
    valid: true,
    correct: ok,
    message: ok ? 'Correct!' : 'Not quite — check both solutions carefully and try again.',
  };
}
