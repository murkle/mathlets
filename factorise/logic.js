/**
 * Pure question generation and AST-based factor-set grading for the
 * Factoring mathlet (`factorise/`).
 *
 * Covers all 26 cases (0–25) across 4 levels:
 *   Level 0 (KS3):           cases 0–9
 *   Level 1 (GCSE):          cases 6–18 (fixes original Case 18 missing break)
 *   Level 2 (A* Quadratics): cases 16–22
 *   Level 3 (C1):            cases 22–25
 */

import { areExpressionsEquivalent, normalizeMathInput, parseExpression } from '../lib/math-eval.js';

export const CANNOT_FACTORISE_TOKEN = '__CANNOT_FACTORISE__';

export const LEVEL_LABELS = Object.freeze({
  0: 'KS3',
  1: 'GCSE',
  2: 'A* Quadratics',
  3: 'C1',
});

function gcd(a, b) {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x;
}

function isCoprime(a, b) {
  return gcd(a, b) === 1;
}

function randCoprime(rng, min, max, other) {
  for (let tries = 0; tries < 200; tries += 1) {
    const n = rng.int(min, max);
    if (n !== 0 && isCoprime(n, other)) return n;
  }
  return 1;
}

function randCoprime2(rng, min, max, o1, o2) {
  for (let tries = 0; tries < 300; tries += 1) {
    const n = rng.int(min, max);
    if (n !== 0 && isCoprime(n, o1) && isCoprime(n, o2)) return n;
  }
  return 1;
}

function isPerfectSquare(n) {
  if (n < 0) return false;
  const r = Math.round(Math.sqrt(n));
  return r * r === n;
}

/**
 * Format a 1-variable polynomial from descending coefficients [c_n, ..., c_0].
 */
function formatPoly1D(coeffs, { latex = true } = {}) {
  const deg = coeffs.length - 1;
  const parts = [];
  for (let i = 0; i < coeffs.length; i += 1) {
    const c = coeffs[i];
    if (c === 0) continue;
    const p = deg - i;
    const abs = Math.abs(c);
    let body = '';
    if (p === 0) {
      body = String(abs);
    } else if (p === 1) {
      body = abs === 1 ? 'x' : `${abs}x`;
    } else {
      const pow = latex ? `x^{${p}}` : `x^${p}`;
      body = abs === 1 ? pow : `${abs}${pow}`;
    }
    if (parts.length === 0) {
      parts.push(c < 0 ? `-${body}` : body);
    } else {
      parts.push(c < 0 ? ` - ${body}` : ` + ${body}`);
    }
  }
  return parts.length > 0 ? parts.join('') : '0';
}

function formatLinear(a, b, { latex = true } = {}) {
  return formatPoly1D([a, b], { latex });
}

function formatLinearFactor(a, b) {
  if (a === 1 && b === 0) return 'x';
  return `(${formatLinear(a, b, { latex: true })})`;
}

/**
 * Generate a deterministic Factoring question.
 *
 * @param {import('../lib/random.js').SeededRandom} rng
 * @param {string | number} [level='0']
 */
export function generateFactoriseQuestion(rng, level = '0') {
  const lvl = Number.parseInt(String(level), 10) || 0;
  let caseId;
  if (lvl <= 0) caseId = rng.int(0, 9);
  else if (lvl === 1) caseId = rng.int(6, 18);
  else if (lvl === 2) caseId = rng.int(16, 22);
  else caseId = rng.int(22, 25);

  return buildFactoriseCase(rng, caseId, lvl);
}

/**
 * Build a specific Factoring case (0..25), exported for deterministic testing.
 */
