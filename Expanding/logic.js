/**
 * Pure question generation, exact polynomial expansion, and answer checking
 * for the Expanding Brackets mathlet (`Expanding/`).
 *
 * Covers all 20 cases across 4 progressive levels:
 *   Level 0 (Year 7):  cases 1–8
 *   Level 1 (KS3):     cases 1–13
 *   Level 2 (GCSE):    cases 1–17
 *   Level 3 (A Level): cases 4–20
 */

import { areExpressionsEquivalent, normalizeMathInput, parseExpression } from '../lib/math-eval.js';

export const LEVEL_LABELS = Object.freeze({
  0: 'Year 7',
  1: 'KS3',
  2: 'GCSE',
  3: 'A Level',
});

/* -------------------------------------------------------------------------- */
/* Exact bivariate polynomial arithmetic (x^px * y^py -> integer coefficient) */
/* -------------------------------------------------------------------------- */

/** @typedef {Map<string, number>} Poly */

function polyKey(px, py) {
  return `${px},${py}`;
}

function parseKey(key) {
  const [px, py] = key.split(',').map(Number);
  return { px, py };
}

/** @returns {Poly} */
function polyFromTerms(terms) {
  const map = new Map();
  for (const [px, py, coeff] of terms) {
    if (!coeff) continue;
    const k = polyKey(px, py);
    const next = (map.get(k) ?? 0) + coeff;
    if (next === 0) map.delete(k);
    else map.set(k, next);
  }
  return map;
}

function polyConst(c) {
  return polyFromTerms([[0, 0, c]]);
}

function polyVar(px, py, coeff = 1) {
  return polyFromTerms([[px, py, coeff]]);
}

function polyAdd(a, b) {
  const out = new Map(a);
  for (const [k, c] of b) {
    const next = (out.get(k) ?? 0) + c;
    if (next === 0) out.delete(k);
    else out.set(k, next);
  }
  return out;
}

function polySub(a, b) {
  const out = new Map(a);
  for (const [k, c] of b) {
    const next = (out.get(k) ?? 0) - c;
    if (next === 0) out.delete(k);
    else out.set(k, next);
  }
  return out;
}

function polyMul(a, b) {
  const out = new Map();
  for (const [ka, ca] of a) {
    const { px: ax, py: ay } = parseKey(ka);
    for (const [kb, cb] of b) {
      const { px: bx, py: by } = parseKey(kb);
      const k = polyKey(ax + bx, ay + by);
      const next = (out.get(k) ?? 0) + ca * cb;
      if (next === 0) out.delete(k);
      else out.set(k, next);
    }
  }
  return out;
}

function polyPow(base, exp) {
  let acc = polyConst(1);
  for (let i = 0; i < exp; i += 1) {
    acc = polyMul(acc, base);
  }
  return acc;
}

/**
 * Sort polynomial terms in descending total degree, then descending x power.
 * @param {Poly} poly
 */
function sortedTerms(poly) {
  const list = [];
  for (const [k, coeff] of poly) {
    if (coeff === 0) continue;
    const { px, py } = parseKey(k);
    list.push({ px, py, coeff });
  }
  list.sort((u, v) => {
    const degDiff = v.px + v.py - (u.px + u.py);
    if (degDiff !== 0) return degDiff;
    if (v.px !== u.px) return v.px - u.px;
    return v.py - u.py;
  });
  return list;
}

function formatMonomial(px, py, coeff, { latex = false } = {}) {
  const abs = Math.abs(coeff);
  const hasVars = px > 0 || py > 0;
  let vars = '';
  if (px === 1) vars += 'x';
  else if (px > 1) vars += latex ? `x^{${px}}` : `x^${px}`;
  if (py === 1) vars += 'y';
  else if (py > 1) vars += latex ? `y^{${py}}` : `y^${py}`;
  if (!hasVars) return String(abs);
  return abs === 1 ? vars : `${abs}${vars}`;
}

function formatPoly(poly, { latex = false } = {}) {
  const terms = sortedTerms(poly);
  if (terms.length === 0) return '0';
  return terms
    .map((t, idx) => {
      const body = formatMonomial(t.px, t.py, t.coeff, { latex });
      if (idx === 0) return t.coeff < 0 ? `-${body}` : body;
      return t.coeff < 0 ? ` - ${body}` : ` + ${body}`;
    })
    .join('');
}

