/**
 * Pure domain logic for BIDMAS (`BIDMAS/`).
 *
 * Modernized from mathlets.co.uk/BIDMAS/ with GCSE extensions:
 * - Deterministic seeded generation via `lib/random.js`
 * - Zero `eval()` (safe recursive-descent evaluation via `lib/math-eval.js`)
 * - Guaranteed exact integer answers across every question family
 * - Classic 4-term expressions with brackets, squares, cubes, and square roots
 * - GCSE negative-base power traps (`-3^2` vs `(-3)^2` and `(-2)^3`)
 * - Roots over sums / Pythagorean expressions (`\sqrt{3^2 + 4^2}`)
 * - Fraction-bar implicit brackets (`\frac{...}{...}`)
 * - Crisp LaTeX expressions & step-by-step BIDMAS worked solutions for JLM `formula`
 */

import { evaluateExpression, normalizeMathInput } from '../lib/math-eval.js';

const OPERATORS = Object.freeze([
  { op: '+', latex: '+' },
  { op: '-', latex: '-' },
  { op: '+', latex: '+' },
  { op: '-', latex: '-' },
  { op: '+', latex: '+' },
  { op: '-', latex: '-' },
  { op: '*', latex: '\\times' },
  { op: '*', latex: '\\times' },
  { op: '/', latex: '\\div' },
]);

const ROOT_SUM_PAIRS = Object.freeze([
  { a: 4, b: 5, sum: 9, root: 3 },
  { a: 7, b: 9, sum: 16, root: 4 },
  { a: 9, b: 16, sum: 25, root: 5 },
  { a: 11, b: 25, sum: 36, root: 6 },
  { a: 13, b: 36, sum: 49, root: 7 },
  { a: 15, b: 49, sum: 64, root: 8 },
  { a: 36, b: 64, sum: 100, root: 10 },
]);

/**
 * Format a numeric value safely for LaTeX (wrapping negative numbers in parentheses
 * when needed inside an outer operation).
 */
function fmtLatexNum(n, wrapNegative = false) {
  if (wrapNegative && n < 0) return `(${n})`;
  return String(n);
}

/**
 * Check whether an expression string evaluates safely to a finite exact integer
 * with no division by zero anywhere inside sub-expressions.
 *
 * @param {string} expr
 * @returns {number | null}
 */
export function evaluateExactInteger(expr) {
  try {
    const val = evaluateExpression(expr);
    if (!Number.isFinite(val)) return null;
    const rounded = Math.round(val);
    if (Math.abs(val - rounded) > 1e-9) return null;
    return rounded;
  } catch {
    return null;
  }
}

/**
 * Pick an index/root decoration for a classic term.
 */
function pickClassicTerm(rng, allowSpecial) {
  if (!allowSpecial) {
    const n = rng.int(1, 5);
    return { kind: 'plain', expr: String(n), latex: String(n), value: n };
  }
  const roll = rng.next();
  if (roll < 0.55) {
    const n = rng.int(2, 5);
    return { kind: 'square', expr: `(${n}^2)`, latex: `${n}^{2}`, value: n * n };
  }
  if (roll < 0.78) {
    const n = rng.int(2, 3);
    return { kind: 'cube', expr: `(${n}^3)`, latex: `${n}^{3}`, value: n * n * n };
  }
  const r = rng.int(2, 6);
  const sq = r * r;
  return { kind: 'root', expr: `sqrt(${sq})`, latex: `\\sqrt{${sq}}`, value: r };
}