export function buildFactoriseCase(rng, caseId, lvl = 0) {
  let latex = '';
  let expandedExpr = '';
  let factors = [];
  let answerLatex = '';
  let cannotBeFactorised = false;
  let variables = ['x'];
  let hint = 'Look for the highest common factor first, then check for quadratics or difference of two squares.';
  let steps = [];

  switch (caseId) {
    case 0: {
      // a(x + y + z)
      const a = rng.int(2, 9);
      latex = `${a}x + ${a}y + ${a}z`;
      expandedExpr = `${a}*x + ${a}*y + ${a}*z`;
      factors = [String(a), 'x + y + z'];
      answerLatex = `${a}(x + y + z)`;
      variables = ['x', 'y', 'z'];
      hint = `Every term is a multiple of ${a}. Take ${a} outside the bracket.`;
      steps = [
        { note: 'Identify the highest common factor of all three terms:', latex: `\\text{HCF} = ${a}` },
        { note: 'Factor out the common number:', latex: answerLatex },
      ];
      break;
    }

    case 1: {
      // a(bx - y)
      const a = rng.int(2, 9);
      const b = rng.int(2, 8);
      latex = `${a * b}x - ${a}y`;
      expandedExpr = `${a * b}*x - ${a}*y`;
      factors = [String(a), `${b}*x - y`];
      answerLatex = `${a}(${b}x - y)`;
      variables = ['x', 'y'];
      hint = `Both coefficients are divisible by ${a}.`;
      steps = [
        { note: 'Find the highest common factor:', latex: `\\text{HCF}(${a * b}, ${a}) = ${a}` },
        { note: 'Factorise:', latex: answerLatex },
      ];
      break;
    }

    case 2: {
      // -x - y = -(x + y)
      latex = '-x - y';
      expandedExpr = '-x - y';
      factors = ['-1', 'x + y'];
      answerLatex = '-(x + y)';
      variables = ['x', 'y'];
      hint = 'Both terms are negative — take a factor of −1 outside the bracket.';
      steps = [
        { note: 'Factor out −1 from both terms:', latex: '-1(x + y) = -(x + y)' },
      ];
      break;
    }

    case 3: {
      // -(ab)x - ay = -a(bx + y)
      const a = rng.int(2, 7);
      const b = rng.int(2, 7);
      latex = `-${a * b}x - ${a}y`;
      expandedExpr = `-${a * b}*x - ${a}*y`;
      factors = [String(-a), `${b}*x + y`];
      answerLatex = `-${a}(${b}x + y)`;
      variables = ['x', 'y'];
      hint = `Both terms share a common factor of −${a}.`;
      steps = [
        { note: 'Factor out the common negative number:', latex: answerLatex },
      ];
      break;
    }

    case 4: {
      // (ab)x - (ac)y or -(ac)y + (ab)x
      const a = rng.int(2, 9);
      const b = randCoprime(rng, 2, 9, a);
      const c = randCoprime2(rng, 2, 9, a, b);
      latex = rng.next() < 0.5 ? `${a * b}x - ${a * c}y` : `-${a * c}y + ${a * b}x`;
      expandedExpr = `${a * b}*x - ${a * c}*y`;
      factors = [String(a), `${b}*x - ${c}*y`];
      answerLatex = `${a}(${b}x - ${c}y)`;
      variables = ['x', 'y'];
      hint = `Find the highest common factor of ${a * b} and ${a * c}.`;
      steps = [
        { note: 'Highest common factor:', latex: `\\text{HCF}(${a * b}, ${a * c}) = ${a}` },
        { note: 'Factorise:', latex: answerLatex },
      ];
      break;
    }

    case 5: {
      // ax^2 + bx = x(ax + b)
      const a = rng.int(2, 7);
      const b = randCoprime(rng, 2, 7, a);
      latex = `${a}x^{2} + ${b}x`;
      expandedExpr = `${a}*x^2 + ${b}*x`;
      factors = ['x', `${a}*x + ${b}`];
      answerLatex = `x(${a}x + ${b})`;
      hint = `There is no numeric common factor > 1, so factor out x.`;
      steps = [
        { note: 'Factor out the common variable x:', latex: answerLatex },
      ];
      break;
    }

    case 6: {
      // (ca)x^2 + (cb)x = cx(ax + b)
      const a = rng.int(2, 7);
      const b = randCoprime(rng, 2, 7, a);
      const c = rng.int(2, 7);
      latex = `${c * a}x^{2} + ${c * b}x`;
      expandedExpr = `${c * a}*x^2 + ${c * b}*x`;
      factors = [`${c}*x`, `${a}*x + ${b}`];
      answerLatex = `${c}x(${a}x + ${b})`;
      hint = `Factor out both the highest common numeric factor (${c}) and the common power of x.`;
      steps = [
        { note: 'Highest common factor of both terms:', latex: `${c}x` },
        { note: 'Factorise fully:', latex: answerLatex },
      ];
      break;
    }

    case 7: {
      // ax^2 + bxy = x(ax + by)
      const a = rng.int(2, 5);
      const b = randCoprime(rng, 2, 5, a);
      latex = `${a}x^{2} + ${b}xy`;
      expandedExpr = `${a}*x^2 + ${b}*x*y`;
      factors = ['x', `${a}*x + ${b}*y`];
      answerLatex = `x(${a}x + ${b}y)`;
      variables = ['x', 'y'];
      hint = 'Both terms contain a factor of x.';
      steps = [
        { note: 'Take out the common factor x:', latex: answerLatex },
      ];
      break;
    }

    case 8: {
      // x^2y + xy^2 + xyz = xy(x + y + z)
      latex = 'x^{2}y + xy^{2} + xyz';
      expandedExpr = 'x^2*y + x*y^2 + x*y*z';
      factors = ['x*y', 'x + y + z'];
      answerLatex = 'xy(x + y + z)';
      variables = ['x', 'y', 'z'];
      hint = 'Every term contains both x and y.';
      steps = [
        { note: 'Factor out the common factor xy:', latex: answerLatex },
      ];
      break;
    }

    case 9: {
      // x^3y + x^2y^2 + x^2yz = x^2y(x + y + z)
      latex = 'x^{3}y + x^{2}y^{2} + x^{2}yz';
      expandedExpr = 'x^3*y + x^2*y^2 + x^2*y*z';
      factors = ['x^2*y', 'x + y + z'];
      answerLatex = 'x^{2}y(x + y + z)';
      variables = ['x', 'y', 'z'];
      hint = 'Look at the lowest power of x and y shared by all three terms: x²y.';
      steps = [
        { note: 'Factor out the common factor x²y:', latex: answerLatex },
      ];
      break;
    }

    case 10: {
      // x^2 + 2x + 1 = (x + 1)^2
      latex = 'x^{2} + 2x + 1';
      expandedExpr = 'x^2 + 2*x + 1';
      factors = ['x + 1', 'x + 1'];
      answerLatex = '(x + 1)^{2}';
      hint = 'This is a perfect square trinomial: find two numbers that add to 2 and multiply to 1.';
      steps = [
        { note: '1 + 1 = 2 and 1 × 1 = 1:', latex: '(x + 1)(x + 1) = (x + 1)^{2}' },
      ];
      break;
    }

    case 11: {
      // x^2 - 2x + 1 = (x - 1)^2
      latex = 'x^{2} - 2x + 1';
      expandedExpr = 'x^2 - 2*x + 1';
      factors = ['x - 1', 'x - 1'];
      answerLatex = '(x - 1)^{2}';
      hint = 'Find two numbers that add to −2 and multiply to +1.';
      steps = [
        { note: '(−1) + (−1) = −2 and (−1)(−1) = 1:', latex: '(x - 1)(x - 1) = (x - 1)^{2}' },
      ];
      break;
    }

    case 12: {
      // x^2 - a^2
      const a = rng.int(2, 9);
      latex = `x^{2} - ${a * a}`;
      expandedExpr = `x^2 - ${a * a}`;
      factors = [`x - ${a}`, `x + ${a}`];
      answerLatex = `(x - ${a})(x + ${a})`;
      hint = 'Difference of two squares: a² − b² = (a − b)(a + b).';
      steps = [
        { note: 'Recognise the difference of two squares:', latex: `x^{2} - ${a}^{2} = (x - ${a})(x + ${a})` },
      ];
      break;
    }

    case 13: {
      // b^2 x^2 - a^2
      let a = rng.int(2, 9);
      const b = randCoprime(rng, 2, 9, a);
      if (rng.next() < 0.1) a = 1;
      latex = `${b * b}x^{2} - ${a * a}`;
      expandedExpr = `${b * b}*x^2 - ${a * a}`;
      factors = [`${b}*x - ${a}`, `${b}*x + ${a}`];
      answerLatex = `(${b}x - ${a})(${b}x + ${a})`;
      hint = `Write as (${b}x)² − ${a}² and use the difference of two squares.`;
      steps = [
        { note: 'Write as a difference of two squares:', latex: `(${b}x)^{2} - ${a}^{2} = (${b}x - ${a})(${b}x + ${a})` },
      ];
      break;
    }

    case 14: {
      // x^2 - y^2
      latex = 'x^{2} - y^{2}';
      expandedExpr = 'x^2 - y^2';
      factors = ['x - y', 'x + y'];
      answerLatex = '(x - y)(x + y)';
      variables = ['x', 'y'];
      hint = 'Difference of two squares: x² − y² = (x − y)(x + y).';
      steps = [
        { note: 'Apply the difference of two squares identity:', latex: '(x - y)(x + y)' },
      ];
      break;
    }

    case 15: {
      // x^2 + 1 — cannot be factorised!
      latex = 'x^{2} + 1';
      expandedExpr = 'x^2 + 1';
      factors = ['x^2 + 1'];
      answerLatex = '\\text{Cannot be factorised}';
      cannotBeFactorised = true;
      hint = 'This is a SUM of two squares (not a difference) — it has no real roots.';
      steps = [
        { note: 'Check discriminant Δ = 0² − 4(1)(1) = −4 < 0:', latex: 'x^{2} + 1 \\text{ cannot be factorised over } \\mathbb{R}' },
      ];
      break;
    }

    case 16: {
      // (x + a)(x + b)
      const a = rng.int(1, 5);
      const b = rng.int(1, 5);
      latex = formatPoly1D([1, a + b, a * b]);
      expandedExpr = formatPoly1D([1, a + b, a * b], { latex: false });
      factors = [`x + ${a}`, `x + ${b}`];
      answerLatex = a === b ? `(x + ${a})^{2}` : `(x + ${a})(x + ${b})`;
      hint = `Find two positive integers that multiply to ${a * b} and add to ${a + b}.`;
      steps = [
        { note: `${a} + ${b} = ${a + b} and ${a} × ${b} = ${a * b}:`, latex: answerLatex },
      ];
      break;
    }

    case 17: {
      // (x - a)(x + b) with a !== b
      const a = rng.int(1, 5);
      let b = rng.int(1, 4);
      if (a === b) b += 1;
      latex = formatPoly1D([1, b - a, -a * b]);
      expandedExpr = formatPoly1D([1, b - a, -a * b], { latex: false });
      factors = [`x - ${a}`, `x + ${b}`];
      answerLatex = `(x - ${a})(x + ${b})`;
      hint = `Find two numbers of opposite signs that multiply to ${-a * b} and add to ${b - a}.`;
      steps = [
        { note: `(−${a}) + ${b} = ${b - a} and (−${a}) × ${b} = ${-a * b}:`, latex: answerLatex },
      ];
      break;
    }

    case 18: {
      // (x - a)(x - b) (fixes missing break in original!)
      const a = rng.int(1, 5);
      const b = rng.int(1, 5);
      latex = formatPoly1D([1, -(a + b), a * b]);
      expandedExpr = formatPoly1D([1, -(a + b), a * b], { latex: false });
      factors = [`x - ${a}`, `x - ${b}`];
      answerLatex = a === b ? `(x - ${a})^{2}` : `(x - ${a})(x - ${b})`;
      hint = `Both factors have minus signs: find two negative numbers that multiply to ${a * b} and add to ${-(a + b)}.`;
      steps = [
        { note: `(−${a}) + (−${b}) = ${-(a + b)} and (−${a})(−${b}) = ${a * b}:`, latex: answerLatex },
      ];
      break;
    }

    case 19: {
      // (2x + a)(x + b) with odd a
      let a = 2 * rng.int(0, 4) + 1;
      if (rng.next() < 0.6) a = -a;
      let b = rng.int(1, 5);
      if (rng.next() < 0.6) b = -b;
      const c1 = 2 * b + a;
      const c0 = a * b;
      latex = formatPoly1D([2, c1, c0]);
      expandedExpr = formatPoly1D([2, c1, c0], { latex: false });
      factors = [`2*x + (${a})`, `x + (${b})`];
      answerLatex = `${formatLinearFactor(2, a)}${formatLinearFactor(1, b)}`;
      hint = 'Split the middle term using ac = 2 × constant, or test factors of the form (2x + p)(x + q).';
      steps = [
        { note: `Split ${c1}x into ${2 * b}x and ${a}x, then factor by grouping:`, latex: answerLatex },
      ];
      break;
    }

    case 20: {
      // (ax + c)(bx + d)
      const a = rng.int(2, 6);
      const b = a > 4 ? 2 : rng.int(2, 3);
      let c = randCoprime(rng, 2, 5, a);
      let d = randCoprime(rng, 2, 5, b);
      if (rng.next() < 0.3) c = 1;
      if (rng.next() < 0.3) d = 1;
      if (rng.next() < 0.6) c = -c;
      if (rng.next() < 0.6) d = -d;
      const c2 = a * b;
      const c1 = a * d + b * c;
      const c0 = c * d;
      latex = formatPoly1D([c2, c1, c0]);
      expandedExpr = formatPoly1D([c2, c1, c0], { latex: false });
      factors = [`${a}*x + (${c})`, `${b}*x + (${d})`];
      answerLatex = `${formatLinearFactor(a, c)}${formatLinearFactor(b, d)}`;
      hint = `Use the ac method: find two numbers multiplying to ${c2 * c0} that add to ${c1}.`;
      steps = [
        { note: `ac = ${c2} × (${c0}) = ${c2 * c0}; split ${c1}x into ${a * d}x and ${b * c}x:`, latex: answerLatex },
      ];
      break;
    }

    case 21: {
      // (ax + c)(x + d)
      const a = rng.int(3, 8);
      let c = randCoprime(rng, 2, 5, a);
      if (rng.next() < 0.2) c = 1;
      let d = rng.int(2, 5);
      if (rng.next() < 0.6) c = -c;
      if (rng.next() < 0.6) d = -d;
      const c1 = a * d + c;
      const c0 = c * d;
      latex = formatPoly1D([a, c1, c0]);
      expandedExpr = formatPoly1D([a, c1, c0], { latex: false });
      factors = [`${a}*x + (${c})`, `x + (${d})`];
      answerLatex = `${formatLinearFactor(a, c)}${formatLinearFactor(1, d)}`;
      hint = `Use the ac method: find two numbers multiplying to ${a * c0} that add to ${c1}.`;
      steps = [
        { note: `Split ${c1}x into ${a * d}x and ${c}x, then factor by grouping:`, latex: answerLatex },
      ];
      break;
    }

    case 22: {
      // c(ax + b)(x + d) given as (cax + cb)(x + d)
      const a = rng.int(2, 9);
      let b = randCoprime(rng, 2, 9, a);
      const c = rng.int(2, 9);
      let d = rng.int(2, 9);
      if (rng.next() < 0.5) b = -b;
      if (rng.next() < 0.5) d = -d;
      const f1 = formatLinearFactor(c * a, c * b);
      const f2 = formatLinearFactor(1, d);
      latex = rng.next() < 0.5 ? `${f1}${f2}` : `${f2}${f1}`;
      expandedExpr = `(${c * a}*x + (${c * b}))*(x + (${d}))`;
      factors = [String(c), `${a}*x + (${b})`, `x + (${d})`];
      answerLatex = `${c}${formatLinearFactor(a, b)}${formatLinearFactor(1, d)}`;
      hint = `One of the brackets still has a numeric common factor (${c}) — pull it all the way to the front!`;
      steps = [
        { note: `Factor ${c} out of ${f1}:`, latex: answerLatex },
      ];
      break;
    }

    case 23: {
      // (x + a)(x + d) + (x + a)(bx + c) = (x + a)((b+1)x + (d+c))
      let a = rng.int(-5, 5);
      if (a === 0) a = 1;
      const b = rng.int(2, 9);
      const c = rng.int(2, 9);
      let d = rng.int(2, 9);
      for (let t = 0; t < 100 && !isCoprime(b + 1, d + c); t += 1) {
        d = rng.int(2, 9);
      }
      const fa = formatLinearFactor(1, a);
      const fd = formatLinearFactor(1, d);
      const fbc = formatLinearFactor(b, c);
      latex = rng.next() < 0.5 ? `${fa}${fd} + ${fa}${fbc}` : `${fa}${fd} + ${fbc}${fa}`;
      expandedExpr = `(x + (${a}))*(x + ${d}) + (x + (${a}))*(${b}*x + ${c})`;
      const bb = b + 1;
      const cc = d + c;
      factors = [`x + (${a})`, `${bb}*x + ${cc}`];
      answerLatex = `${fa}${formatLinearFactor(bb, cc)}`;
      hint = `Do not expand! Notice ${fa} is a common factor of both terms.`;
      steps = [
        { note: `Factor out the common bracket ${fa}:`, latex: `${fa}\\left[(x + ${d}) + (${b}x + ${c})\\right]` },
        { note: 'Simplify inside the square brackets:', latex: answerLatex },
      ];
      break;
    }

    case 24: {
      // Cubic with irreducible quadratic factor: (x + d)(ax^2 + bx + c)
      let a = 2;
      let b = 1;
      let c = 1;
      for (let tries = 0; tries < 200; tries += 1) {
        a = rng.int(2, 3);
        b = randCoprime(rng, 2, 6, a);
        if (rng.next() < 0.5) b = -b;
        if (rng.next() < 0.15) {
          b = 0;
          c = randCoprime(rng, 2, 6, a);
        } else {
          c = randCoprime2(rng, 2, 6, a, Math.abs(b));
        }
        if (rng.next() < 0.15) c = 1;
        if (rng.next() < 0.5) c = -c;
        const disc = b * b - 4 * a * c;
        if (!isPerfectSquare(disc) && gcd(gcd(a, Math.abs(b)), Math.abs(c)) === 1) {
          break;
        }
      }
      let d = rng.int(-2, 1);
      if (d === 0) d = 2;

      const coeffs = [a, a * d + b, b * d + c, c * d];
      latex = formatPoly1D(coeffs);
      expandedExpr = formatPoly1D(coeffs, { latex: false });
      factors = [`x + (${d})`, `${a}*x^2 + (${b})*x + (${c})`];
      answerLatex = `${formatLinearFactor(1, d)}(${formatPoly1D([a, b, c])})`;
      hint = `Use the Factor Theorem to find a root x = ${-d}, then divide by ${formatLinearFactor(1, d)}. Check whether the quadratic factorises further.`;
      steps = [
        { note: `Substituting x = ${-d} gives 0, so ${formatLinearFactor(1, d)} is a factor:`, latex: `${latex} = ${answerLatex}` },
        { note: `Discriminant Δ = ${b * b - 4 * a * c} is not a perfect square, so the quadratic does not factorise over the integers.`, latex: answerLatex },
      ];
      break;
    }

    case 25:
    default: {
      // Cubic with 3 linear factors: (x + a)(bx + c)(dx + e)
      const a = rng.int(-2, 2);
      const b = rng.int(1, 2);
      let c = randCoprime(rng, 1, 4, b);
      if (rng.next() < 0.5) c = -c;
      const d = rng.int(1, 5);
      let e = randCoprime(rng, 1, 5, d);
      if (rng.next() < 0.5) e = -e;

      const c3 = b * d;
      const c2 = a * b * d + b * e + c * d;
      const c1 = c * e + a * b * e + a * c * d;
      const c0 = a * c * e;
      latex = formatPoly1D([c3, c2, c1, c0]);
      expandedExpr = formatPoly1D([c3, c2, c1, c0], { latex: false });
      factors = [`x + (${a})`, `${b}*x + (${c})`, `${d}*x + (${e})`];
      answerLatex = `${formatLinearFactor(1, a)}${formatLinearFactor(b, c)}${formatLinearFactor(d, e)}`;
      hint =
        a === 0
          ? 'Notice there is no constant term — factor out x first, then factorise the remaining quadratic!'
          : `Use the Factor Theorem (test x = ${-a}) to find a linear factor, divide to get a quadratic, then factorise the quadratic.`;
      steps = [
        {
          note: a === 0 ? 'Factor out x first:' : `x = ${-a} is a root, so ${formatLinearFactor(1, a)} is a factor:`,
          latex: `${formatLinearFactor(1, a)}(${formatPoly1D([b * d, b * e + c * d, c * e])})`,
        },
        { note: 'Factorise the quadratic completely:', latex: answerLatex },
      ];
      break;
    }
  }

  return {
    caseId,
    level: lvl,
    latex,
    expandedExpr,
    factors,
    answerLatex,
    cannotBeFactorised,
    variables,
    hint,
    steps,
  };
}

