/**
 * Pure domain logic for Simplifying Algebraic Expressions (`simplifying/`).
 *
 * Modernized from mathlets.co.uk/simplifying/ covering 19 cases (0..18) across
 * 3 levels:
 * - Level 0 (KS3):     cases 0..10 (like terms, products, basic division)
 * - Level 1 (GCSE):    cases 0..11 plus 15..18 (adds zero & negative index laws)
 * - Level 2 (A Level): all cases 0..18 (adds bivariate & zero/negative index laws)
 *
 * Replaces `jsDeriv.js` with safe equivalence checking (`lib/math-eval.js`) and
 * exact canonical simplification:
 * - Fixes `ReferenceError: rnd is not defined` in original syntax-error catch block
 * - Fixes Case 7 exact term-count computation (allowing negative terms & detecting cancellation)
 * - Supports "Cannot be simplified" button for unlike-term cases (Cases 1, 2, 6)
 * - Enforces fully simplified form (no brackets, no `*`, no `1x` / `-1x` / `0x` / `x^0` / `x^1`)
 * - Accepts both negative-index (`4x^{-3}`) and simplified reciprocal (`4/x^3`) forms
 */

import { areExpressionsEquivalent, normalizeMathInput } from '../lib/math-eval.js';

function fmtVarPow(name, exp) {
  if (exp === 0) return '';
  if (exp === 1) return name;
  return `${name}^{${exp}}`;
}

function fmtVarPowPlain(name, exp) {
  if (exp === 0) return '';
  if (exp === 1) return name;
  return exp < 0 ? `${name}^(${exp})` : `${name}^${exp}`;
}

/**
 * Format a single bivariate term `coeff * x^px * y^py` for LaTeX / plain expr.
 */
function formatTerm(coeff, px, py, { leading = true, latex = true } = {}) {
  const vars = latex
    ? `${fmtVarPow('x', px)}${fmtVarPow('y', py)}`
    : `${fmtVarPowPlain('x', px)}${px !== 0 && py !== 0 ? '*' : ''}${fmtVarPowPlain('y', py)}`;

  const abs = Math.abs(coeff);
  const sign = coeff < 0 ? (leading ? '-' : ' - ') : leading ? '' : ' + ';
  if (!vars) return `${sign}${abs}`;
  const numPart = abs === 1 ? '' : latex ? String(abs) : `${abs}*`;
  return `${sign}${numPart}${vars}`;
}

/**
 * Combine bivariate terms `Array<{ coeff, px, py }>` into canonical simplified
 * LaTeX, plain math expression, and minimal term count.
 */
export function simplifyBivariateTerms(terms) {
  const buckets = new Map();
  for (const { coeff, px, py } of terms) {
    const key = `${px},${py}`;
    buckets.set(key, (buckets.get(key) ?? 0) + coeff);
  }

  const nonZero = [];
  for (const [key, coeff] of buckets.entries()) {
    if (coeff !== 0) {
      const [px, py] = key.split(',').map(Number);
      nonZero.push({ coeff, px, py });
    }
  }

  // Canonical order: higher total degree first, then higher x power
  nonZero.sort((a, b) => b.px + b.py - (a.px + a.py) || b.px - a.px);

  if (nonZero.length === 0) {
    return { termCount: 1, latex: '0', expr: '0', isZero: true, hasNegativeExp: false };
  }

  const latex = nonZero
    .map((t, idx) => formatTerm(t.coeff, t.px, t.py, { leading: idx === 0, latex: true }))
    .join('');
  const expr = nonZero
    .map((t, idx) => formatTerm(t.coeff, t.px, t.py, { leading: idx === 0, latex: false }))
    .join('');
  const hasNegativeExp = nonZero.some((t) => t.px < 0 || t.py < 0);

  let reciprocalLatex = null;
  if (nonZero.length === 1 && hasNegativeExp) {
    const [{ coeff, px, py }] = nonZero;
    if (px <= 0 && py <= 0) {
      const den = `${fmtVarPow('x', -px)}${fmtVarPow('y', -py)}`;
      const sign = coeff < 0 ? '-' : '';
      reciprocalLatex = `${sign}\\frac{${Math.abs(coeff)}}{${den}}`;
    }
  }

  return {
    termCount: nonZero.length,
    latex,
    expr,
    isZero: false,
    hasNegativeExp,
    reciprocalLatex,
  };
}