/* -------------------------------------------------------------------------- */
/* Random helpers matching original mathlets.co.uk/Expanding                  */
/* -------------------------------------------------------------------------- */

function randNonZero(rng, min, max) {
  let n = 0;
  while (n === 0) n = rng.int(min, max);
  return n;
}

function signedConst(n) {
  return n >= 0 ? `+ ${n}` : `- ${Math.abs(n)}`;
}

function leadCoeff(n) {
  if (n === 1) return '';
  if (n === -1) return '-';
  return String(n);
}

function midCoeff(n) {
  if (n === 1) return '+ ';
  if (n === -1) return '- ';
  return n > 0 ? `+ ${n}` : `- ${Math.abs(n)}`;
}

function makeLinear(rng, min, max) {
  if (rng.next() < 0.5) {
    const a = randNonZero(rng, min, max);
    const b = randNonZero(rng, min, max);
    return {
      latex: `(${leadCoeff(a)}x ${signedConst(b)})`,
      poly: polyFromTerms([
        [1, 0, a],
        [0, 0, b],
      ]),
    };
  }
  const a = randNonZero(rng, min, max);
  const b = rng.int(2, Math.max(2, max));
  return {
    latex: `(${a} - ${b}x)`,
    poly: polyFromTerms([
      [0, 0, a],
      [1, 0, -b],
    ]),
  };
}

function makeXYTerm(rng, minExp, maxExp) {
  const coeff = randNonZero(rng, -5, 5);
  const px = rng.int(minExp, maxExp);
  const py = rng.int(minExp, maxExp);
  return { coeff, px, py, poly: polyVar(px, py, coeff) };
}

function formatXYTerm(term, isFirst) {
  const body = formatMonomial(term.px, term.py, term.coeff, { latex: true });
  if (isFirst) return term.coeff < 0 ? `-${body}` : body;
  return term.coeff < 0 ? `- ${body}` : `+ ${body}`;
}

/* -------------------------------------------------------------------------- */
/* Question generator                                                         */
/* -------------------------------------------------------------------------- */

/**
 * Generate a deterministic Expanding Brackets question.
 *
 * @param {import('../lib/random.js').SeededRandom} rng
 * @param {string | number} [level='0']
 */
export function generateExpandQuestion(rng, level = '0') {
  const lvl = Number.parseInt(String(level), 10) || 0;
  let caseId;
  if (lvl <= 0) caseId = rng.int(1, 8);
  else if (lvl === 1) caseId = rng.int(1, 13);
  else if (lvl === 2) caseId = rng.int(1, 17);
  else caseId = rng.int(4, 20);

  return buildExpandCase(rng, caseId, lvl);
}

/**
 * Build a specific Expanding case (1..20), exported for deterministic testing.
 */