/* -------------------------------------------------------------------------- */
/* AST factor extraction and permutation matching                             */
/* -------------------------------------------------------------------------- */

function astToExpr(node) {
  switch (node.type) {
    case 'number':
      return String(node.value);
    case 'ident':
      return node.name;
    case 'unary':
      return `(${node.op}${astToExpr(node.arg)})`;
    case 'binary':
      return `(${astToExpr(node.left)}${node.op}${astToExpr(node.right)})`;
    case 'call':
      return `${node.fn}(${astToExpr(node.arg)})`;
    default:
      return '';
  }
}

function isMonomialAst(node) {
  if (!node) return false;
  if (node.type === 'number' || node.type === 'ident') return true;
  if (node.type === 'unary') return isMonomialAst(node.arg);
  if (node.type === 'binary' && node.op === '^') {
    return isMonomialAst(node.left) && node.right.type === 'number';
  }
  if (node.type === 'binary' && node.op === '*') {
    return isMonomialAst(node.left) && isMonomialAst(node.right);
  }
  return false;
}

/**
 * Split a parsed AST into { monomials: string[], brackets: string[] }.
 */
function extractFactorParts(node, out = { monomials: [], brackets: [] }) {
  if (!node) return out;

  if (node.type === 'binary' && node.op === '*') {
    extractFactorParts(node.left, out);
    extractFactorParts(node.right, out);
    return out;
  }

  if (node.type === 'unary' && node.op === '+') {
    return extractFactorParts(node.arg, out);
  }

  if (node.type === 'unary' && node.op === '-') {
    if (isMonomialAst(node.arg)) {
      out.monomials.push(astToExpr(node));
    } else {
      out.monomials.push('-1');
      extractFactorParts(node.arg, out);
    }
    return out;
  }

  if (node.type === 'binary' && node.op === '^' && node.right.type === 'number') {
    const exp = node.right.value;
    if (!isMonomialAst(node.left) && Number.isInteger(exp) && exp >= 2 && exp <= 6) {
      for (let i = 0; i < exp; i += 1) {
        extractFactorParts(node.left, out);
      }
      return out;
    }
  }

  if (isMonomialAst(node)) {
    out.monomials.push(astToExpr(node));
  } else {
    out.brackets.push(astToExpr(node));
  }
  return out;
}