function pickDistinctPair(rng, min, max) {
  const a = rng.nonZeroInt(min, max);
  let b = rng.nonZeroInt(min, max);
  while (b === a) b = rng.nonZeroInt(min, max);
  return [a, b];
}

function fmtFactor(coeff, px, py) {
  const inner = formatTerm(coeff, px, py, { leading: true, latex: true });
  return coeff < 0 ? `(${inner})` : inner;
}

const GCSE_CASES = Object.freeze([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 15, 16, 17, 18]);

/**
 * Generate a deterministic Simplifying question for the requested level:
 * - `'0'`: Level 1 (KS3, cases 0..10)
 * - `'1'`: Level 2 (GCSE, cases 0..11 + zero/negative index laws 15..18)
 * - `'2'`: Level 3 (A Level, all cases 0..18)
 *
 * @param {ReturnType<import('../lib/random.js').createRng>} rng
 * @param {string} [level='0']
 */
export function generateSimplifyQuestion(rng, level = '0') {
  const lvl = String(level);
  let caseIndex;
  if (lvl === '0') {
    caseIndex = rng.int(0, 10);
  } else if (lvl === '1') {
    caseIndex = rng.pick(GCSE_CASES);
  } else {
    caseIndex = rng.int(0, 18);
  }

  switch (caseIndex) {
    case 0: {
      // ax + bx
      const [a, b] = pickDistinctPair(rng, -5, 5);
      const qLatex =
        formatTerm(a, 1, 0, { leading: true }) + formatTerm(b, 1, 0, { leading: false });
      const simp = simplifyBivariateTerms([
        { coeff: a, px: 1, py: 0 },
        { coeff: b, px: 1, py: 0 },
      ]);
      return buildResult({
        caseIndex,
        level: lvl,
        latex: qLatex,
        simp,
        cannotSimplify: false,
        hint: 'Both terms are multiples of x — add their coefficients.',
      });
    }

    case 1: {
      // ax + by (cannot be simplified)
      const [a, b] = pickDistinctPair(rng, -5, 5);
      const swap = rng.boolean(0.5);
      const qLatex = swap
        ? formatTerm(a, 0, 1, { leading: true }) + formatTerm(b, 1, 0, { leading: false })
        : formatTerm(a, 1, 0, { leading: true }) + formatTerm(b, 0, 1, { leading: false });
      return buildResult({
        caseIndex,
        level: lvl,
        latex: qLatex,
        simp: null,
        cannotSimplify: true,
        hint: 'Check whether the variables match — x and y are unlike terms!',
      });
    }

    case 2: {
      // ax + bx^2 (cannot be simplified)
      const a = rng.nonZeroInt(-5, 5);
      const b = rng.nonZeroInt(-5, 5);
      const swap = rng.boolean(0.5);
      const qLatex = swap
        ? formatTerm(a, 2, 0, { leading: true }) + formatTerm(b, 1, 0, { leading: false })
        : formatTerm(a, 1, 0, { leading: true }) + formatTerm(b, 2, 0, { leading: false });
      return buildResult({
        caseIndex,
        level: lvl,
        latex: qLatex,
        simp: null,
        cannotSimplify: true,
        hint: 'Check the powers of x — x and x² are unlike terms and cannot be combined by addition.',
      });
    }

    case 3: {
      // (cx) * (dx)
      const c = rng.nonZeroInt(-5, 5);
      const d = rng.nonZeroInt(-5, 5);
      const qLatex = `${fmtFactor(c, 1, 0)} \\times ${fmtFactor(d, 1, 0)}`;
      const simp = simplifyBivariateTerms([{ coeff: c * d, px: 2, py: 0 }]);
      return buildResult({
        caseIndex,
        level: lvl,
        latex: qLatex,
        simp,
        cannotSimplify: false,
        hint: 'Multiply the numbers together and multiply x × x = x².',
      });
    }

    case 4: {
      // ax^2 + bx^2
      const [a, b] = pickDistinctPair(rng, -5, 5);
      const qLatex =
        formatTerm(a, 2, 0, { leading: true }) + formatTerm(b, 2, 0, { leading: false });
      const simp = simplifyBivariateTerms([
        { coeff: a, px: 2, py: 0 },
        { coeff: b, px: 2, py: 0 },
      ]);
      return buildResult({
        caseIndex,
        level: lvl,
        latex: qLatex,
        simp,
        cannotSimplify: false,
        hint: 'Both terms are like terms in x² — combine their coefficients.',
      });
    }

    case 5: {
      // a xy + b xy (or b yx)
      const [a, b] = pickDistinctPair(rng, -5, 5);
      const second = rng.boolean(0.5)
        ? formatTerm(b, 1, 1, { leading: false })
        : `${b < 0 ? ' - ' : ' + '}${Math.abs(b) === 1 ? '' : Math.abs(b)}yx`;
      const qLatex = formatTerm(a, 1, 1, { leading: true }) + second;
      const simp = simplifyBivariateTerms([
        { coeff: a, px: 1, py: 1 },
        { coeff: b, px: 1, py: 1 },
      ]);
      return buildResult({
        caseIndex,
        level: lvl,
        latex: qLatex,
        simp,
        cannotSimplify: false,
        hint: 'Remember multiplication is commutative: yx is the same as xy, so these are like terms!',
      });
    }

    case 6: {
      // a xy + b x^2 or a y^2 + b yx (cannot be simplified)
      const [a, b] = pickDistinctPair(rng, -5, 5);
      const qLatex = rng.boolean(0.5)
        ? formatTerm(a, 1, 1, { leading: true }) + formatTerm(b, 2, 0, { leading: false })
        : formatTerm(a, 0, 2, { leading: true }) +
          `${b < 0 ? ' - ' : ' + '}${Math.abs(b) === 1 ? '' : Math.abs(b)}yx`;
      return buildResult({
        caseIndex,
        level: lvl,
        latex: qLatex,
        simp: null,
        cannotSimplify: true,
        hint: 'Compare the variable parts carefully — xy and x² (or y²) are unlike terms.',
      });
    }

    case 7: {
      // 3-term collect like terms: ax + by + cx / ax + by + cy / ax + bx + cy
      const a = rng.nonZeroInt(-7, 9);
      const b = rng.nonZeroInt(-7, 9);
      const c = rng.nonZeroInt(-7, 9);
      const pattern = rng.int(0, 2);
      let terms;
      let qLatex;
      if (pattern === 0) {
        terms = [
          { coeff: a, px: 1, py: 0 },
          { coeff: b, px: 0, py: 1 },
          { coeff: c, px: 1, py: 0 },
        ];
        qLatex =
          formatTerm(a, 1, 0, { leading: true }) +
          formatTerm(b, 0, 1, { leading: false }) +
          formatTerm(c, 1, 0, { leading: false });
      } else if (pattern === 1) {
        terms = [
          { coeff: a, px: 1, py: 0 },
          { coeff: b, px: 0, py: 1 },
          { coeff: c, px: 0, py: 1 },
        ];
        qLatex =
          formatTerm(a, 1, 0, { leading: true }) +
          formatTerm(b, 0, 1, { leading: false }) +
          formatTerm(c, 0, 1, { leading: false });
      } else {
        terms = [
          { coeff: a, px: 1, py: 0 },
          { coeff: b, px: 1, py: 0 },
          { coeff: c, px: 0, py: 1 },
        ];
        qLatex =
          formatTerm(a, 1, 0, { leading: true }) +
          formatTerm(b, 1, 0, { leading: false }) +
          formatTerm(c, 0, 1, { leading: false });
      }
      const simp = simplifyBivariateTerms(terms);
      return buildResult({
        caseIndex,
        level: lvl,
        latex: qLatex,
        simp,
        cannotSimplify: false,
        hint: 'Group the x terms together and the y terms together, watching the signs carefully.',
      });
    }

    case 8: {
      // (cx) * (dy)
      const c = rng.nonZeroInt(-5, 5);
      const d = rng.nonZeroInt(-5, 5);
      const swap = rng.boolean(0.5);
      const qLatex = swap
        ? `${fmtFactor(c, 0, 1)} \\times ${fmtFactor(d, 1, 0)}`
        : `${fmtFactor(c, 1, 0)} \\times ${fmtFactor(d, 0, 1)}`;
      const simp = simplifyBivariateTerms([{ coeff: c * d, px: 1, py: 1 }]);
      return buildResult({
        caseIndex,
        level: lvl,
        latex: qLatex,
        simp,
        cannotSimplify: false,
        hint: 'Multiply the coefficients and write the variables together as xy.',
      });
    }

    case 9: {
      // (a x)^2 where a in {-5..-1, 3..5}
      let a = rng.int(-5, 2);
      if (a >= 0) a += 3;
      const qLatex = `(${formatTerm(a, 1, 0, { leading: true })})^{2}`;
      const simp = simplifyBivariateTerms([{ coeff: a * a, px: 2, py: 0 }]);
      return buildResult({
        caseIndex,
        level: lvl,
        latex: qLatex,
        simp,
        cannotSimplify: false,
        hint: `Square BOTH the coefficient (${a}² = ${a * a}) and x.`,
      });
    }

    case 10: {
      // (coeff * x^k) / x
      const k = rng.int(1, 3);
      const coeff = rng.int(2, 9);
      const qLatex = `\\frac{${formatTerm(coeff, k, 0, { leading: true })}}{x}`;
      const simp = simplifyBivariateTerms([{ coeff, px: k - 1, py: 0 }]);
      return buildResult({
        caseIndex,
        level: lvl,
        latex: qLatex,
        simp,
        cannotSimplify: false,
        hint: 'Subtract 1 from the power of x when dividing by x.',
      });
    }

    case 11: {
      // (cx) * (dx) * (ex) or x,y,x or x,y,y
      const c = rng.nonZeroInt(-3, 3);
      const d = rng.nonZeroInt(-3, 3);
      const e = rng.nonZeroInt(-3, 3);
      const variant = rng.int(0, 2);
      let qLatex;
      let px;
      let py;
      if (variant === 0) {
        qLatex = `${fmtFactor(c, 1, 0)} \\times ${fmtFactor(d, 1, 0)} \\times ${fmtFactor(e, 1, 0)}`;
        px = 3;
        py = 0;
      } else if (variant === 1) {
        qLatex = `${fmtFactor(c, 1, 0)} \\times ${fmtFactor(d, 0, 1)} \\times ${fmtFactor(e, 1, 0)}`;
        px = 2;
        py = 1;
      } else {
        qLatex = `${fmtFactor(c, 1, 0)} \\times ${fmtFactor(d, 0, 1)} \\times ${fmtFactor(e, 0, 1)}`;
        px = 1;
        py = 2;
      }
      const simp = simplifyBivariateTerms([{ coeff: c * d * e, px, py }]);
      return buildResult({
        caseIndex,
        level: lvl,
        latex: qLatex,
        simp,
        cannotSimplify: false,
        hint: 'Multiply all three numerical coefficients (watch negative signs!) and add the powers of x and y separately.',
      });
    }

    case 12: {
      // (c x^a y^b) * (d x^e y^f)
      const a = rng.int(2, 3);
      const b = rng.int(2, 3);
      const e = rng.int(2, 3);
      const f = rng.int(2, 3);
      const c = rng.nonZeroInt(-5, 5);
      const d = rng.nonZeroInt(-5, 5);
      const qLatex = `${fmtFactor(c, a, b)} \\times ${fmtFactor(d, e, f)}`;
      const simp = simplifyBivariateTerms([{ coeff: c * d, px: a + e, py: b + f }]);
      return buildResult({
        caseIndex,
        level: lvl,
        latex: qLatex,
        simp,
        cannotSimplify: false,
        hint: 'Multiply the coefficients and add the exponents of matching bases (x^a · x^e = x^(a+e)).',
      });
    }

    case 13: {
      // (coefftop x^ix y^iy) / (coeffbot * x_or_y)
      const ix = rng.int(1, 3);
      const iy = rng.int(1, 3);
      const hasCoeffs = rng.boolean(0.5);
      const coeffBot = hasCoeffs ? rng.int(2, 9) : 1;
      const mult = hasCoeffs ? rng.int(1, 4) : 1;
      const coeffTop = coeffBot * mult;
      const divByX = rng.boolean(0.5);

      const numLatex = formatTerm(coeffTop, ix, iy, { leading: true });
      const denLatex = formatTerm(coeffBot, divByX ? 1 : 0, divByX ? 0 : 1, { leading: true });
      const qLatex = `\\frac{${numLatex}}{${denLatex}}`;
      const simp = simplifyBivariateTerms([
        { coeff: mult, px: divByX ? ix - 1 : ix, py: divByX ? iy : iy - 1 },
      ]);
      return buildResult({
        caseIndex,
        level: lvl,
        latex: qLatex,
        simp,
        cannotSimplify: false,
        hint: 'Divide the numerical coefficients and subtract 1 from the exponent of the cancelled variable.',
      });
    }

    case 14: {
      // Case 14: (coeff * x^ix * y^iy)^iz
      const ix = rng.int(1, 2);
      const iy = ix === 1 ? 2 : 1;
      const iz = rng.int(2, 3);
      let coeff = rng.int(-2, 1);
      if (coeff >= 0) coeff += 2; // in {-2, -1, 2, 3}
      const qLatex = `(${formatTerm(coeff, ix, iy, { leading: true })})^{${iz}}`;
      const simp = simplifyBivariateTerms([
        { coeff: coeff ** iz, px: ix * iz, py: iy * iz },
      ]);
      return buildResult({
        caseIndex: 14,
        level: lvl,
        latex: qLatex,
        simp,
        cannotSimplify: false,
        hint: `Raise the coefficient (${coeff}) to the power ${iz}, and multiply each variable's exponent by ${iz}.`,
      });
    }

    case 15: {
      // Zero index rule: c x^0, (c x^a)^0, c x^a * x^{-a}, or (c x^a) / (d x^a)
      const variant = rng.int(0, 3);
      if (variant === 0) {
        const c = rng.int(2, 9);
        const qLatex = `${c}x^{0}`;
        const simp = simplifyBivariateTerms([{ coeff: c, px: 0, py: 0 }]);
        return buildResult({
          caseIndex,
          level: lvl,
          latex: qLatex,
          simp,
          cannotSimplify: false,
          hint: `Remember the zero index rule: x⁰ = 1 (for x ≠ 0), so ${c}x⁰ = ${c} × 1.`,
        });
      }
      if (variant === 1) {
        const c = rng.int(2, 6);
        const a = rng.int(1, 3);
        const qLatex = `(${formatTerm(c, a, 0, { leading: true })})^{0}`;
        const simp = simplifyBivariateTerms([{ coeff: 1, px: 0, py: 0 }]);
        return buildResult({
          caseIndex,
          level: lvl,
          latex: qLatex,
          simp,
          cannotSimplify: false,
          hint: 'Any non-zero expression raised to the power 0 equals 1.',
        });
      }
      if (variant === 2) {
        const c = rng.int(1, 6);
        const a = rng.int(2, 5);
        const left = c === 1 ? `x^{${a}}` : `${c}x^{${a}}`;
        const qLatex = `${left} \\times x^{-${a}}`;
        const simp = simplifyBivariateTerms([{ coeff: c, px: 0, py: 0 }]);
        return buildResult({
          caseIndex,
          level: lvl,
          latex: qLatex,
          simp,
          cannotSimplify: false,
          hint: `Add the powers of x: ${a} + (−${a}) = 0, and x⁰ = 1.`,
        });
      }
      const d = rng.int(2, 5);
      const mult = rng.int(2, 6);
      const a = rng.int(2, 5);
      const qLatex = `\\frac{${d * mult}x^{${a}}}{${d}x^{${a}}}`;
      const simp = simplifyBivariateTerms([{ coeff: mult, px: 0, py: 0 }]);
      return buildResult({
        caseIndex,
        level: lvl,
        latex: qLatex,
        simp,
        cannotSimplify: false,
        hint: `Divide ${d * mult} by ${d} and subtract the powers of x: ${a} − ${a} = 0, and x⁰ = 1.`,
      });
    }

    case 16: {
      // Multiplying powers with negative indices: (c x^a) * (d x^b)
      const hasCoeffs = rng.boolean(0.5);
      const c = hasCoeffs ? rng.int(2, 5) : 1;
      const d = hasCoeffs ? rng.int(2, 5) : 1;
      let a = rng.int(-5, 6);
      let b = rng.int(-5, 6);
      while (a === 0 || b === 0 || (a > 0 && b > 0) || a + b === 0) {
        a = rng.int(-5, 6);
        b = rng.int(-5, 6);
      }
      const qLatex = `${formatTerm(c, a, 0, { leading: true })} \\times ${formatTerm(d, b, 0, { leading: true })}`;
      const simp = simplifyBivariateTerms([{ coeff: c * d, px: a + b, py: 0 }]);
      return buildResult({
        caseIndex,
        level: lvl,
        latex: qLatex,
        simp,
        cannotSimplify: false,
        hint: hasCoeffs
          ? `Multiply the coefficients (${c} × ${d} = ${c * d}) and add the powers of x: ${a} + (${b}) = ${a + b}.`
          : `When multiplying matching bases, add the indices: ${a} + (${b}) = ${a + b}.`,
      });
    }

    case 17: {
      // Dividing powers with negative indices (or resulting in a negative index): (c x^a) / (d x^b)
      const hasCoeffs = rng.boolean(0.5);
      const d = hasCoeffs ? rng.int(2, 5) : 1;
      const mult = hasCoeffs ? rng.int(2, 6) : 1;
      const c = d * mult;
      const subNeg = rng.boolean(0.5);
      let a;
      let b;
      if (subNeg) {
        // Subtracting a negative power: x^a / x^(-k) = x^(a + k)
        a = rng.nonZeroInt(-4, 4);
        b = -rng.int(1, 5);
        while (a === b) a = rng.nonZeroInt(-4, 4);
      } else {
        // Positive powers with a < b giving negative power: x^a / x^b = x^(a - b)
        a = rng.int(1, 4);
        b = rng.int(a + 1, a + 5);
      }
      const qLatex = `\\frac{${formatTerm(c, a, 0, { leading: true })}}{${formatTerm(d, b, 0, { leading: true })}}`;
      const simp = simplifyBivariateTerms([{ coeff: mult, px: a - b, py: 0 }]);
      return buildResult({
        caseIndex,
        level: lvl,
        latex: qLatex,
        simp,
        cannotSimplify: false,
        hint: hasCoeffs
          ? `Divide the coefficients (${c} ÷ ${d} = ${mult}) and subtract the indices: ${a} − (${b}) = ${a - b}.`
          : `When dividing matching bases, subtract the bottom index from the top: ${a} − (${b}) = ${a - b}.`,
      });
    }

    default: {
      // Case 18: Power of a power with negative exponents: (x^a)^b or (c x^{-a})^b
      const withCoeff = rng.boolean(0.4);
      if (withCoeff) {
        const c = rng.int(2, 3);
        const a = -rng.int(1, 4);
        const b = rng.int(2, 3);
        const qLatex = `(${formatTerm(c, a, 0, { leading: true })})^{${b}}`;
        const simp = simplifyBivariateTerms([{ coeff: c ** b, px: a * b, py: 0 }]);
        return buildResult({
          caseIndex: 18,
          level: lvl,
          latex: qLatex,
          simp,
          cannotSimplify: false,
          hint: `Raise the coefficient ${c} to the power ${b} (${c ** b}) and multiply the indices: (${a}) × ${b} = ${a * b}.`,
        });
      }
      let a = rng.nonZeroInt(-4, 4);
      let b = rng.nonZeroInt(-3, 3);
      while ((a > 0 && b > 0) || Math.abs(a) === 1 || Math.abs(b) === 1) {
        a = rng.nonZeroInt(-4, 4);
        b = rng.nonZeroInt(-3, 3);
      }
      const qLatex = `(x^{${a}})^{${b}}`;
      const simp = simplifyBivariateTerms([{ coeff: 1, px: a * b, py: 0 }]);
      return buildResult({
        caseIndex: 18,
        level: lvl,
        latex: qLatex,
        simp,
        cannotSimplify: false,
        hint: `Multiply the indices (watching negative signs): (${a}) × (${b}) = ${a * b}.`,
      });
    }
  }
}