function generateClassicBidmas(rng) {
  const hasBracket1 = rng.boolean(0.3);
  const hasBracket2 = rng.boolean(0.3);

  const op1 = rng.pick(OPERATORS);
  const op2 = rng.pick(OPERATORS);
  const op3 = rng.pick(OPERATORS);

  const idx2 = rng.boolean(0.35);
  const idx3 = rng.boolean(0.35);

  for (let attempt = 0; attempt < 250; attempt += 1) {
    const n1 = rng.int(1, 5);
    const t2 = pickClassicTerm(rng, idx2);
    const t3 = pickClassicTerm(rng, idx3);
    const n4 = rng.int(1, 5);

    const leftExpr = `${n1}${op1.op}${t2.expr}`;
    const rightExpr = `${t3.expr}${op3.op}${n4}`;

    if (hasBracket2 && op2.op === '/' && Math.abs(evaluateExpression(rightExpr)) < 1e-12) {
      continue;
    }

    const expr =
      (hasBracket1 ? `(${leftExpr})` : leftExpr) +
      op2.op +
      (hasBracket2 ? `(${rightExpr})` : rightExpr);

    const answer = evaluateExactInteger(expr);
    if (answer === null || Math.abs(answer) > 200) continue;

    const leftLatex = `${n1} ${op1.latex} ${t2.latex}`;
    const rightLatex = `${t3.latex} ${op3.latex} ${n4}`;
    const latex =
      (hasBracket1 ? `(${leftLatex})` : leftLatex) +
      ` ${op2.latex} ` +
      (hasBracket2 ? `(${rightLatex})` : rightLatex);

    const hasIndices = t2.kind !== 'plain' || t3.kind !== 'plain';
    const hasRoots = t2.kind === 'root' || t3.kind === 'root';
    const hasCubes = t2.kind === 'cube' || t3.kind === 'cube';

    const steps = buildClassicWorkedSteps({
      n1,
      t2,
      t3,
      n4,
      op1,
      op2,
      op3,
      hasBracket1,
      hasBracket2,
      latex,
      answer,
    });

    return {
      family: 'classic',
      expression: expr,
      latex,
      answer,
      hasBrackets: hasBracket1 || hasBracket2,
      hasIndices,
      hasRoots,
      hasCubes,
      hasNegBase: false,
      hasFractionBar: false,
      hint: buildClassicHint({ hasBracket1, hasBracket2, hasIndices, hasRoots, hasCubes, op1, op2, op3 }),
      steps,
    };
  }

  return null;
}

