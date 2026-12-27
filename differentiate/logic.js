/**
 * Pure question generation, exact symbolic differentiation, and domain-safe
 * equivalence grading for Differentiation (`differentiate/`).
 *
 * Replaces legacy `jsDeriv.js` with exact symbolic derivatives and fixes the
 * original `Math.random < 0.3` bug that made Challenge questions unreachable.
 *
 *   Level 0 (Level 1 — C1):        cases 0–8 (polynomials, surds, reciprocals, powers)
 *   Level 1 (Level 2 — C3):        cases 20–29 (exp, ln, trig, chain, product, quotient)
 *   Level 2 (Level 3 — Challenge): case 99 (triple chain rule f(g(h(x))))
 */

import {
  areExpressionsEquivalent,
  evalAst,
  normalizeMathInput,
  parseExpression,
} from '../lib/math-eval.js';

export const LEVEL_LABELS = Object.freeze({
  0: 'Level 1 (C1 — Power Rule)',
  1: 'Level 2 (C3 — Chain, Product & Quotient)',
  2: 'Challenge (Triple Chain Rule)',
});

const PROBE_POINTS = [
  -4.13, -2.71, -1.63, -0.83, -0.37, 0.21, 0.47, 0.79, 1.19, 1.33, 1.49, 1.87, 2.53, 3.41, 4.29,
];

function gcd(a, b) {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x || 1;
}

function randNonZero(rng, min, max) {
  let n = 0;
  while (n === 0) n = rng.int(min, max);
  return n;
}

function randCoprime(rng, min, max, other) {
  for (let tries = 0; tries < 200; tries += 1) {
    const n = rng.int(min, max);
    if (n !== 0 && gcd(n, other) === 1) return n;
  }
  return 1;
}

function formatCoeff(c, { lead = true } = {}) {
  if (lead) {
    if (c === 1) return '';
    if (c === -1) return '-';
    return String(c);
  }
  if (c === 1) return '+ ';
  if (c === -1) return '- ';
  return c > 0 ? `+ ${c}` : `- ${Math.abs(c)}`;
}

function formatLinear(a, b) {
  const parts = [];
  if (a !== 0) parts.push(`${formatCoeff(a, { lead: true })}x`);
  if (b !== 0) {
    if (parts.length === 0) parts.push(String(b));
    else parts.push(b > 0 ? ` + ${b}` : ` - ${Math.abs(b)}`);
  }
  return parts.join('') || '0';
}

function formatReducedFracLatex(num, den) {
  if (den < 0) {
    num = -num;
    den = -den;
  }
  const g = gcd(num, den);
  num /= g;
  den /= g;
  if (den === 1) return String(num);
  if (num < 0) return `-\\frac{${Math.abs(num)}}{${den}}`;
  return `\\frac{${num}}{${den}}`;
}

/* -------------------------------------------------------------------------- */
/* Elementary function composition helpers (exact symbolic chain rule!)       */
/* -------------------------------------------------------------------------- */

const FUNC_NAMES = ['sin', 'cos', 'ln', 'exp'];

/**
 * Wrap an inner function object `{ expr, latex, derivExpr, derivLatex }`
 * in an outer elementary function `fn` in `{'sin', 'cos', 'ln', 'exp'}`.
 */
