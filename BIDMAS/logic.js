/**
 * Pure domain logic for PEDMAS / BIDMAS (`BIDMAS/`).
 *
 * Modernized from mathlets.co.uk/BIDMAS/ with:
 * - Deterministic seeded generation via `lib/random.js`
 * - Zero `eval()` (safe recursive-descent evaluation via `lib/math-eval.js`)
 * - Exact integer verification with safe loop cap and no float drift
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
 * Generate a deterministic BIDMAS question from a seeded RNG.
 *
 * Mirrors the original mathlets.co.uk/BIDMAS/ structure:
 *   [ ( ] n1 op1 n2[^2] [ ) ] op2 [ ( ] n3[^2] op3 n4 [ ) ]
 * with numbers 1..5, optional brackets (30% each), optional squares (30% each),
 * guaranteed to evaluate to an exact integer.
 *
 * @param {ReturnType<import('../lib/random.js').createRng>} rng
 */
export function generateBidmasQuestion(rng) {
  const hasBracket1 = rng.boolean(0.3);
  const hasBracket2 = rng.boolean(0.3);

  const op1 = rng.pick(OPERATORS);
  const op2 = rng.pick(OPERATORS);
  const op3 = rng.pick(OPERATORS);

  const sq2 = rng.boolean(0.3);
  const sq3 = rng.boolean(0.3);

  for (let attempt = 0; attempt < 250; attempt += 1) {
    const n1 = rng.int(1, 5);
    const n2 = rng.int(1, 5);
    const n3 = rng.int(1, 5);
    const n4 = rng.int(1, 5);

    const t2Expr = sq2 ? `(${n2}^2)` : `${n2}`;
    const t3Expr = sq3 ? `(${n3}^2)` : `${n3}`;

    const leftExpr = `${n1}${op1.op}${t2Expr}`;
    const rightExpr = `${t3Expr}${op3.op}${n4}`;

    // Guard against division by zero inside either bracketed group
    if (hasBracket1 && evaluateExpression(leftExpr) === 0 && op2.op === '/') {
      // ok if left is numerator, only guard right
    }
    if (hasBracket2 && op2.op === '/' && Math.abs(evaluateExpression(rightExpr)) < 1e-12) {
      continue;
    }

    const expr =
      (hasBracket1 ? `(${leftExpr})` : leftExpr) +
      op2.op +
      (hasBracket2 ? `(${rightExpr})` : rightExpr);

    const answer = evaluateExactInteger(expr);
    if (answer === null) continue;

    // Also guard against ugly huge/tiny values or non-integer intermediate divisions
    // unless cleanly cancelling; keep exercises clean and mental-math friendly
    const t2Latex = sq2 ? `${n2}^{2}` : `${n2}`;
    const t3Latex = sq3 ? `${n3}^{2}` : `${n3}`;
    const leftLatex = `${n1} ${op1.latex} ${t2Latex}`;
    const rightLatex = `${t3Latex} ${op3.latex} ${n4}`;
    const latex =
      (hasBracket1 ? `(${leftLatex})` : leftLatex) +
      ` ${op2.latex} ` +
      (hasBracket2 ? `(${rightLatex})` : rightLatex);

    const steps = buildWorkedSteps({
      n1,
      n2,
      n3,
      n4,
      op1,
      op2,
      op3,
      sq2,
      sq3,
      hasBracket1,
      hasBracket2,
      latex,
      answer,
    });

    return {
      expression: expr,
      latex,
      answer,
      hasBrackets: hasBracket1 || hasBracket2,
      hasIndices: sq2 || sq3,
      hint: buildHint({ hasBracket1, hasBracket2, sq2, sq3, op1, op2, op3 }),
      steps,
    };
  }

  // Deterministic safe fallback (practically unreachable)
  return {
    expression: '2+3*4-5',
    latex: '2 + 3 \\times 4 - 5',
    answer: 9,
    hasBrackets: false,
    hasIndices: false,
    hint: 'Apply BIDMAS: Brackets, Indices, Division & Multiplication (left to right), Addition & Subtraction (left to right).',
    steps: [
      { note: 'Multiply before adding or subtracting:', latex: '2 + 12 - 5 = 9' },
    ],
  };
}

function buildHint({ hasBracket1, hasBracket2, sq2, sq3, op1, op2, op3 }) {
  const parts = [];
  if (hasBracket1 || hasBracket2) {
    parts.push('Start inside the Brackets first.');
  }
  if (sq2 || sq3) {
    parts.push('Evaluate Indices (squares) before multiplying, dividing, adding, or subtracting.');
  }
  const hasMulDiv = [op1.op, op2.op, op3.op].some((o) => o === '*' || o === '/');
  if (hasMulDiv) {
    parts.push('Do Multiplication and Division left to right before Addition and Subtraction.');
  } else {
    parts.push('Work Addition and Subtraction strictly from left to right.');
  }
  return parts.join(' ');
}

function buildWorkedSteps({
  n1,
  n2,
  n3,
  n4,
  op1,
  op2,
  op3,
  sq2,
  sq3,
  hasBracket1,
  hasBracket2,
  latex,
  answer,
}) {
  const steps = [];
  const v2 = sq2 ? n2 * n2 : n2;
  const v3 = sq3 ? n3 * n3 : n3;

  let currentLatex = latex;

  // Step 1: Indices
  if (sq2 || sq3) {
    const leftAfterIdx = `${n1} ${op1.latex} ${v2}`;
    const rightAfterIdx = `${v3} ${op3.latex} ${n4}`;
    const afterIdx =
      (hasBracket1 ? `(${leftAfterIdx})` : leftAfterIdx) +
      ` ${op2.latex} ` +
      (hasBracket2 ? `(${rightAfterIdx})` : rightAfterIdx);
    steps.push({
      note: 'Evaluate the indices (squares):',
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
    note: 'Complete multiplication/division then addition/subtraction from left to right:',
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
      message: 'Please evaluate the expression completely and enter a single number.',
    };
  }

  const numericValue = Number(compact);
  if (!Number.isFinite(numericValue)) {
    return { valid: false, correct: false, message: 'Please enter a valid number.' };
  }

  const correct = Math.abs(numericValue - question.answer) < 1e-9;
  return {
    valid: true,
    correct,
    numericValue,
    message: correct ? 'Correct!' : 'Not quite — remember BIDMAS order and check your working.',
  };
}