function buildResult({ caseIndex, level, latex, simp, cannotSimplify, hint }) {
  if (cannotSimplify) {
    return {
      caseIndex,
      level,
      latex,
      cannotSimplify: true,
      hasNegativeExp: false,
      expectedTermCount: -1,
      answerLatex: '\\text{Cannot be simplified}',
      canonicalExpr: null,
      hint,
      steps: [
        {
          note: 'The terms are unlike terms, so the expression is already in simplest form:',
          latex: `${latex} \\quad \\text{(cannot be simplified)}`,
        },
      ],
    };
  }

  const stepLatex = simp.reciprocalLatex
    ? `${latex} = ${simp.latex} = ${simp.reciprocalLatex}`
    : `${latex} = ${simp.latex}`;

  return {
    caseIndex,
    level,
    latex,
    cannotSimplify: false,
    hasNegativeExp: Boolean(simp.hasNegativeExp),
    expectedTermCount: simp.termCount,
    answerLatex: simp.latex,
    reciprocalLatex: simp.reciprocalLatex ?? null,
    canonicalExpr: simp.expr,
    hint,
    steps: [
      {
        note: hint,
        latex: stepLatex,
      },
    ],
  };
}

/**
 * Check whether `compact` is a fully simplified reciprocal monomial like `1/x^3`,
 * `4/x^5`, `-4/x^2`, `((4)/(x^3))`, or `-((1)/(x^5))` (from JLM `\frac{...}{...}`).
 */