function applyFunc(fn, inner) {
  const u = inner.expr;
  const uTex = inner.latex;
  const du = inner.derivExpr;
  const duTex = inner.derivLatex;
  const duIsOne = du === '1';

  switch (fn) {
    case 'sin':
      return {
        fn,
        expr: `sin(${u})`,
        latex: `\\sin\\left(${uTex}\\right)`,
        derivExpr: duIsOne ? `cos(${u})` : `(${du})*cos(${u})`,
        derivLatex: duIsOne ? `\\cos\\left(${uTex}\\right)` : `\\left(${duTex}\\right)\\cos\\left(${uTex}\\right)`,
      };
    case 'cos': {
      const negLead = duTex.startsWith('-');
      const posDuTex = negLead ? duTex.slice(1).trim() : duTex;
      return {
        fn,
        expr: `cos(${u})`,
        latex: `\\cos\\left(${uTex}\\right)`,
        derivExpr: duIsOne ? `-sin(${u})` : `-(${du})*sin(${u})`,
        derivLatex: duIsOne
          ? `-\\sin\\left(${uTex}\\right)`
          : negLead
            ? `${posDuTex}\\sin\\left(${uTex}\\right)`
            : `-\\left(${duTex}\\right)\\sin\\left(${uTex}\\right)`,
      };
    }
    case 'ln':
      return {
        fn,
        expr: `ln(${u})`,
        latex: `\\ln\\left(${uTex}\\right)`,
        derivExpr: duIsOne ? `1/(${u})` : `(${du})/(${u})`,
        derivLatex: duIsOne ? `\\frac{1}{${uTex}}` : `\\frac{${duTex}}{${uTex}}`,
      };
    case 'exp':
    default:
      return {
        fn: 'exp',
        expr: `exp(${u})`,
        latex: `e^{${uTex}}`,
        derivExpr: duIsOne ? `exp(${u})` : `(${du})*exp(${u})`,
        derivLatex: duIsOne ? `e^{${uTex}}` : `\\left(${duTex}\\right)e^{${uTex}}`,
      };
  }
}

function pickFuncName(rng, includeExp) {
  return FUNC_NAMES[rng.int(0, includeExp ? 3 : 2)];
}

/**
 * Find finite sample points in the common domain of `expr` and `derivExpr`.
 */
function findDomainSamplePoints(expr, derivExpr) {
  let astF;
  let astD;
  try {
    astF = parseExpression(expr);
    astD = parseExpression(derivExpr);
  } catch {
    return [];
  }
  const valid = [];
  for (const x of PROBE_POINTS) {
    const fv = evalAst(astF, { x });
    const dv = evalAst(astD, { x });
    if (Number.isFinite(fv) && Number.isFinite(dv) && Math.abs(fv) < 1e7 && Math.abs(dv) < 1e7) {
      valid.push(x);
    }
  }
  return valid;
}

/**
 * Generate a deterministic Differentiation question.
 *
 * @param {import('../lib/random.js').SeededRandom} rng
 * @param {string | number} [level='0']
 */
export function generateDifferentiateQuestion(rng, level = '0') {
  const lvl = Number.parseInt(String(level), 10) || 0;
  let caseId;
  if (lvl <= 0) caseId = rng.int(0, 8);
  else if (lvl === 1) caseId = rng.int(20, 29);
  else caseId = 99;
  return buildDifferentiateCase(rng, caseId, lvl);
}

/**
 * Build a specific Differentiation case (0..8, 20..29, or 99).
 */