function generateNegativeBaseTrap(rng) {
  const variant = rng.int(0, 3);

  if (variant === 0) {
    // -a^2 ± b × c  (classic trap: -a^2 = -(a^2), NOT (-a)^2)
    const a = rng.int(2, 6);
    const b = rng.int(2, 5);
    const c = rng.int(2, 5);
    const isPlus = rng.boolean(0.5);
    const sign = isPlus ? '+' : '-';
    const expr = `-${a}^2${sign}${b}*${c}`;
    const latex = `-${a}^{2} ${sign} ${b} \\times ${c}`;
    const answer = evaluateExactInteger(expr);
    const prod = b * c;
    return {
      family: 'negative-base',
      expression: expr,
      latex,
      answer,
      hasBrackets: false,
      hasIndices: true,
      hasRoots: false,
      hasCubes: false,
      hasNegBase: true,
      hasFractionBar: false,
      hint: `Watch the minus sign! Without brackets, −${a}² means −(${a}²) = −${a * a}, not (−${a})².`,
      steps: [
        {
          note: `Indices bind before the leading minus sign, so −${a}² = −(${a}²) = −${a * a}:`,
          latex: `${latex} = -${a * a} ${sign} ${b} \\times ${c}`,
        },
        {
          note: 'Multiply before adding or subtracting:',
          latex: `= -${a * a} ${sign} ${prod} = ${answer}`,
        },
      ],
    };
  }

  if (variant === 1) {
    // (-a)^2 ± b × c
    const a = rng.int(2, 6);
    const b = rng.int(2, 5);
    const c = rng.int(2, 5);
    const isPlus = rng.boolean(0.5);
    const sign = isPlus ? '+' : '-';
    const expr = `(-${a})^2${sign}${b}*${c}`;
    const latex = `(-${a})^{2} ${sign} ${b} \\times ${c}`;
    const answer = evaluateExactInteger(expr);
    const prod = b * c;
    return {
      family: 'negative-base',
      expression: expr,
      latex,
      answer,
      hasBrackets: true,
      hasIndices: true,
      hasRoots: false,
      hasCubes: false,
      hasNegBase: true,
      hasFractionBar: false,
      hint: `Because −${a} is inside brackets, (−${a})² = (−${a}) × (−${a}) = +${a * a}.`,
      steps: [
        {
          note: `Square the negative number inside the brackets: (−${a})² = ${a * a}:`,
          latex: `${latex} = ${a * a} ${sign} ${b} \\times ${c}`,
        },
        {
          note: 'Multiply, then add or subtract:',
          latex: `= ${a * a} ${sign} ${prod} = ${answer}`,
        },
      ],
    };
  }

  if (variant === 2) {
    // c - (-a)^2  or  c - (-a)^3
    const isCube = rng.boolean(0.5);
    const a = isCube ? rng.int(2, 3) : rng.int(2, 5);
    const p = isCube ? 3 : 2;
    const c = rng.int(4, 20);
    const powVal = (-a) ** p;
    const expr = `${c}-(-${a})^${p}`;
    const latex = `${c} - (-${a})^{${p}}`;
    const answer = evaluateExactInteger(expr);
    return {
      family: 'negative-base',
      expression: expr,
      latex,
      answer,
      hasBrackets: true,
      hasIndices: true,
      hasRoots: false,
      hasCubes: isCube,
      hasNegBase: true,
      hasFractionBar: false,
      hint: isCube
        ? `Evaluate (−${a})³ first (a negative number cubed stays negative), then subtract it from ${c}.`
        : `Evaluate (−${a})² first (a negative number squared is positive), then subtract from ${c}.`,
      steps: [
        {
          note: `Evaluate (−${a})^${p} = ${powVal} first:`,
          latex: `${latex} = ${c} - ${fmtLatexNum(powVal, true)}`,
        },
        {
          note: isCube ? 'Subtracting a negative is the same as adding:' : 'Complete the subtraction:',
          latex: isCube ? `= ${c} + ${Math.abs(powVal)} = ${answer}` : `= ${answer}`,
        },
      ],
    };
  }

  // Variant 3: (-a)^3 ± b^2
  const a = rng.int(2, 3);
  const b = rng.int(2, 5);
  const isPlus = rng.boolean(0.5);
  const sign = isPlus ? '+' : '-';
  const expr = `(-${a})^3${sign}${b}^2`;
  const latex = `(-${a})^{3} ${sign} ${b}^{2}`;
  const answer = evaluateExactInteger(expr);
  const aCubed = (-a) ** 3;
  return {
    family: 'negative-base',
    expression: expr,
    latex,
    answer,
    hasBrackets: true,
    hasIndices: true,
    hasRoots: false,
    hasCubes: true,
    hasNegBase: true,
    hasFractionBar: false,
    hint: `Evaluate both powers first: (−${a})³ is negative, while ${b}² is positive.`,
    steps: [
      {
        note: `Evaluate (−${a})³ = ${aCubed} and ${b}² = ${b * b}:`,
        latex: `${latex} = ${aCubed} ${sign} ${b * b} = ${answer}`,
      },
    ],
  };
}