/**
 * Check whether two lists of factor expressions match up to permutation and sign.
 */
function matchFactorLists(userFactors, expectedFactors, variables) {
  if (userFactors.length !== expectedFactors.length) return false;
  const n = expectedFactors.length;
  const used = new Array(n).fill(false);

  function backtrack(idx) {
    if (idx === n) return true;
    for (let j = 0; j < n; j += 1) {
      if (used[j]) continue;
      const u = userFactors[idx];
      const e = expectedFactors[j];
      const eqPos = areExpressionsEquivalent(u, e, { variables });
      const eqNeg = eqPos || areExpressionsEquivalent(u, `-(${e})`, { variables });
      if (eqNeg) {
        used[j] = true;
        if (backtrack(idx + 1)) return true;
        used[j] = false;
      }
    }
    return false;
  }

  return backtrack(0);
}

/**
 * Grade a student's factorisation attempt.
 *
 * @param {string} rawInput
 * @param {ReturnType<typeof generateFactoriseQuestion>} question
 */
export function checkFactoriseAnswer(rawInput, question) {
  const raw = String(rawInput ?? '').trim();
  if (!raw) {
    return { valid: false, correct: false, message: 'Please enter the factorised expression.' };
  }

  const lower = raw.toLowerCase();
  const claimedCannot =
    raw === CANNOT_FACTORISE_TOKEN ||
    lower === 'n' ||
    lower === 'no' ||
    lower === 'prime' ||
    lower === 'irreducible' ||
    lower.includes('cannot') ||
    lower.includes("can't");

  if (claimedCannot) {
    if (question.cannotBeFactorised) {
      return {
        valid: true,
        correct: true,
        message: 'Correct! This expression cannot be factorised over the integers.',
      };
    }
    return {
      valid: true,
      correct: false,
      message: 'This expression CAN be factorised — look for a common factor or quadratic pattern.',
    };
  }

  if (question.cannotBeFactorised) {
    return {
      valid: true,
      correct: false,
      message: 'This expression cannot be factorised over the integers — click "Cannot be factorised".',
    };
  }

  const normalized = normalizeMathInput(raw);
  let ast;
  try {
    ast = parseExpression(normalized);
  } catch {
    return {
      valid: false,
      correct: false,
      message: 'Could not read that expression — check your brackets and powers.',
    };
  }

  // Step 1: Must be algebraically equivalent to the original expression
  if (!areExpressionsEquivalent(normalized, question.expandedExpr, { variables: question.variables })) {
    return {
      valid: true,
      correct: false,
      message: 'Not quite — try expanding your brackets to check whether you get the original expression back.',
    };
  }

  // Step 2: Extract multiplicative factors and match against expected factors
  const { monomials, brackets } = extractFactorParts(ast);
  const candidateFactorLists = [];

  if (monomials.length > 0) {
    const monoExpr = monomials.join('*');
    const isOne = areExpressionsEquivalent(monoExpr, '1', { variables: question.variables });
    const isNegOne = areExpressionsEquivalent(monoExpr, '-1', { variables: question.variables });

    if (isOne) {
      candidateFactorLists.push([...brackets]);
    } else if (isNegOne) {
      // Allow both [-1, bracket...] (for -x-y -> -(x+y)) and absorbing -1 into a bracket (for -(3-x)(x+4))
      candidateFactorLists.push(['-1', ...brackets]);
      if (brackets.length > 0) {
        candidateFactorLists.push([`-(${brackets[0]})`, ...brackets.slice(1)]);
      }
    } else {
      candidateFactorLists.push([monoExpr, ...brackets]);
    }
  } else {
    candidateFactorLists.push([...brackets]);
  }

  for (const list of candidateFactorLists) {
    if (matchFactorLists(list, question.factors, question.variables)) {
      return {
        valid: true,
        correct: true,
        message: 'Correct! Fully factorised.',
      };
    }
  }

  return {
    valid: true,
    correct: false,
    message: 'Your expression is equivalent, but it is not fully factorised yet — check for any remaining common factors or quadratic factors.',
  };
}