function isSimplifiedReciprocalMonomial(compact) {
  let s = compact;
  // Handle optional leading sign wrapping an outer parenthesised fraction, e.g. -((4)/(x^3))
  if (/^[+-]\(/.test(s) && s.endsWith(')')) {
    const inner = s.slice(2, -1);
    if (inner.includes('/')) {
      s = s[0] + inner;
    }
  } else if (s.startsWith('(') && s.endsWith(')')) {
    const inner = s.slice(1, -1);
    if (inner.includes('/')) {
      s = inner;
    }
  }
  return /^[+-]?\(?[+-]?\d+\)?\/\(?[xy](?:\^(?:[2-9]|[1-9]\d+))?(?:[xy](?:\^(?:[2-9]|[1-9]\d+))?)?\)?$/.test(s);
}

/**
 * Count top-level additive terms in a simplified polynomial string (e.g. `-3x+2y` -> 2, `-5x^2` -> 1).
 */
function countSimplifiedTerms(compactExpr) {
  let count = 1;
  for (let i = 1; i < compactExpr.length; i += 1) {
    const ch = compactExpr[i];
    if ((ch === '+' || ch === '-') && compactExpr[i - 1] !== '^') {
      count += 1;
    }
  }
  return count;
}

/**
 * Grade a student's Simplifying answer.
 * Pass `rawInput = '__CANNOT_SIMPLIFY__'` (or `'n'`) when clicking "Cannot be simplified".
 *
 * @param {string} rawInput
 * @param {ReturnType<typeof generateSimplifyQuestion>} question
 */
export function checkSimplifyAnswer(rawInput, question) {
  const raw = String(rawInput ?? '').trim();
  if (!raw) {
    return {
      valid: false,
      correct: false,
      message: 'Please enter the simplified expression or click "Cannot be simplified".',
    };
  }

  if (raw === '__CANNOT_SIMPLIFY__' || raw.toLowerCase() === 'n') {
    if (question.cannotSimplify) {
      return {
        valid: true,
        correct: true,
        message: 'Correct — these are unlike terms, so it cannot be simplified.',
      };
    }
    return {
      valid: true,
      correct: false,
      message: 'This expression CAN be simplified — check for like terms or multiplication/division.',
    };
  }

  if (question.cannotSimplify) {
    return {
      valid: true,
      correct: false,
      message: 'Check whether the terms are actually like terms — if not, click "Cannot be simplified"!',
    };
  }

  // Convert JLM exponent braces `x^{2}` / `x^{-3}` and plain `x^(-3)` -> `x^-3` before checking form
  const pre = raw
    .replace(/\^\{\s*([+-]?\d+)\s*\}/g, '^$1')
    .replace(/\\times/g, '*')
    .replace(/\\cdot/g, '*')
    .replace(/\\div/g, '/');
  const compact = normalizeMathInput(pre)
    .replace(/\s+/g, '')
    .replace(/\^\(([+-]?\d+)\)/g, '^$1');

  if (!compact) {
    return { valid: false, correct: false, message: 'Please enter a valid algebraic expression.' };
  }

  const isAllowedReciprocal =
    Boolean(question.hasNegativeExp) && isSimplifiedReciprocalMonomial(compact);

  if (!isAllowedReciprocal) {
    if (compact.includes('(') || compact.includes(')')) {
      return {
        valid: true,
        correct: false,
        message: 'Fully simplified please — remove all brackets.',
      };
    }

    if (compact.includes('*') || compact.includes('/')) {
      return {
        valid: true,
        correct: false,
        message: 'Fully simplified please — remove multiplication and division signs (e.g. write 12x^2, not 12*x^2).',
      };
    }
  }

  // Reject unsimplified coefficients like 0x, 1x, -1x, x^1, x^0
  if (/(?:^|[+-])(?:0|1)[xy]/.test(compact) || /[xy]\^(?:0|1)(?!\d)/.test(compact)) {
    return {
      valid: true,
      correct: false,
      message: 'Fully simplified please — omit coefficients of 1 or 0 and powers of 0 or 1 (e.g. write x instead of 1x or x^1, and 1 instead of x^0).',
    };
  }

  // Check algebraic equivalence safely using lib/math-eval.js
  const equivalent = areExpressionsEquivalent(compact, question.canonicalExpr, {
    variables: ['x', 'y'],
    tolerance: 1e-6,
  });

  if (!equivalent) {
    return {
      valid: true,
      correct: false,
      message: 'Not quite — check your signs, coefficients, and powers, then try again.',
    };
  }

  if (!isAllowedReciprocal) {
    const enteredTerms = countSimplifiedTerms(compact);
    if (enteredTerms !== question.expectedTermCount) {
      return {
        valid: true,
        correct: false,
        message: 'Equivalent, but not fully simplified — collect all like terms!',
      };
    }
  }

  return { valid: true, correct: true, message: 'Correct!' };
}