function generateRootExpressionQuestion(rng) {
  const variant = rng.int(0, 2);

  if (variant === 0) {
    // a ± b × sqrt(p + q)
    const pair = rng.pick(ROOT_SUM_PAIRS);
    const a = rng.int(2, 15);
    const b = rng.int(2, 4);
    const isPlus = rng.boolean(0.5);
    const sign = isPlus ? '+' : '-';
    const expr = `${a}${sign}${b}*sqrt(${pair.a}+${pair.b})`;
    const latex = `${a} ${sign} ${b} \\times \\sqrt{${pair.a} + ${pair.b}}`;
    const answer = evaluateExactInteger(expr);
    return {
      family: 'root-expression',
      expression: expr,
      latex,
      answer,
      hasBrackets: false,
      hasIndices: true,
      hasRoots: true,
      hasCubes: false,
      hasNegBase: false,
      hasFractionBar: false,
      hint: `Work inside the square root first (${pair.a} + ${pair.b} = ${pair.sum}), take the square root, then multiply before adding/subtracting.`,
      steps: [
        {
          note: `Add inside the square root first (${pair.a} + ${pair.b} = ${pair.sum}):`,
          latex: `${latex} = ${a} ${sign} ${b} \\times \\sqrt{${pair.sum}}`,
        },
        {
          note: `Evaluate √${pair.sum} = ${pair.root}, then multiply:`,
          latex: `= ${a} ${sign} ${b} \\times ${pair.root} = ${a} ${sign} ${b * pair.root} = ${answer}`,
        },
      ],
    };
  }

  if (variant === 1) {
    // (sqrt(k^2) - a)^p ± b
    const k = rng.int(3, 6);
    const sq = k * k;
    const isCube = rng.boolean(0.5);
    const p = isCube ? 3 : 2;
    const a = rng.int(1, k + 2);
    const diff = k - a;
    if (diff === 0 || Math.abs(diff) > 3) {
      return generateRootExpressionQuestion(rng);
    }
    const b = rng.int(1, 10);
    const isPlus = rng.boolean(0.5);
    const sign = isPlus ? '+' : '-';
    const expr = `(sqrt(${sq})-${a})^${p}${sign}${b}`;
    const latex = `(\\sqrt{${sq}} - ${a})^{${p}} ${sign} ${b}`;
    const answer = evaluateExactInteger(expr);
    const powVal = diff ** p;
    return {
      family: 'root-expression',
      expression: expr,
      latex,
      answer,
      hasBrackets: true,
      hasIndices: true,
      hasRoots: true,
      hasCubes: isCube,
      hasNegBase: diff < 0,
      hasFractionBar: false,
      hint: `Evaluate √${sq} = ${k} inside the brackets, subtract ${a}, then raise to the power ${p}.`,
      steps: [
        {
          note: `Evaluate inside the brackets (√${sq} = ${k}):`,
          latex: `${latex} = (${k} - ${a})^{${p}} ${sign} ${b} = ${fmtLatexNum(diff, true)}^{${p}} ${sign} ${b}`,
        },
        {
          note: `Evaluate the power, then ${isPlus ? 'add' : 'subtract'} ${b}:`,
          latex: `= ${powVal} ${sign} ${b} = ${answer}`,
        },
      ],
    };
  }

  // Variant 2: Pythagorean root  c × sqrt(3^2 + 4^2) ± d  or  c × sqrt(6^2 + 8^2) ± d
  const useBig = rng.boolean(0.4);
  const p = useBig ? 6 : 3;
  const q = useBig ? 8 : 4;
  const root = useBig ? 10 : 5;
  const c = rng.int(2, 4);
  const d = rng.int(1, 12);
  const isPlus = rng.boolean(0.5);
  const sign = isPlus ? '+' : '-';
  const expr = `${c}*sqrt(${p}^2+${q}^2)${sign}${d}`;
  const latex = `${c} \\times \\sqrt{${p}^{2} + ${q}^{2}} ${sign} ${d}`;
  const answer = evaluateExactInteger(expr);
  return {
    family: 'root-expression',
    expression: expr,
    latex,
    answer,
    hasBrackets: false,
    hasIndices: true,
    hasRoots: true,
    hasCubes: false,
    hasNegBase: false,
    hasFractionBar: false,
    hint: `Evaluate ${p}² + ${q}² under the square root first — remember √(${p}² + ${q}²) is NOT ${p} + ${q}!`,
    steps: [
      {
        note: `Square and add inside the square root (${p * p} + ${q * q} = ${root * root}):`,
        latex: `${latex} = ${c} \\times \\sqrt{${p * p} + ${q * q}} ${sign} ${d} = ${c} \\times \\sqrt{${root * root}} ${sign} ${d}`,
      },
      {
        note: `Take the square root (√${root * root} = ${root}), multiply, then ${isPlus ? 'add' : 'subtract'}:`,
        latex: `= ${c} \\times ${root} ${sign} ${d} = ${c * root} ${sign} ${d} = ${answer}`,
      },
    ],
  };
}