export function buildExpandCase(rng, caseId, lvl = 0) {
  let latex = '';
  let poly = polyConst(0);
  let hint = 'Multiply every term inside the brackets by the factor outside, then collect like terms.';
  let intermediateLatex = null;
  let variables = ['x'];

  switch (caseId) {
    case 1: {
      // a(x + b)
      const a = randNonZero(rng, -5, 5);
      const b = randNonZero(rng, -5, 5);
      latex = `${a}(x ${signedConst(b)})`;
      poly = polyMul(polyConst(a), polyFromTerms([[1, 0, 1], [0, 0, b]]));
      hint = `Multiply both x and ${b} by ${a}. Watch the signs carefully.`;
      break;
    }

    case 2: {
      // ax(x + b)
      const a = randNonZero(rng, -5, 5);
      const b = randNonZero(rng, -5, 5);
      latex = `${leadCoeff(a)}x(x ${signedConst(b)})`;
      poly = polyMul(polyVar(1, 0, a), polyFromTerms([[1, 0, 1], [0, 0, b]]));
      hint = `Remember that x × x = x². Multiply both terms inside the bracket by ${leadCoeff(a)}x.`;
      break;
    }

    case 3: {
      // ax(bx^2 + cx + d)
      const a = randNonZero(rng, -5, 5);
      const b = randNonZero(rng, -5, 5);
      const c = randNonZero(rng, -5, 5);
      const d = randNonZero(rng, -5, 5);
      latex = `${leadCoeff(a)}x(${leadCoeff(b)}x^{2} ${midCoeff(c)}x ${signedConst(d)})`;
      poly = polyMul(
        polyVar(1, 0, a),
        polyFromTerms([
          [2, 0, b],
          [1, 0, c],
          [0, 0, d],
        ]),
      );
      hint = `Multiply each of the three terms inside the bracket by ${leadCoeff(a)}x, adding indices on x.`;
      break;
    }

    case 4: {
      // c + a(x + b)
      const a = randNonZero(rng, -5, 5);
      const b = randNonZero(rng, -5, 5);
      const c = randNonZero(rng, -5, 5);
      latex = `${c} ${midCoeff(a)}(x ${signedConst(b)})`;
      const expandedBracket = polyMul(polyConst(a), polyFromTerms([[1, 0, 1], [0, 0, b]]));
      poly = polyAdd(polyConst(c), expandedBracket);
      intermediateLatex = `${c} ${expandedBracket.get('1,0') >= 0 ? '+' : ''} ${formatPoly(expandedBracket, { latex: true })}`;
      hint = 'Expand the bracket first (do not add the outside numbers before multiplying), then collect constants.';
      break;
    }

    case 5: {
      // c - (x + b)
      const b = randNonZero(rng, -5, 5);
      const c = randNonZero(rng, -5, 5);
      latex = `${c} - (x ${signedConst(b)})`;
      poly = polySub(polyConst(c), polyFromTerms([[1, 0, 1], [0, 0, b]]));
      intermediateLatex = `${c} - x ${signedConst(-b)}`;
      hint = 'The minus sign in front of the bracket multiplies every term inside by −1.';
      break;
    }

    case 6: {
      // cx + ax(x + b)
      const a = randNonZero(rng, -5, 5);
      const b = randNonZero(rng, -5, 5);
      const c = randNonZero(rng, -5, 5);
      latex = `${leadCoeff(c)}x ${midCoeff(a)}x(x ${signedConst(b)})`;
      const expanded = polyMul(polyVar(1, 0, a), polyFromTerms([[1, 0, 1], [0, 0, b]]));
      poly = polyAdd(polyVar(1, 0, c), expanded);
      hint = 'Expand the bracket first, then collect the x terms together.';
      break;
    }

    case 7: {
      // c*(linear1) + b*(linear2)
      const c = randNonZero(rng, -5, 5);
      const b = randNonZero(rng, -5, 5);
      const lin1 = makeLinear(rng, -5, 5);
      const lin2 = makeLinear(rng, -5, 5);
      latex = `${c}${lin1.latex} ${b > 0 ? '+' : '-'} ${Math.abs(b)}${lin2.latex}`;
      const p1 = polyMul(polyConst(c), lin1.poly);
      const p2 = polyMul(polyConst(b), lin2.poly);
      poly = polyAdd(p1, p2);
      const s2 = formatPoly(p2, { latex: true });
      intermediateLatex = `${formatPoly(p1, { latex: true })} ${s2.startsWith('-') ? s2 : `+ ${s2}`}`;
      hint = 'Expand both brackets separately, watching any minus sign in front of the second bracket, then collect like terms.';
      break;
    }

    case 8: {
      // (1/2)(a + bx) with even a, b
      const halfA = randNonZero(rng, -10, 8);
      const halfB = randNonZero(rng, -10, 8);
      const a = 2 * halfA;
      const b = 2 * halfB;
      latex = `\\frac{1}{2}\\left(${a} ${midCoeff(b)}x\\right)`;
      poly = polyFromTerms([
        [0, 0, halfA],
        [1, 0, halfB],
      ]);
      hint = 'Multiply each term inside the brackets by 1/2 (divide each coefficient by 2).';
      break;
    }

    case 9: {
      // (x - 1)^2
      latex = '(x - 1)^{2}';
      poly = polyPow(polyFromTerms([[1, 0, 1], [0, 0, -1]]), 2);
      intermediateLatex = '(x - 1)(x - 1) = x^{2} - x - x + 1';
      hint = 'Write (x − 1)² as (x − 1)(x − 1) — do not forget the middle term!';
      break;
    }

    case 10: {
      // (x + 1)(x - 1)
      latex = '(x + 1)(x - 1)';
      poly = polyMul(
        polyFromTerms([[1, 0, 1], [0, 0, 1]]),
        polyFromTerms([[1, 0, 1], [0, 0, -1]]),
      );
      intermediateLatex = 'x^{2} - x + x - 1';
      hint = 'Difference of two squares: the +x and −x terms cancel out.';
      break;
    }

    case 11: {
      // (x + a)(x + b)
      const a = randNonZero(rng, -9, 9);
      const b = randNonZero(rng, -9, 9);
      latex = `(x ${signedConst(a)})(x ${signedConst(b)})`;
      poly = polyMul(
        polyFromTerms([[1, 0, 1], [0, 0, a]]),
        polyFromTerms([[1, 0, 1], [0, 0, b]]),
      );
      intermediateLatex = `x^{2} ${midCoeff(b)}x ${midCoeff(a)}x ${signedConst(a * b)}`;
      hint = 'Use FOIL (First, Outer, Inner, Last) and combine the two x terms.';
      break;
    }

    case 12: {
      // (x + a)(x - a)
      const a = rng.int(1, 9);
      latex = `(x + ${a})(x - ${a})`;
      poly = polyMul(
        polyFromTerms([[1, 0, 1], [0, 0, a]]),
        polyFromTerms([[1, 0, 1], [0, 0, -a]]),
      );
      intermediateLatex = `x^{2} - ${a}x + ${a}x - ${a * a}`;
      hint = 'Notice (x + a)(x − a) = x² − a².';
      break;
    }

    case 13: {
      // (x + 1)^2
      latex = '(x + 1)^{2}';
      poly = polyPow(polyFromTerms([[1, 0, 1], [0, 0, 1]]), 2);
      intermediateLatex = '(x + 1)(x + 1) = x^{2} + x + x + 1';
      hint = 'Write (x + 1)² as (x + 1)(x + 1) and include the middle 2x term.';
      break;
    }

    case 14: {
      // Bivariate: t0 * (t1 + t2 + t3)
      const t0 = makeXYTerm(rng, 1, 1);
      const t1 = makeXYTerm(rng, 2, 4);
      const t2 = makeXYTerm(rng, 1, 3);
      const t3 = makeXYTerm(rng, 1, 1);
      latex = `${formatXYTerm(t0, true)}(${formatXYTerm(t1, true)} ${formatXYTerm(t2, false)} ${formatXYTerm(t3, false)})`;
      poly = polyMul(t0.poly, polyAdd(polyAdd(t1.poly, t2.poly), t3.poly));
      variables = ['x', 'y'];
      hint = 'Multiply the coefficients and add the powers of x and y separately for each term, then collect any like terms.';
      break;
    }

    case 15: {
      // (x + y)^2
      latex = '(x + y)^{2}';
      poly = polyPow(polyFromTerms([[1, 0, 1], [0, 1, 1]]), 2);
      intermediateLatex = '(x + y)(x + y) = x^{2} + xy + yx + y^{2}';
      variables = ['x', 'y'];
      hint = 'Expand (x + y)(x + y) — remember xy + yx = 2xy.';
      break;
    }

    case 16: {
      // c - (x + a)(x + b)
      const a = randNonZero(rng, -9, 9);
      const b = randNonZero(rng, -9, 9);
      const c = randNonZero(rng, -9, 9);
      latex = `${c} - (x ${signedConst(a)})(x ${signedConst(b)})`;
      const prod = polyMul(
        polyFromTerms([[1, 0, 1], [0, 0, a]]),
        polyFromTerms([[1, 0, 1], [0, 0, b]]),
      );
      poly = polySub(polyConst(c), prod);
      intermediateLatex = `${c} - (${formatPoly(prod, { latex: true })})`;
      hint = 'Expand the double brackets inside parentheses first, then subtract every term from the leading constant.';
      break;
    }

    case 17: {
      // a - (b - (c - x))
      const a = rng.int(1, 9);
      const b = rng.int(1, 9);
      const c = rng.int(1, 9);
      latex = `${a} - (${b} - (${c} - x))`;
      const inner = polySub(polyConst(b), polyFromTerms([[0, 0, c], [1, 0, -1]]));
      poly = polySub(polyConst(a), inner);
      intermediateLatex = `${a} - (${formatPoly(inner, { latex: true })})`;
      hint = 'Work from the innermost bracket outwards, flipping signs each time you remove a minus bracket.';
      break;
    }

    case 18: {
      // a - (b - (c - (d - x)))
      const a = rng.int(1, 9);
      const b = rng.int(1, 9);
      const c = rng.int(1, 9);
      const d = rng.int(1, 9);
      latex = `${a} - (${b} - (${c} - (${d} - x)))`;
      const step1 = polySub(polyConst(c), polyFromTerms([[0, 0, d], [1, 0, -1]]));
      const step2 = polySub(polyConst(b), step1);
      poly = polySub(polyConst(a), step2);
      intermediateLatex = `${a} - (${b} - (${formatPoly(step1, { latex: true })})) = ${a} - (${formatPoly(step2, { latex: true })})`;
      hint = 'Remove one bracket at a time starting from the innermost (d − x), tracking sign flips carefully.';
      break;
    }

    case 19: {
      // (x - a)^3
      const a = rng.int(1, 5);
      latex = `(x - ${a})^{3}`;
      const lin = polyFromTerms([[1, 0, 1], [0, 0, -a]]);
      const sq = polyPow(lin, 2);
      poly = polyMul(lin, sq);
      intermediateLatex = `(x - ${a})(${formatPoly(sq, { latex: true })})`;
      hint = `First expand (x − ${a})², then multiply the result by (x − ${a}) (or use binomial expansion).`;
      break;
    }

    case 20:
    default: {
      // (x - a)(x^2 - bx + c)
      const a = rng.int(1, 5);
      const b = rng.int(1, 9);
      const c = rng.int(1, 9);
      latex = `(x - ${a})(x^{2} - ${b}x + ${c})`;
      const p1 = polyFromTerms([[1, 0, 1], [0, 0, -a]]);
      const p2 = polyFromTerms([[2, 0, 1], [1, 0, -b], [0, 0, c]]);
      poly = polyMul(p1, p2);
      const part1 = formatPoly(polyMul(polyVar(1, 0, 1), p2), { latex: true });
      const part2 = formatPoly(polyMul(polyConst(-a), p2), { latex: true });
      intermediateLatex = `${part1} ${part2.startsWith('-') ? part2 : `+ ${part2}`}`;
      hint = 'Multiply the entire quadratic by x, then multiply it by −a, and collect like powers of x.';
      break;
    }
  }

  const answerLatex = formatPoly(poly, { latex: true });
  const answerExpr = formatPoly(poly, { latex: false });
  const termCount = Math.max(1, sortedTerms(poly).length);

  const steps = [{ note: 'Start with the expression:', latex }];
  if (intermediateLatex) {
    steps.push({ note: 'Expand the brackets:', latex: intermediateLatex });
  }
  steps.push({ note: 'Collect like terms for the fully expanded form:', latex: answerLatex });

  return {
    caseId,
    level: lvl,
    latex,
    answerLatex,
    answerExpr,
    termCount,
    variables,
    hint,
    steps,
  };
}

