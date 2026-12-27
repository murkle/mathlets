/**
 * Pure question generation, exact fraction arithmetic, and single-fraction grading
 * for Fractions (`Fractions/`) and Algebraic Fractions (`AlgebraicFractions/`).
 *
 * Level 0 (Numeric Fractions):   cases 0–8 (including all 21 decimal-to-fraction items)
 * Level 1 (Algebraic Fractions): cases 100–105 (fixes original Case 101 missing x^2 bug)
 */

import {
  areExpressionsEquivalent,
  areNumbersEqual,
  normalizeMathInput,
  parseExpression,
} from '../lib/math-eval.js';

export const LEVEL_LABELS = Object.freeze({
  0: 'Level 1 (Numeric Fractions)',
  1: 'Level 2 (Algebraic Fractions)',
});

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

function lcm(a, b) {
  return Math.abs(a * b) / gcd(a, b);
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

function reduceFrac(num, den) {
  if (den < 0) {
    num = -num;
    den = -den;
  }
  if (num === 0) return { num: 0, den: 1 };
  const g = gcd(num, den);
  return { num: num / g, den: den / g };
}

function addFrac(a, b) {
  return reduceFrac(a.num * b.den + b.num * a.den, a.den * b.den);
}

function subFrac(a, b) {
  return reduceFrac(a.num * b.den - b.num * a.den, a.den * b.den);
}

function mulFrac(a, b) {
  return reduceFrac(a.num * b.num, a.den * b.den);
}

function divFrac(a, b) {
  return reduceFrac(a.num * b.den, a.den * b.num);
}

function formatFracLatex(f) {
  if (f.den === 1) return String(f.num);
  if (f.num < 0) return `-\\frac{${Math.abs(f.num)}}{${f.den}}`;
  return `\\frac{${f.num}}{${f.den}}`;
}

function formatFracExpr(f) {
  if (f.den === 1) return String(f.num);
  return `${f.num}/${f.den}`;
}

function formatLinearX(a, b) {
  const parts = [];
  if (a !== 0) {
    if (a === 1) parts.push('x');
    else if (a === -1) parts.push('-x');
    else parts.push(`${a}x`);
  }
  if (b !== 0) {
    if (parts.length === 0) parts.push(String(b));
    else parts.push(b > 0 ? ` + ${b}` : ` - ${Math.abs(b)}`);
  }
  return parts.length > 0 ? parts.join('') : '0';
}

const DECIMAL_FRACTIONS = Object.freeze([
  { display: '0.333333333\\dot{3}', num: 1, den: 3, hint: 'Recognise 0.333… as one third.' },
  { display: '0.1666666\\dot{6}', num: 1, den: 6, hint: 'Half of 0.333… (1/3) is 1/6.' },
  { display: '0.444444\\dot{4}', num: 4, den: 9, hint: '0.111… = 1/9, so 0.444… = 4/9.' },
  { display: '0.5555555\\dot{5}', num: 5, den: 9, hint: '0.111… = 1/9, so 0.555… = 5/9.' },
  { display: '0.6666666666\\dot{6}', num: 2, den: 3, hint: '0.666… = 6/9 = 2/3.' },
  { display: '0.7777777\\dot{7}', num: 7, den: 9, hint: '0.111… = 1/9, so 0.777… = 7/9.' },
  { display: '0.88888888\\dot{8}', num: 8, den: 9, hint: '0.111… = 1/9, so 0.888… = 8/9.' },
  { display: '0.25', num: 1, den: 4, hint: '0.25 = 25/100 = 1/4.' },
  { display: '0.2', num: 1, den: 5, hint: '0.2 = 2/10 = 1/5.' },
  { display: '0.3', num: 3, den: 10, hint: 'Three tenths is 3/10.' },
  { display: '0.4', num: 2, den: 5, hint: '0.4 = 4/10 = 2/5.' },
  { display: '0.5', num: 1, den: 2, hint: '0.5 = 5/10 = 1/2.' },
  { display: '0.6', num: 3, den: 5, hint: '0.6 = 6/10 = 3/5.' },
  { display: '0.7', num: 7, den: 10, hint: 'Seven tenths is 7/10.' },
  { display: '0.8', num: 4, den: 5, hint: '0.8 = 8/10 = 4/5.' },
  { display: '0.9', num: 9, den: 10, hint: 'Nine tenths is 9/10.' },
  { display: '0.05', num: 1, den: 20, hint: '0.05 = 5/100 = 1/20.' },
  { display: '0.01', num: 1, den: 100, hint: 'One hundredth is 1/100.' },
  { display: '0.001', num: 1, den: 1000, hint: 'One thousandth is 1/1000.' },
  { display: '0.83333333\\dot{3}', num: 5, den: 6, hint: 'Notice 1 − 0.1666… = 1 − 1/6 = 5/6.' },
  { display: '0.75', num: 3, den: 4, hint: '0.75 = 75/100 = 3/4.' },
]);

/**
 * Generate a deterministic Fractions / Algebraic Fractions question.
 *
 * @param {import('../lib/random.js').SeededRandom} rng
 * @param {string | number} [level='0']
 */
export function generateFractionQuestion(rng, level = '0') {
  const lvl = Number.parseInt(String(level), 10) || 0;
  const caseId = lvl <= 0 ? rng.int(0, 8) : rng.int(100, 105);
  return buildFractionCase(rng, caseId, lvl);
}

/**
 * Build a specific Fractions case (0..8 numeric, 100..105 algebraic).
 */
export function buildFractionCase(rng, caseId, lvl = 0) {
  const isAlgebraic = caseId >= 100;

  if (!isAlgebraic) {
    return buildNumericCase(rng, caseId, lvl);
  }
  return buildAlgebraicCase(rng, caseId, lvl);
}

function buildNumericCase(rng, caseId, lvl) {
  let latex = '';
  let ans = { num: 0, den: 1 };
  let hint = '';
  let steps = [];

  switch (caseId) {
    case 0: {
      // Same denominator
      const den = rng.int(2, 20);
      const num1 = randCoprime(rng, 1, 10, den);
      const num2 = randCoprime(rng, 1, 10, den);
      const neg1 = rng.next() < 0.5;
      const isAdd = rng.next() < 0.5;
      const a = { num: neg1 ? -num1 : num1, den };
      const b = { num: num2, den };
      ans = isAdd ? addFrac(a, b) : subFrac(a, b);
      latex = `${neg1 ? '-' : ''}\\frac{${num1}}{${den}} ${isAdd ? '+' : '-'} \\frac{${num2}}{${den}}`;
      hint = `Both fractions already share denominator ${den} — combine the numerators directly.`;
      const combinedNum = isAdd ? a.num + b.num : a.num - b.num;
      steps = [
        { note: `Combine numerators over denominator ${den}:`, latex: `\\frac{${a.num} ${isAdd ? '+' : '-'} ${num2}}{${den}} = \\frac{${combinedNum}}{${den}}` },
        { note: 'Simplify to lowest terms:', latex: formatFracLatex(ans) },
      ];
      break;
    }

    case 1: {
      // Coprime denominators
      const den1 = rng.int(2, 11);
      const den2 = randCoprime(rng, 2, 11, den1);
      const num1 = randCoprime(rng, 1, 10, den1);
      const num2 = randCoprime(rng, 1, 10, den2);
      const neg1 = rng.next() < 0.5;
      const isAdd = rng.next() < 0.5;
      const a = { num: neg1 ? -num1 : num1, den: den1 };
      const b = { num: num2, den: den2 };
      ans = isAdd ? addFrac(a, b) : subFrac(a, b);
      const common = den1 * den2;
      latex = `${neg1 ? '-' : ''}\\frac{${num1}}{${den1}} ${isAdd ? '+' : '-'} \\frac{${num2}}{${den2}}`;
      hint = `Lowest common denominator is ${den1} × ${den2} = ${common}.`;
      steps = [
        {
          note: `Rewrite over the common denominator ${common}:`,
          latex: `\\frac{${a.num * den2}}{${common}} ${isAdd ? '+' : '-'} \\frac{${num2 * den1}}{${common}}`,
        },
        { note: 'Combine and simplify:', latex: formatFracLatex(ans) },
      ];
      break;
    }

    case 2: {
      // Denominators with common factor
      const factor = rng.int(2, 5);
      const base1 = rng.int(2, 5);
      const base2 = randCoprime(rng, 2, 5, base1);
      const den1 = base1 * factor;
      const den2 = base2 * factor;
      const num1 = randCoprime(rng, 1, 10, den1);
      const num2 = randCoprime(rng, 1, 10, den2);
      const neg1 = rng.next() < 0.5;
      const isAdd = rng.next() < 0.5;
      const a = { num: neg1 ? -num1 : num1, den: den1 };
      const b = { num: num2, den: den2 };
      ans = isAdd ? addFrac(a, b) : subFrac(a, b);
      const common = lcm(den1, den2);
      latex = `${neg1 ? '-' : ''}\\frac{${num1}}{${den1}} ${isAdd ? '+' : '-'} \\frac{${num2}}{${den2}}`;
      hint = `Lowest common denominator is ${common}.`;
      steps = [
        {
          note: `Convert both fractions to denominator ${common}:`,
          latex: `\\frac{${a.num * (common / den1)}}{${common}} ${isAdd ? '+' : '-'} \\frac{${num2 * (common / den2)}}{${common}}`,
        },
        { note: 'Combine and simplify:', latex: formatFracLatex(ans) },
      ];
      break;
    }

    case 3: {
      // One denominator is a multiple of the other
      const den1 = rng.int(2, 11);
      const mult = rng.int(2, 5);
      const den2 = den1 * mult;
      const num1 = randCoprime(rng, 1, 10, den1);
      const num2 = randCoprime(rng, 1, 10, den2);
      const neg1 = rng.next() < 0.5;
      const isAdd = rng.next() < 0.5;
      const swapOrder = rng.next() < 0.5;
      const f1 = swapOrder ? { num: num2, den: den2 } : { num: num1, den: den1 };
      const f2 = swapOrder ? { num: num1, den: den1 } : { num: num2, den: den2 };
      const a = { num: neg1 ? -f1.num : f1.num, den: f1.den };
      ans = isAdd ? addFrac(a, f2) : subFrac(a, f2);
      latex = `${neg1 ? '-' : ''}\\frac{${f1.num}}{${f1.den}} ${isAdd ? '+' : '-'} \\frac{${f2.num}}{${f2.den}}`;
      hint = `Lowest common denominator is ${den2}.`;
      steps = [
        {
          note: `Rewrite both fractions over denominator ${den2}:`,
          latex: `\\frac{${a.num * (den2 / a.den)}}{${den2}} ${isAdd ? '+' : '-'} \\frac{${f2.num * (den2 / f2.den)}}{${den2}}`,
        },
        { note: 'Combine and simplify:', latex: formatFracLatex(ans) },
      ];
      break;
    }

    case 4: {
      // Multiply
      const den1 = rng.int(2, 11);
      const den2 = randCoprime(rng, 2, 11, den1);
      const num1 = randCoprime(rng, 1, 10, den1);
      const num2 = randCoprime(rng, 1, 10, den2);
      ans = mulFrac({ num: num1, den: den1 }, { num: num2, den: den2 });
      latex = `\\frac{${num1}}{${den1}} \\times \\frac{${num2}}{${den2}}`;
      hint = 'Multiply the numerators together and multiply the denominators together, then cancel any common factors.';
      steps = [
        { note: 'Multiply numerators and denominators:', latex: `\\frac{${num1} \\times ${num2}}{${den1} \\times ${den2}} = \\frac{${num1 * num2}}{${den1 * den2}}` },
        { note: 'Simplify to lowest terms:', latex: formatFracLatex(ans) },
      ];
      break;
    }

    case 5: {
      // Square
      const den1 = rng.int(2, 11);
      const num1 = randCoprime(rng, 1, 10, den1);
      ans = reduceFrac(num1 * num1, den1 * den1);
      latex = `\\left(\\frac{${num1}}{${den1}}\\right)^{2}`;
      hint = 'Square the numerator and square the denominator.';
      steps = [
        { note: 'Square both top and bottom:', latex: `\\frac{${num1}^{2}}{${den1}^{2}} = ${formatFracLatex(ans)}` },
      ];
      break;
    }

    case 6: {
      // Divide
      const den1 = rng.int(2, 11);
      const den2 = randCoprime(rng, 2, 11, den1);
      const num1 = randCoprime(rng, 1, 10, den1);
      const num2 = randCoprime(rng, 1, 10, den2);
      ans = divFrac({ num: num1, den: den1 }, { num: num2, den: den2 });
      latex = `\\frac{${num1}}{${den1}} \\div \\frac{${num2}}{${den2}}`;
      hint = 'To divide by a fraction, multiply by its reciprocal (flip the second fraction).';
      steps = [
        { note: 'Multiply by the reciprocal:', latex: `\\frac{${num1}}{${den1}} \\times \\frac{${den2}}{${num2}} = \\frac{${num1 * den2}}{${den1 * num2}}` },
        { note: 'Simplify to lowest terms:', latex: formatFracLatex(ans) },
      ];
      break;
    }

    case 7: {
      // 3-fraction mixed BIDMAS
      const num1 = rng.int(1, 5);
      const num2 = rng.int(1, 5);
      const num3 = rng.int(1, 5);
      const den1 = randCoprime(rng, 2, 5, num1);
      const den2 = randCoprime(rng, 2, 3, num2);
      const den3 = randCoprime(rng, 2, 5, num3);
      const ops = ['-', '+', '/', '*'];
      const opsLatex = ['-', '+', '\\div', '\\times'];
      let op1;
      let op2;
      if (rng.next() < 0.5) {
        op1 = rng.int(2, 3);
        op2 = rng.int(0, 3);
      } else {
        op2 = rng.int(2, 3);
        op1 = rng.int(0, 3);
      }
      const f1 = { num: num1, den: den1 };
      const f2 = { num: num2, den: den2 };
      const f3 = { num: num3, den: den3 };
      const applyOp = (x, op, y) => {
        if (op === '+') return addFrac(x, y);
        if (op === '-') return subFrac(x, y);
        if (op === '*') return mulFrac(x, y);
        return divFrac(x, y);
      };
      const o1 = ops[op1];
      const o2 = ops[op2];
      let midLatex;
      if ((o1 === '+' || o1 === '-') && (o2 === '*' || o2 === '/')) {
        const right = applyOp(f2, o2, f3);
        ans = applyOp(f1, o1, right);
        midLatex = `\\frac{${num1}}{${den1}} ${opsLatex[op1]} ${formatFracLatex(right)}`;
      } else {
        const left = applyOp(f1, o1, f2);
        ans = applyOp(left, o2, f3);
        midLatex = `${formatFracLatex(left)} ${opsLatex[op2]} \\frac{${num3}}{${den3}}`;
      }
      latex = `\\frac{${num1}}{${den1}} ${opsLatex[op1]} \\frac{${num2}}{${den2}} ${opsLatex[op2]} \\frac{${num3}}{${den3}}`;
      hint = 'Remember BIDMAS — perform × and ÷ before + and − (working left to right for equal precedence).';
      steps = [
        { note: 'Evaluate the highest-precedence operation first:', latex: midLatex },
        { note: 'Compute the final single fraction:', latex: formatFracLatex(ans) },
      ];
      break;
    }

    case 8:
    default: {
      // Decimal / recurring decimal to fraction
      const item = DECIMAL_FRACTIONS[rng.int(0, DECIMAL_FRACTIONS.length - 1)];
      ans = reduceFrac(item.num, item.den);
      latex = item.display;
      hint = item.hint;
      steps = [
        { note: 'Convert the decimal to a simplified fraction:', latex: `${item.display} = ${formatFracLatex(ans)}` },
      ];
      break;
    }
  }

  return {
    caseId,
    level: lvl,
    isAlgebraic: false,
    latex,
    answerFrac: ans,
    answerExpr: formatFracExpr(ans),
    answerLatex: formatFracLatex(ans),
    variables: [],
    hint,
    steps,
  };
}

function buildAlgebraicCase(rng, caseId, lvl) {
  let latex = '';
  let answerExpr = '';
  let answerLatex = '';
  let hint = '';
  let steps = [];

  switch (caseId) {
    case 100: {
      // a/x ± b/x
      const a = rng.int(1, 10);
      let b = rng.int(1, 10);
      const isAdd = rng.next() < 0.5;
      if (!isAdd && a === b) b = b === 10 ? 9 : b + 1;
      const num = isAdd ? a + b : a - b;
      latex = `\\frac{${a}}{x} ${isAdd ? '+' : '-'} \\frac{${b}}{x}`;
      answerExpr = `(${num})/x`;
      answerLatex = num < 0 ? `-\\frac{${Math.abs(num)}}{x}` : `\\frac{${num}}{x}`;
      hint = 'Both fractions already have the common denominator x.';
      steps = [
        { note: 'Combine the numerators over x:', latex: `\\frac{${a} ${isAdd ? '+' : '-'} ${b}}{x} = ${answerLatex}` },
      ];
      break;
    }

    case 101: {
      // a/x ± b/x^2 (fixes original missing ^2 bug!)
      const a = rng.int(1, 10);
      const b = rng.int(1, 10);
      const isAdd = rng.next() < 0.5;
      const numStr = formatLinearX(a, isAdd ? b : -b);
      latex = `\\frac{${a}}{x} ${isAdd ? '+' : '-'} \\frac{${b}}{x^{2}}`;
      answerExpr = `(${a}*x ${isAdd ? '+' : '-'} ${b})/(x^2)`;
      answerLatex = `\\frac{${numStr}}{x^{2}}`;
      hint = `The lowest common denominator is x². Multiply top and bottom of the first fraction by x.`;
      steps = [
        { note: 'Rewrite the first fraction over x²:', latex: `\\frac{${a}x}{x^{2}} ${isAdd ? '+' : '-'} \\frac{${b}}{x^{2}}` },
        { note: 'Combine into a single fraction:', latex: answerLatex },
      ];
      break;
    }

    case 102: {
      // a ± b/x
      const a = rng.int(1, 10);
      const b = rng.int(1, 10);
      const isAdd = rng.next() < 0.5;
      const numStr = formatLinearX(a, isAdd ? b : -b);
      latex = `${a} ${isAdd ? '+' : '-'} \\frac{${b}}{x}`;
      answerExpr = `(${a}*x ${isAdd ? '+' : '-'} ${b})/x`;
      answerLatex = `\\frac{${numStr}}{x}`;
      hint = `Write ${a} as ${a}/1 = ${a}x/x so both terms share denominator x.`;
      steps = [
        { note: `Write ${a} with denominator x:`, latex: `\\frac{${a}x}{x} ${isAdd ? '+' : '-'} \\frac{${b}}{x}` },
        { note: 'Combine numerators:', latex: answerLatex },
      ];
      break;
    }

    case 103: {
      // (a/x) * (b/x)
      const a = rng.int(1, 10);
      const b = rng.int(1, 10);
      latex = `\\frac{${a}}{x} \\times \\frac{${b}}{x}`;
      answerExpr = `(${a * b})/(x^2)`;
      answerLatex = `\\frac{${a * b}}{x^{2}}`;
      hint = 'Multiply numerators together and multiply denominators together (x × x = x²).';
      steps = [
        { note: 'Multiply top and bottom:', latex: `\\frac{${a} \\times ${b}}{x \\times x} = ${answerLatex}` },
      ];
      break;
    }

    case 104: {
      // a/(x^2 + x) ± b/x
      const a = rng.int(1, 10);
      const b = rng.int(1, 10);
      const isAdd = rng.next() < 0.5;
      const linX = isAdd ? b : -b;
      const linC = isAdd ? a + b : a - b;
      const numLatex = formatLinearX(linX, linC);
      latex = `\\frac{${a}}{x^{2} + x} ${isAdd ? '+' : '-'} \\frac{${b}}{x}`;
      answerExpr = `(${linX}*x + (${linC}))/(x*(x + 1))`;
      answerLatex = `\\frac{${numLatex}}{x(x + 1)}`;
      hint = 'Factorise x² + x = x(x + 1) first — that is your lowest common denominator!';
      steps = [
        { note: 'Factorise the first denominator:', latex: `\\frac{${a}}{x(x + 1)} ${isAdd ? '+' : '-'} \\frac{${b}(x + 1)}{x(x + 1)}` },
        { note: 'Expand and combine the numerator:', latex: `\\frac{${a} ${isAdd ? '+' : '-'} ${b}(x + 1)}{x(x + 1)} = ${answerLatex}` },
      ];
      break;
    }

    case 105:
    default: {
      // a/(x + c) ± b/(x + d)
      const a = rng.int(1, 5);
      const b = rng.int(1, 5);
      const c = rng.int(-5, 5);
      let d = rng.int(-5, 5);
      if (d === c) d = c === 5 ? -5 : c + 1;
      const isAdd = rng.next() < 0.5;
      const den1 = c === 0 ? 'x' : `x ${c > 0 ? `+ ${c}` : `- ${Math.abs(c)}`}`;
      const den2 = d === 0 ? 'x' : `x ${d > 0 ? `+ ${d}` : `- ${Math.abs(d)}`}`;
      const den1Wrap = c === 0 ? 'x' : `(${den1})`;
      const den2Wrap = d === 0 ? 'x' : `(${den2})`;
      const coefX = isAdd ? a + b : a - b;
      const coefC = isAdd ? a * d + b * c : a * d - b * c;
      const numLatex = formatLinearX(coefX, coefC);
      latex = `\\frac{${a}}{${den1}} ${isAdd ? '+' : '-'} \\frac{${b}}{${den2}}`;
      answerExpr = `(${coefX}*x + (${coefC}))/((x + (${c}))*(x + (${d})))`;
      answerLatex = `\\frac{${numLatex}}{${den1Wrap}${den2Wrap}}`;
      hint = `Use common denominator ${den1Wrap}${den2Wrap}, and remember brackets around the numerator and denominator if typing with /.`;
      steps = [
        {
          note: `Place both fractions over ${den1Wrap}${den2Wrap}:`,
          latex: `\\frac{${a}${den2Wrap} ${isAdd ? '+' : '-'} ${b}${den1Wrap}}{${den1Wrap}${den2Wrap}}`,
        },
        { note: 'Expand and collect like terms in the numerator:', latex: answerLatex },
      ];
      break;
    }
  }

  return {
    caseId,
    level: lvl,
    isAlgebraic: true,
    latex,
    answerFrac: null,
    answerExpr,
    answerLatex,
    variables: ['x'],
    hint,
    steps,
  };
}

/* -------------------------------------------------------------------------- */
/* AST single-fraction validation & grading                                   */
/* -------------------------------------------------------------------------- */

function isIntegerNode(node) {
  if (!node) return false;
  if (node.type === 'number') return Number.isInteger(node.value);
  if (node.type === 'unary' && (node.op === '-' || node.op === '+')) {
    return isIntegerNode(node.arg);
  }
  return false;
}

function getIntegerValue(node) {
  if (node.type === 'number') return node.value;
  if (node.type === 'unary') {
    const v = getIntegerValue(node.arg);
    return node.op === '-' ? -v : v;
  }
  return Number.NaN;
}

/**
 * Check if an AST represents a single numeric fraction a/b (or integer a).
 */
function parseSingleNumericFraction(ast) {
  let sign = 1;
  let node = ast;
  while (node.type === 'unary' && (node.op === '-' || node.op === '+')) {
    if (node.op === '-') sign = -sign;
    node = node.arg;
  }

  if (node.type === 'number' && Number.isInteger(node.value)) {
    return { num: sign * node.value, den: 1 };
  }

  if (node.type === 'binary' && node.op === '/' && isIntegerNode(node.left) && isIntegerNode(node.right)) {
    const num = sign * getIntegerValue(node.left);
    const den = getIntegerValue(node.right);
    if (den === 0) return null;
    return { num, den };
  }

  return null;
}

function countDivisions(node) {
  if (!node) return 0;
  if (node.type === 'unary' || node.type === 'call') return countDivisions(node.arg);
  if (node.type === 'binary') {
    return (node.op === '/' ? 1 : 0) + countDivisions(node.left) + countDivisions(node.right);
  }
  return 0;
}

function isTopLevelSingleFraction(node) {
  let curr = node;
  while (curr.type === 'unary' && (curr.op === '-' || curr.op === '+')) {
    curr = curr.arg;
  }
  if (curr.type === 'binary' && curr.op === '/') {
    return countDivisions(curr.left) === 0 && countDivisions(curr.right) === 0;
  }
  return countDivisions(curr) === 0;
}

/**
 * Grade a student's fraction answer.
 *
 * @param {string} rawInput
 * @param {ReturnType<typeof generateFractionQuestion>} question
 */
export function checkFractionAnswer(rawInput, question) {
  const raw = String(rawInput ?? '').trim();
  if (!raw) {
    return { valid: false, correct: false, message: 'Please enter a single fraction.' };
  }

  const normalized = normalizeMathInput(raw);
  let ast;
  try {
    ast = parseExpression(normalized);
  } catch {
    return {
      valid: false,
      correct: false,
      message: 'Could not read that fraction — check your brackets and division sign.',
    };
  }

  if (!question.isAlgebraic) {
    const parsed = parseSingleNumericFraction(ast);
    if (!parsed) {
      return {
        valid: true,
        correct: false,
        message: 'Please write your answer as a single fraction of integers (e.g. -7/4 or 3).',
      };
    }

    const expectedVal = question.answerFrac.num / question.answerFrac.den;
    const userVal = parsed.num / parsed.den;
    if (!areNumbersEqual(userVal, expectedVal, 1e-9)) {
      return {
        valid: true,
        correct: false,
        message: `Not quite — try again. (${question.hint})`,
      };
    }

    const simplified = gcd(parsed.num, parsed.den) === 1;
    const msg = simplified
      ? 'Correct! Written as a single simplified fraction.'
      : `Correct! (In lowest terms this simplifies to ${formatFracExpr(question.answerFrac)}.)`;
    return { valid: true, correct: true, message: msg };
  }

  // Algebraic fraction check
  if (!isTopLevelSingleFraction(ast)) {
    return {
      valid: true,
      correct: false,
      message: 'Please combine your answer into a single fraction (with one numerator over one denominator).',
    };
  }

  const equivalent = areExpressionsEquivalent(normalized, question.answerExpr, {
    variables: ['x'],
  });
  if (!equivalent) {
    return {
      valid: true,
      correct: false,
      message: `Not quite — check your common denominator and signs. (${question.hint})`,
    };
  }

  return {
    valid: true,
    correct: true,
    message: 'Correct! Combined accurately into a single algebraic fraction.',
  };
}