function generateFractionBarQuestion(rng) {
  for (let attempt = 0; attempt < 120; attempt += 1) {
    const useCube = rng.boolean(0.35);
    const a = useCube ? rng.int(2, 3) : rng.int(2, 6);
    const powA = useCube ? 3 : 2;
    const valA = a ** powA;
    const b = rng.int(2, 5);
    const c = rng.int(2, 5);
    const numPlus = rng.boolean(0.6);
    const numSign = numPlus ? '+' : '-';
    const numVal = numPlus ? valA + b * c : valA - b * c;

    const d = rng.int(2, 5);
    const e = rng.int(1, 6);
    const denSq = rng.boolean(0.5);
    const denPlus = rng.boolean(0.5);
    const denSign = denPlus ? '+' : '-';
    const valD = denSq ? d * d : d * 2;
    const denVal = denPlus ? valD + e : valD - e;

    if (denVal === 0 || Math.abs(denVal) === 1 || numVal % denVal !== 0) continue;
    const answer = numVal / denVal;
    if (!Number.isInteger(answer) || Math.abs(answer) > 40) continue;

    const numExpr = `${a}^${powA}${numSign}${b}*${c}`;
    const numLatex = `${a}^{${powA}} ${numSign} ${b} \\times ${c}`;
    const denExpr = denSq ? `${d}^2${denSign}${e}` : `2*${d}${denSign}${e}`;
    const denLatex = denSq ? `${d}^{2} ${denSign} ${e}` : `2 \\times ${d} ${denSign} ${e}`;

    const expr = `(${numExpr})/(${denExpr})`;
    const latex = `\\frac{${numLatex}}{${denLatex}}`;
    const checked = evaluateExactInteger(expr);
    if (checked !== answer) continue;

    return {
      family: 'fraction-bar',
      expression: expr,
      latex,
      answer,
      hasBrackets: true,
      hasIndices: true,
      hasRoots: false,
      hasCubes: useCube,
      hasNegBase: false,
      hasFractionBar: true,
      hint: 'Treat the numerator and denominator as separate bracketed expressions: evaluate top and bottom completely before dividing.',
      steps: [
        {
          note: `Evaluate the numerator (${valA} ${numSign} ${b * c} = ${numVal}) and denominator (${valD} ${denSign} ${e} = ${denVal}):`,
          latex: `${latex} = \\frac{${valA} ${numSign} ${b * c}}{${valD} ${denSign} ${e}} = \\frac{${numVal}}{${denVal}}`,
        },
        {
          note: 'Divide the numerator by the denominator:',
          latex: `\\frac{${numVal}}{${denVal}} = ${answer}`,
        },
      ],
    };
  }
  return null;
}

/**
 * Generate a deterministic BIDMAS question from a seeded RNG.
 * Every question is guaranteed to evaluate to an exact integer.
 *
 * Covers:
 * - Classic 4-term expressions with brackets, squares, cubes, and square roots (~55%)
 * - GCSE negative-base power traps: -a^2 vs (-a)^2 and (-a)^3 (~20%)
 * - Square roots of expressions & Pythagorean sums (~15%)
 * - Fraction-bar implicit brackets with exact integer quotients (~10%)
 *
 * @param {ReturnType<import('../lib/random.js').createRng>} rng
 */
export function generateBidmasQuestion(rng) {
  const roll = rng.next();
  let question = null;

  if (roll < 0.55) {
    question = generateClassicBidmas(rng);
  } else if (roll < 0.75) {
    question = generateNegativeBaseTrap(rng);
  } else if (roll < 0.9) {
    question = generateRootExpressionQuestion(rng);
  } else {
    question = generateFractionBarQuestion(rng);
  }

  if (question && Number.isInteger(question.answer)) {
    return question;
  }

  // Deterministic safe fallback (practically unreachable)
  return {
    family: 'classic',
    expression: '2+3*4-5',
    latex: '2 + 3 \\times 4 - 5',
    answer: 9,
    hasBrackets: false,
    hasIndices: false,
    hasRoots: false,
    hasCubes: false,
    hasNegBase: false,
    hasFractionBar: false,
    hint: 'Apply BIDMAS: Brackets, Indices, Division & Multiplication (left to right), Addition & Subtraction (left to right).',
    steps: [
      { note: 'Multiply before adding or subtracting:', latex: '2 + 12 - 5 = 9' },
    ],
  };
}