export function buildDifferentiateCase(rng, caseId, lvl = 0) {
  let questionExpr = '';
  let latex = '';
  let answerExpr = '';
  let answerLatex = '';
  let hint = '';
  let steps = [];

  switch (caseId) {
    /* ---------------------------- Level 1 (C1) ---------------------------- */
    case 0: {
      // ax + b
      const a = randNonZero(rng, -5, 5);
      let b = a;
      while (b === a) b = randNonZero(rng, -5, 5);
      questionExpr = `${a}*x + (${b})`;
      latex = formatLinear(a, b);
      answerExpr = String(a);
      answerLatex = String(a);
      hint = 'The derivative of ax is a, and the derivative of any constant is 0.';
      steps = [
        { note: 'Differentiate term by term:', latex: `\\frac{d}{dx}\\left(${latex}\\right) = ${a}` },
      ];
      break;
    }

    case 1: {
      // ax + bx^2 or ax^2 + bx
      const a = randNonZero(rng, -5, 5);
      const b = randNonZero(rng, -5, 5);
      if (rng.next() < 0.5) {
        questionExpr = `${a}*x + (${b})*x^2`;
        latex = `${formatCoeff(a)}x ${formatCoeff(b, { lead: false })}x^{2}`;
        answerExpr = `${a} + (${2 * b})*x`;
        answerLatex = `${a} ${2 * b > 0 ? `+ ${2 * b}x` : `- ${Math.abs(2 * b)}x`}`;
      } else {
        questionExpr = `${a}*x^2 + (${b})*x`;
        latex = `${formatCoeff(a)}x^{2} ${formatCoeff(b, { lead: false })}x`;
        answerExpr = `${2 * a}*x + (${b})`;
        answerLatex = formatLinear(2 * a, b);
      }
      hint = 'Use the power rule: d/dx(xⁿ) = n xⁿ⁻¹ on each term.';
      steps = [
        { note: 'Apply the power rule to each term:', latex: `\\frac{d}{dx}\\left(${latex}\\right) = ${answerLatex}` },
      ];
      break;
    }

    case 2: {
      // sqrt(x)
      questionExpr = 'sqrt(x)';
      latex = '\\sqrt{x}';
      answerExpr = '1/(2*sqrt(x))';
      answerLatex = '\\frac{1}{2\\sqrt{x}}';
      hint = 'Rewrite √x as x^(1/2), then apply the power rule.';
      steps = [
        { note: 'Rewrite as a fractional power:', latex: '\\sqrt{x} = x^{1/2}' },
        { note: 'Apply the power rule:', latex: '\\frac{1}{2}x^{-1/2} = \\frac{1}{2\\sqrt{x}}' },
      ];
      break;
    }

    case 3: {
      // 1/x
      questionExpr = '1/x';
      latex = '\\frac{1}{x}';
      answerExpr = '-1/(x^2)';
      answerLatex = '-\\frac{1}{x^{2}}';
      hint = 'Rewrite 1/x as x⁻¹, then multiply by the power and decrease the power by 1.';
      steps = [
        { note: 'Rewrite using a negative index:', latex: '\\frac{1}{x} = x^{-1}' },
        { note: 'Apply the power rule:', latex: '-1 \\cdot x^{-2} = -\\frac{1}{x^{2}}' },
      ];
      break;
    }

    case 4: {
      // (b x^k) / a
      const a = rng.int(2, 6);
      const b = randCoprime(rng, -6, 6, a);
      const k = rng.int(1, 3);
      const xPow = k === 1 ? 'x' : `x^{${k}}`;
      questionExpr = `(${b}*x^${k})/${a}`;
      latex = `\\frac{${formatCoeff(b)}${xPow}}{${a}}`;
      const newNum = b * k;
      const newPow = k - 1;
      const g = gcd(newNum, a);
      const rNum = newNum / g;
      const rDen = a / g;
      if (newPow === 0) {
        answerExpr = `(${rNum})/(${rDen})`;
        answerLatex = formatReducedFracLatex(rNum, rDen);
      } else {
        const xp = newPow === 1 ? 'x' : `x^{${newPow}}`;
        answerExpr = `(${rNum}*x^${newPow})/(${rDen})`;
        answerLatex =
          rDen === 1
            ? `${formatCoeff(rNum)}${xp}`
            : rNum < 0
              ? `-\\frac{${Math.abs(rNum) === 1 ? '' : Math.abs(rNum)}${xp}}{${rDen}}`
              : `\\frac{${rNum === 1 ? '' : rNum}${xp}}{${rDen}}`;
      }
      hint = `Factor out the constant ${b}/${a} and differentiate x^${k}.`;
      steps = [
        { note: 'Pull out the constant fraction:', latex: `\\frac{${b}}{${a}} \\cdot \\frac{d}{dx}\\left(${xPow}\\right)` },
        { note: 'Apply the power rule and simplify:', latex: answerLatex },
      ];
      break;
    }

    case 5: {
      // a / (b x^k)
      const a = randNonZero(rng, -6, 6);
      const b = randCoprime(rng, 1, 6, a);
      const k = rng.int(1, 3);
      const xPow = k === 1 ? 'x' : `x^{${k}}`;
      const bot = b === 1 ? xPow : `${b}${xPow}`;
      questionExpr = `(${a})/(${b}*x^${k})`;
      latex = `\\frac{${a}}{${bot}}`;
      const newNum = -a * k;
      const g = gcd(newNum, b);
      const rNum = newNum / g;
      const rDen = b / g;
      const newBotPow = k + 1;
      answerExpr = `(${rNum})/(${rDen}*x^${newBotPow})`;
      const denStr = rDen === 1 ? `x^{${newBotPow}}` : `${rDen}x^{${newBotPow}}`;
      answerLatex = rNum < 0 ? `-\\frac{${Math.abs(rNum)}}{${denStr}}` : `\\frac{${rNum}}{${denStr}}`;
      hint = `Rewrite as (${a}/${b}) x^(-${k}) before applying the power rule.`;
      steps = [
        { note: 'Rewrite with a negative index:', latex: `${formatReducedFracLatex(a, b)} x^{-${k}}` },
        { note: 'Differentiate using the power rule:', latex: `${formatReducedFracLatex(newNum, b)} x^{-${newBotPow}} = ${answerLatex}` },
      ];
      break;
    }

    case 6: {
      // x * sqrt(x)
      questionExpr = 'x*sqrt(x)';
      latex = 'x\\sqrt{x}';
      answerExpr = '(3/2)*sqrt(x)';
      answerLatex = '\\frac{3}{2}\\sqrt{x}';
      hint = 'Combine indices first: x · x^(1/2) = x^(3/2).';
      steps = [
        { note: 'Write as a single power of x:', latex: 'x\\sqrt{x} = x^{1} \\cdot x^{1/2} = x^{3/2}' },
        { note: 'Differentiate using the power rule:', latex: '\\frac{3}{2}x^{1/2} = \\frac{3}{2}\\sqrt{x}' },
      ];
      break;
    }

    case 7: {
      // (bx + a)^2
      const a = randNonZero(rng, -5, 5);
      const b = rng.int(1, 2);
      const inner = formatLinear(b, a);
      questionExpr = `(${b}*x + (${a}))^2`;
      latex = `(${inner})^{2}`;
      const c2 = b * b;
      const c1 = 2 * a * b;
      const c0 = a * a;
      answerExpr = `${2 * c2}*x + (${c1})`;
      answerLatex = formatLinear(2 * c2, c1);
      hint = 'Either expand the bracket first and differentiate term by term, or use the chain rule.';
      steps = [
        { note: 'Expand the squared bracket:', latex: `${c2 === 1 ? '' : c2}x^{2} ${c1 > 0 ? `+ ${c1}x` : `- ${Math.abs(c1)}x`} + ${c0}` },
        { note: 'Differentiate term by term:', latex: answerLatex },
      ];
      break;
    }

    case 8: {
      // Mixed polynomial + negative power (replaces duplicate Case 5 in original)
      const a = randNonZero(rng, -5, 5);
      const b = randNonZero(rng, -5, 5);
      const k = rng.int(2, 4);
      questionExpr = `${a}*x^${k} + (${b})/x`;
      latex = `${formatCoeff(a)}x^{${k}} ${b > 0 ? `+ \\frac{${b}}{x}` : `- \\frac{${Math.abs(b)}}{x}`}`;
      const d1 = a * k;
      const p1 = k - 1;
      const xTerm = p1 === 1 ? `${d1}x` : `${d1}x^{${p1}}`;
      answerExpr = `${d1}*x^${p1} - (${b})/(x^2)`;
      answerLatex = `${xTerm} ${-b > 0 ? `+ \\frac{${Math.abs(b)}}{x^{2}}` : `- \\frac{${Math.abs(b)}}{x^{2}}`}`;
      hint = 'Rewrite the fraction term using x⁻¹ and differentiate each term separately.';
      steps = [
        { note: 'Rewrite using negative indices:', latex: `${formatCoeff(a)}x^{${k}} ${b > 0 ? `+ ${b}x^{-1}` : `- ${Math.abs(b)}x^{-1}`}` },
        { note: 'Differentiate term by term:', latex: answerLatex },
      ];
      break;
    }

    /* ---------------------------- Level 2 (C3) ---------------------------- */
    case 20: {
      // e^(bx)
      const b = randNonZero(rng, -5, 5);
      const bxLatex = `${formatCoeff(b)}x`;
      questionExpr = `exp(${b}*x)`;
      latex = `e^{${bxLatex}}`;
      answerExpr = `${b}*exp(${b}*x)`;
      answerLatex = `${formatCoeff(b)}e^{${bxLatex}}`;
      hint = 'The derivative of e^(kx) is k e^(kx).';
      steps = [
        { note: 'Apply the chain rule to e^(kx):', latex: `\\frac{d}{dx}\\left(e^{${bxLatex}}\\right) = ${answerLatex}` },
      ];
      break;
    }

    case 21: {
      // (bx + a)^c
      const a = randNonZero(rng, -5, 5);
      const b = rng.int(2, 3);
      const c = rng.int(5, 10);
      const inner = formatLinear(b, a);
      questionExpr = `(${b}*x + (${a}))^${c}`;
      latex = `(${inner})^{${c}}`;
      answerExpr = `${b * c}*(${b}*x + (${a}))^${c - 1}`;
      answerLatex = `${b * c}(${inner})^{${c - 1}}`;
      hint = `Use the chain rule: multiply by the power (${c}), reduce the power by 1, and multiply by the inner derivative (${b}).`;
      steps = [
        { note: `Let u = ${inner}, so du/dx = ${b} and y = u^{${c}}:`, latex: `\\frac{dy}{dx} = ${c}(${inner})^{${c - 1}} \\cdot ${b} = ${answerLatex}` },
      ];
      break;
    }

    case 22: {
      // ln(ax)
      let a = randNonZero(rng, -5, 5);
      if (a === 1) a = 4;
      questionExpr = `ln(${a}*x)`;
      latex = `\\ln(${formatCoeff(a)}x)`;
      answerExpr = '1/x';
      answerLatex = '\\frac{1}{x}';
      hint = `Use the chain rule: d/dx[ln(kx)] = k / (kx) — notice the constant ${a} cancels!`;
      steps = [
        { note: 'Apply the chain rule to ln(u):', latex: `\\frac{${a}}{${a}x} = \\frac{1}{x}` },
      ];
      break;
    }

    case 23: {
      // f(linear) chain rule
      const a = randNonZero(rng, -5, 5);
      const b = randNonZero(rng, -5, 5);
      const inner = {
        expr: `${a}*x + (${b})`,
        latex: formatLinear(a, b),
        derivExpr: String(a),
        derivLatex: String(a),
      };
      const fn = pickFuncName(rng, true);
      const comp = applyFunc(fn, inner);
      questionExpr = comp.expr;
      latex = comp.latex;
      answerExpr = comp.derivExpr;
      answerLatex = comp.derivLatex;
      hint = `Use the chain rule with inner function u = ${inner.latex} (du/dx = ${a}).`;
      steps = [
        { note: `Set u = ${inner.latex}, so du/dx = ${a}:`, latex: `\\frac{dy}{dx} = \\frac{dy}{du} \\cdot \\frac{du}{dx} = ${answerLatex}` },
      ];
      break;
    }

    case 24: {
      // f(g(x)) chain rule (no exp as outer)
      let comp = null;
      for (let tries = 0; tries < 40; tries += 1) {
        const gFn = pickFuncName(rng, true);
        const fFn = pickFuncName(rng, false);
        const g = applyFunc(gFn, { expr: 'x', latex: 'x', derivExpr: '1', derivLatex: '1' });
        const candidate = applyFunc(fFn, g);
        if (findDomainSamplePoints(candidate.expr, candidate.derivExpr).length >= 4) {
          comp = { fFn, g, candidate };
          break;
        }
      }
      const { g, candidate } = comp;
      questionExpr = candidate.expr;
      latex = candidate.latex;
      answerExpr = candidate.derivExpr;
      answerLatex = candidate.derivLatex;
      hint = `Use the chain rule: differentiate the outer function keeping u = ${g.expr} fixed, then multiply by du/dx.`;
      steps = [
        { note: `Let u = ${g.latex}, so du/dx = ${g.derivLatex}:`, latex: `\\frac{dy}{dx} = ${answerLatex}` },
      ];
      break;
    }

    case 25: {
      // e^(f(x))
      const innerFn = pickFuncName(rng, false);
      const g = applyFunc(innerFn, { expr: 'x', latex: 'x', derivExpr: '1', derivLatex: '1' });
      const comp = applyFunc('exp', g);
      questionExpr = comp.expr;
      latex = comp.latex;
      answerExpr = comp.derivExpr;
      answerLatex = comp.derivLatex;
      hint = 'For y = e^{g(x)}, the derivative is g′(x) · e^{g(x)}.';
      steps = [
        { note: `Differentiate the exponent g(x) = ${g.latex}:`, latex: `g'(x) = ${g.derivLatex}` },
        { note: 'Multiply by the original exponential:', latex: answerLatex },
      ];
      break;
    }

    case 26: {
      // Product rule: f(x) * g(x)
      const fn1 = pickFuncName(rng, true);
      const fn2 = pickFuncName(rng, true);
      const u = applyFunc(fn1, { expr: 'x', latex: 'x', derivExpr: '1', derivLatex: '1' });
      const v = applyFunc(fn2, { expr: 'x', latex: 'x', derivExpr: '1', derivLatex: '1' });
      questionExpr = `(${u.expr})*(${v.expr})`;
      latex = `${u.latex}${v.latex}`;
      answerExpr = `(${u.derivExpr})*(${v.expr}) + (${u.expr})*(${v.derivExpr})`;
      answerLatex = `\\left(${u.derivLatex}\\right)${v.latex} + ${u.latex}\\left(${v.derivLatex}\\right)`;
      hint = 'Use the product rule: (uv)′ = u′v + uv′.';
      steps = [
        { note: 'Identify u, v and their derivatives u′, v′:', latex: `u' = ${u.derivLatex},\\quad v' = ${v.derivLatex}` },
        { note: 'Apply (uv)′ = u′v + uv′:', latex: answerLatex },
      ];
      break;
    }

    case 27: {
      // sin^2(x)
      questionExpr = '(sin(x))^2';
      latex = '\\sin^{2}(x)';
      answerExpr = '2*sin(x)*cos(x)';
      answerLatex = '2\\sin(x)\\cos(x)';
      hint = 'Write sin²(x) as (sin x)² and apply the chain rule (note: 2 sin(x) cos(x) = sin(2x) is also accepted).';
      steps = [
        { note: 'Apply the chain rule to (sin x)²:', latex: '2\\sin(x) \\cdot \\frac{d}{dx}(\\sin x) = 2\\sin(x)\\cos(x)' },
      ];
      break;
    }

    case 28: {
      // cos^2(x)
      questionExpr = '(cos(x))^2';
      latex = '\\cos^{2}(x)';
      answerExpr = '-2*sin(x)*cos(x)';
      answerLatex = '-2\\sin(x)\\cos(x)';
      hint = 'Write cos²(x) as (cos x)² and apply the chain rule (watch the minus sign from d/dx(cos x) = −sin x).';
      steps = [
        { note: 'Apply the chain rule to (cos x)²:', latex: '2\\cos(x) \\cdot (-\\sin x) = -2\\sin(x)\\cos(x)' },
      ];
      break;
    }

    case 29: {
      // 1 / f(x)
      const fn = pickFuncName(rng, true);
      const f = applyFunc(fn, { expr: 'x', latex: 'x', derivExpr: '1', derivLatex: '1' });
      questionExpr = `1/(${f.expr})`;
      latex = `\\frac{1}{${f.latex}}`;
      answerExpr = `-(${f.derivExpr})/((${f.expr})^2)`;
      answerLatex = `-\\frac{${f.derivLatex}}{\\left(${f.latex}\\right)^{2}}`;
      hint = 'Write 1/f(x) as [f(x)]⁻¹ and use the chain rule (or quotient rule): −f′(x) / [f(x)]².';
      steps = [
        { note: 'Apply d/dx[1/f(x)] = −f′(x) / [f(x)]²:', latex: answerLatex },
      ];
      break;
    }

    /* ---------------------------- Challenge (99) -------------------------- */
    case 99:
    default: {
      // Triple chain rule f(g(h(x))) with at most one exp
      let comp = null;
      for (let tries = 0; tries < 60; tries += 1) {
        const expSlot = rng.int(1, 3);
        const hFn = pickFuncName(rng, expSlot === 1);
        const gFn = pickFuncName(rng, expSlot === 2);
        const fFn = pickFuncName(rng, expSlot === 3);
        const h = applyFunc(hFn, { expr: 'x', latex: 'x', derivExpr: '1', derivLatex: '1' });
        const g = applyFunc(gFn, h);
        const f = applyFunc(fFn, g);
        if (findDomainSamplePoints(f.expr, f.derivExpr).length >= 4) {
          comp = { h, g, f };
          break;
        }
      }
      const { h, g, f } = comp;
      questionExpr = f.expr;
      latex = f.latex;
      answerExpr = f.derivExpr;
      answerLatex = f.derivLatex;
      hint = 'Apply the chain rule twice from the outside in: f′(g(h(x))) · g′(h(x)) · h′(x).';
      steps = [
        { note: 'Differentiate layer by layer from innermost to outermost:', latex: `h'(x) = ${h.derivLatex}` },
        { note: 'Middle layer derivative:', latex: `\\frac{d}{dx}\\left(${g.latex}\\right) = ${g.derivLatex}` },
        { note: 'Full triple chain rule derivative:', latex: answerLatex },
      ];
      break;
    }
  }

  const samplePoints = findDomainSamplePoints(questionExpr, answerExpr);

  return {
    caseId,
    level: lvl,
    questionExpr,
    latex,
    answerExpr,
    answerLatex,
    samplePoints,
    hint,
    steps,
  };
}

/**
 * Grade a student's derivative expression against the exact symbolic derivative.
 *
 * @param {string} rawInput
 * @param {ReturnType<typeof generateDifferentiateQuestion>} question
 */
export function checkDifferentiateAnswer(rawInput, question) {
  const raw = String(rawInput ?? '').trim();
  if (!raw) {
    return { valid: false, correct: false, message: 'Please enter the derivative.' };
  }

  const normalized = normalizeMathInput(raw);
  try {
    parseExpression(normalized);
  } catch {
    return {
      valid: false,
      correct: false,
      message: 'Could not read that expression — check your brackets, powers, and function names (sin, cos, ln, exp).',
    };
  }

  const equivalent = areExpressionsEquivalent(normalized, question.answerExpr, {
    variables: ['x'],
    tolerance: 1e-5,
    samplePoints: question.samplePoints.length > 0 ? question.samplePoints : undefined,
  });

  if (!equivalent) {
    return {
      valid: true,
      correct: false,
      message: 'Not quite — check your signs, indices, or chain/product rule factors and try again.',
    };
  }

  return {
    valid: true,
    correct: true,
    message: 'Correct! Exact derivative verified.',
  };
}