/**
 * Count top-level additive terms in a parsed AST.
 */
function countAdditiveTerms(node) {
  if (!node) return 0;
  if (node.type === 'binary' && (node.op === '+' || node.op === '-')) {
    return countAdditiveTerms(node.left) + countAdditiveTerms(node.right);
  }
  return 1;
}

/**
 * Check a user's expanded expression against the generated question.
 *
 * @param {string} rawInput
 * @param {ReturnType<typeof generateExpandQuestion>} question
 */
export function checkExpandAnswer(rawInput, question) {
  const raw = String(rawInput ?? '').trim();
  if (!raw) {
    return { valid: false, correct: false, message: 'Please enter the expanded expression.' };
  }

  // Strip LaTeX sizing commands, then reject real parentheses/brackets (keep LaTeX {} braces)
  const strippedLatex = raw.replace(/\\left/g, '').replace(/\\right/g, '');
  if (/[()[\]]/.test(strippedLatex)) {
    return {
      valid: true,
      correct: false,
      message: 'No brackets allowed — expand all brackets completely.',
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
      message: 'Could not read that expression — check your powers and signs.',
    };
  }

  const equivalent = areExpressionsEquivalent(normalized, question.answerExpr, {
    variables: question.variables,
  });

  if (!equivalent) {
    return {
      valid: true,
      correct: false,
      message: 'Not quite — check your signs and multiply every term inside each bracket.',
    };
  }

  // Ensure like terms have been collected
  const userTerms = countAdditiveTerms(ast);
  if (userTerms > question.termCount) {
    return {
      valid: true,
      correct: false,
      message: 'Algebraically equivalent, but please collect all like terms to finish simplifying.',
    };
  }

  return {
    valid: true,
    correct: true,
    message: 'Correct! Every bracket is fully expanded and simplified.',
  };
}