function buildClassicHint({ hasBracket1, hasBracket2, hasIndices, hasRoots, hasCubes, op1, op2, op3 }) {
  const parts = [];
  if (hasBracket1 || hasBracket2) {
    parts.push('Start inside the Brackets first.');
  }
  if (hasIndices) {
    const kinds = [];
    if (hasCubes) kinds.push('cubes');
    if (hasRoots) kinds.push('square roots');
    const detail = kinds.length ? ` (including ${kinds.join(' and ')})` : ' (squares)';
    parts.push(`Evaluate Indices${detail} before multiplying, dividing, adding, or subtracting.`);
  }
  const hasMulDiv = [op1.op, op2.op, op3.op].some((o) => o === '*' || o === '/');
  if (hasMulDiv) {
    parts.push('Do Division and Multiplication left to right before Addition and Subtraction.');
  } else {
    parts.push('Work Addition and Subtraction strictly from left to right.');
  }
  return parts.join(' ');
}

function buildClassicWorkedSteps({
  n1,
  t2,
  t3,
  n4,
  op1,
  op2,
  op3,
  hasBracket1,
  hasBracket2,
  latex,
  answer,
}) {
  const steps = [];
  const v2 = t2.value;
  const v3 = t3.value;

  let currentLatex = latex;

  // Step 1: Indices & Roots
  if (t2.kind !== 'plain' || t3.kind !== 'plain') {
    const leftAfterIdx = `${n1} ${op1.latex} ${v2}`;
    const rightAfterIdx = `${v3} ${op3.latex} ${n4}`;
    const afterIdx =
      (hasBracket1 ? `(${leftAfterIdx})` : leftAfterIdx) +
      ` ${op2.latex} ` +
      (hasBracket2 ? `(${rightAfterIdx})` : rightAfterIdx);
    const hasRoot = t2.kind === 'root' || t3.kind === 'root';
    steps.push({
      note: hasRoot ? 'Evaluate the indices and square roots:' : 'Evaluate the indices (powers):',
      latex: `${currentLatex} = ${afterIdx}`,
    });
    currentLatex = afterIdx;
  }

  // Step 2: Brackets
  if (hasBracket1 || hasBracket2) {
    const leftVal = hasBracket1 ? evaluateExpression(`${n1}${op1.op}${v2}`) : null;
    const rightVal = hasBracket2 ? evaluateExpression(`${v3}${op3.op}${n4}`) : null;
    const leftOk = leftVal === null || Math.abs(leftVal - Math.round(leftVal)) < 1e-9;
    const rightOk = rightVal === null || Math.abs(rightVal - Math.round(rightVal)) < 1e-9;

    if (leftOk && rightOk) {
      const leftStr =
        leftVal !== null ? fmtLatexNum(Math.round(leftVal), true) : `${n1} ${op1.latex} ${v2}`;
      const rightStr =
        rightVal !== null ? fmtLatexNum(Math.round(rightVal), true) : `${v3} ${op3.latex} ${n4}`;
      const afterBrk = `${leftStr} ${op2.latex} ${rightStr}`;
      steps.push({
        note: 'Evaluate inside the brackets:',
        latex: `= ${afterBrk}`,
      });
      currentLatex = afterBrk;
    }
  }

  // Final result
  steps.push({
    note: 'Complete division/multiplication then addition/subtraction from left to right:',
    latex: `${currentLatex} = ${answer}`,
  });

  return steps;
}

/**
 * Grade a student's BIDMAS answer. Requires a single evaluated integer (rejects
 * unevaluated expressions like "2+3*4" so students actually compute the result).
 *
 * @param {string} rawInput
 * @param {{ answer: number }} question
 */
export function checkBidmasAnswer(rawInput, question) {
  const normalized = normalizeMathInput(rawInput);
  if (!normalized) {
    return { valid: false, correct: false, message: 'Please enter an integer answer.' };
  }

  // Reject unevaluated binary operators or parentheses
  const compact = normalized.replace(/\s+/g, '');
  if (!/^[+-]?\d+(?:\.\d+)?$/.test(compact)) {
    return {
      valid: false,
      correct: false,
      message: 'Please evaluate the expression completely and enter a single integer.',
    };
  }

  const numericValue = Number(compact);
  if (!Number.isFinite(numericValue)) {
    return { valid: false, correct: false, message: 'Please enter a valid integer.' };
  }

  const correct = Math.abs(numericValue - question.answer) < 1e-9;
  return {
    valid: true,
    correct,
    numericValue,
    message: correct ? 'Correct!' : 'Not quite — remember BIDMAS order and check your working.',
  };
}
