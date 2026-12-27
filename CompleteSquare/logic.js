/**
 * Pure question generation, exact completed-square algebra, and AST form grading
 * for Completing the Square (`CompleteSquare/`).
 *
 * Fixes the original bug where Level 2 (`?level=1`) duplicated Level 1 and left
 * cases 4–15 unreachable.
 *   Level 0 (Level 1 — GCSE): cases 0–3 (monic with even linear coefficient)
 *   Level 1 (Level 2 — C1):   cases 4–15 (fractional half-b, negative leading, non-monic)
 */

import {
  areExpressionsEquivalent,
  areNumbersEqual,
  evalAst,
  normalizeMathInput,
  parseExpression,
} from '../lib/math-eval.js';

export const LEVEL_LABELS = Object.freeze({
  0: 'Level 1 (Monic)',
  1: 'Level 2 (Fractional & Non-Monic)',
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

function reduceFrac(num, den) {
  if (den < 0) {
    num = -num;
    den = -den;
  }
  if (num === 0) return { num: 0, den: 1 };
  const g = gcd(num, den);
  return { num: num / g, den: den / g };
}

function formatFracAbs(f, { latex = true } = {}) {
  const n = Math.abs(f.num);
  if (f.den === 1) return String(n);
  return latex ? `\\frac{${n}}{${f.den}}` : `(${n}/${f.den})`;
}

function formatSignedFrac(f, { latex = true } = {}) {
  if (f.num === 0) return '';
  const body = formatFracAbs(f, { latex });
  return f.num > 0 ? `+ ${body}` : `- ${body}`;
}

function formatQuadratic(A, B, C, { latex = true } = {}) {
  const parts = [];
  const x2 = latex ? 'x^{2}' : 'x^2';
  if (A === 1) parts.push(x2);
  else if (A === -1) parts.push(`-${x2}`);
  else parts.push(`${A}${x2}`);

  if (B !== 0) {
    const absB = Math.abs(B);
    const term = absB === 1 ? 'x' : `${absB}x`;
    parts.push(B > 0 ? ` + ${term}` : ` - ${term}`);
  }
  if (C !== 0) {
    parts.push(C > 0 ? ` + ${C}` : ` - ${Math.abs(C)}`);
  }
  return parts.join('');
}

/**
 * Generate a deterministic Completing the Square question.
 *
 * @param {import('../lib/random.js').SeededRandom} rng
 * @param {string | number} [level='0']
 */
export function generateCompleteSquareQuestion(rng, level = '0') {
  const lvl = Number.parseInt(String(level), 10) || 0;
  const caseId = lvl <= 0 ? rng.int(0, 3) : rng.int(4, 15);
  return buildCompleteSquareCase(rng, caseId, lvl);
}

/**
 * Build a specific Completing the Square case (0..15), exported for deterministic tests.
 */
export function buildCompleteSquareCase(rng, caseId, lvl = 0) {
  let A = 1;
  let B = 2;
  let C = 1;
  let promptText = 'Write in the form (x + p)² + q';

  switch (caseId) {
    case 0: // x^2 + 2kx + b
      A = 1;
      B = rng.int(2, 9) * 2;
      C = rng.int(1, 9);
      break;
    case 1: // x^2 - 2kx + b
      A = 1;
      B = -rng.int(2, 9) * 2;
      C = rng.int(1, 9);
      break;
    case 2: // x^2 + 2kx - b
      A = 1;
      B = rng.int(2, 9) * 2;
      C = -rng.int(1, 9);
      break;
    case 3: // x^2 - 2kx - b
      A = 1;
      B = -rng.int(2, 9) * 2;
      C = -rng.int(1, 9);
      break;

    // Level 2 — odd b (fractional half-b)
    case 4:
      A = 1;
      B = rng.int(1, 4) * 2 + 1;
      C = rng.int(1, 9);
      break;
    case 5:
      A = 1;
      B = -(rng.int(1, 4) * 2 + 1);
      C = rng.int(1, 9);
      break;
    case 6:
      A = 1;
      B = rng.int(1, 4) * 2 + 1;
      C = -rng.int(1, 9);
      break;
    case 7:
      A = 1;
      B = -(rng.int(1, 4) * 2 + 1);
      C = -rng.int(1, 9);
      break;

    // Level 2 — negative leading coefficient
    case 8:
      A = -1;
      B = rng.int(2, 9) * 2;
      C = rng.int(1, 9);
      promptText = 'Write in the form q − (x + p)² or −(x + p)² + q';
      break;
    case 9:
      A = -1;
      B = -rng.int(2, 9) * 2;
      C = rng.int(1, 9);
      promptText = 'Write in the form q − (x + p)² or −(x + p)² + q';
      break;
    case 10:
      A = -1;
      B = rng.int(2, 9) * 2;
      C = -rng.int(1, 9);
      promptText = 'Write in the form q − (x + p)² or −(x + p)² + q';
      break;
    case 11:
      A = -1;
      B = -rng.int(2, 9) * 2;
      C = -rng.int(1, 9);
      promptText = 'Write in the form q − (x + p)² or −(x + p)² + q';
      break;

    // Level 2 — non-monic A in {2, 3, 4}
    case 12: {
      A = rng.int(2, 4);
      B = -rng.int(2, 4) * A * 2;
      C = -rng.int(1, 9);
      promptText = 'Write in the form a(x + p)² + q';
      break;
    }
    case 13: {
      A = rng.int(2, 4);
      B = rng.int(2, 4) * A * 2;
      C = -rng.int(1, 9);
      promptText = 'Write in the form a(x + p)² + q';
      break;
    }
    case 14: {
      A = rng.int(2, 4);
      B = -rng.int(2, 4) * A * 2;
      C = rng.int(1, 9);
      promptText = 'Write in the form a(x + p)² + q';
      break;
    }
    case 15:
    default: {
      A = rng.int(2, 4);
      B = rng.int(2, 4) * A * 2;
      C = rng.int(1, 9);
      promptText = 'Write in the form a(x + p)² + q';
      break;
    }
  }

  // Exact p = B / (2A), q = C - B^2 / (4A)
  const p = reduceFrac(B, 2 * A);
  const q = reduceFrac(4 * A * C - B * B, 4 * A);
  const pSq = reduceFrac(p.num * p.num, p.den * p.den);

  const latex = formatQuadratic(A, B, C, { latex: true });
  const questionExpr = formatQuadratic(A, B, C, { latex: false });

  const innerLatex =
    p.den === 1
      ? `(x ${formatSignedFrac(p, { latex: true })})`
      : `\\left(x ${formatSignedFrac(p, { latex: true })}\\right)`;
  const innerExpr = `(x ${formatSignedFrac(p, { latex: false })})`;

  const aPrefixLatex = A === 1 ? '' : A === -1 ? '-' : `${A}`;
  const aPrefixExpr = A === 1 ? '' : A === -1 ? '-' : `${A}*`;
  const qTailLatex = q.num === 0 ? '' : ` ${formatSignedFrac(q, { latex: true })}`;
  const qTailExpr = q.num === 0 ? '' : ` ${formatSignedFrac(q, { latex: false })}`;

  const answerLatex = `${aPrefixLatex}${innerLatex}^{2}${qTailLatex}`;
  const answerExpr = `${aPrefixExpr}${innerExpr}^2${qTailExpr}`;

  let hint;
  const steps = [{ note: 'Start with the quadratic expression:', latex }];

  if (A === 1) {
    const halfLatex = formatFracAbs(p, { latex: true });
    hint = `Halve the coefficient of x (${B}) to get ${p.num < 0 ? '−' : ''}${p.den === 1 ? Math.abs(p.num) : `${Math.abs(p.num)}/${p.den}`}, square the bracket, then subtract (${halfLatex})² and combine with ${C}.`;
    steps.push({
      note: 'Halve the x-coefficient and subtract the extra squared constant:',
      latex: `${innerLatex}^{2} - ${formatFracAbs(pSq, { latex: true })} ${C >= 0 ? `+ ${C}` : `- ${Math.abs(C)}`}`,
    });
    steps.push({ note: 'Simplify the constant term:', latex: answerLatex });
  } else {
    const bDivA = B / A;
    const innerQuad = formatQuadratic(1, bDivA, 0, { latex: true });
    const aLabel = A === -1 ? '−1' : String(A);
    hint = `Factor ${aLabel} out of the x² and x terms first: ${A === -1 ? '-' : A}(${innerQuad.replace(/\^\{2\}/g, '²')}) ${C >= 0 ? `+ ${C}` : `- ${Math.abs(C)}`}, then complete the square inside the bracket.`;
    steps.push({
      note: `Factor ${aLabel} from the x² and x terms:`,
      latex: `${aPrefixLatex}\\left(${innerQuad}\\right) ${C >= 0 ? `+ ${C}` : `- ${Math.abs(C)}`}`,
    });
    steps.push({
      note: 'Complete the square inside the brackets:',
      latex: `${aPrefixLatex}\\left[${innerLatex}^{2} - ${formatFracAbs(pSq, { latex: true })}\\right] ${C >= 0 ? `+ ${C}` : `- ${Math.abs(C)}`}`,
    });
    const finalDisplay =
      A === -1 && q.num > 0
        ? `${answerLatex} = ${formatFracAbs(q, { latex: true })} - ${innerLatex}^{2}`
        : answerLatex;
    steps.push({ note: 'Expand the outer factor and simplify constants:', latex: finalDisplay });
  }

  return {
    caseId,
    level: lvl,
    A,
    B,
    C,
    p,
    q,
    promptText,
    latex,
    questionExpr,
    answerLatex,
    answerExpr,
    hint,
    steps,
  };
}

/* -------------------------------------------------------------------------- */
/* AST verification of completed-square structure                             */
/* -------------------------------------------------------------------------- */

function nodeHasVarX(node) {
  if (!node) return false;
  if (node.type === 'ident') return node.name === 'x';
  if (node.type === 'unary' || node.type === 'call') return nodeHasVarX(node.arg);
  if (node.type === 'binary') return nodeHasVarX(node.left) || nodeHasVarX(node.right);
  return false;
}

function isLinearWithConstant(node) {
  try {
    const v0 = evalAst(node, { x: 0 });
    const v1 = evalAst(node, { x: 1 });
    const v2 = evalAst(node, { x: 2 });
    const d1 = v1 - v0;
    const d2 = v2 - v1;
    // Linear: constant first difference != 0, and non-zero constant term v0
    return (
      Number.isFinite(v0) &&
      Number.isFinite(v1) &&
      Number.isFinite(v2) &&
      Math.abs(d1) > 1e-6 &&
      areNumbersEqual(d1, d2, 1e-6) &&
      Math.abs(v0) > 1e-6
    );
  } catch {
    return false;
  }
}

function isSquaredLinearNode(node) {
  if (!node || node.type !== 'binary' || node.op !== '^') return false;
  if (node.right.type !== 'number' || !areNumbersEqual(node.right.value, 2)) return false;
  return nodeHasVarX(node.left) && isLinearWithConstant(node.left);
}

/**
 * Walk AST verifying all occurrences of `x` reside inside exactly one `(ax + b)^2` node.
 */
function inspectCompletedSquareAst(root) {
  let squaredNodes = 0;
  let strayX = false;

  function walk(node) {
    if (!node) return;
    if (isSquaredLinearNode(node)) {
      squaredNodes += 1;
      return; // Do not descend into the valid squared linear base
    }
    if (node.type === 'ident' && node.name === 'x') {
      strayX = true;
      return;
    }
    if (node.type === 'unary' || node.type === 'call') {
      walk(node.arg);
    } else if (node.type === 'binary') {
      walk(node.left);
      walk(node.right);
    }
  }

  walk(root);
  return { squaredNodes, strayX };
}

function countTopLevelAdditiveTerms(node) {
  if (!node) return 0;
  if (node.type === 'binary' && (node.op === '+' || node.op === '-')) {
    return countTopLevelAdditiveTerms(node.left) + countTopLevelAdditiveTerms(node.right);
  }
  return 1;
}

/**
 * Grade a student's completed-square answer.
 *
 * @param {string} rawInput
 * @param {ReturnType<typeof generateCompleteSquareQuestion>} question
 */
export function checkCompleteSquareAnswer(rawInput, question) {
  const raw = String(rawInput ?? '').trim();
  if (!raw) {
    return { valid: false, correct: false, message: 'Please enter the completed-square expression.' };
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

  const { squaredNodes, strayX } = inspectCompletedSquareAst(ast);
  if (squaredNodes === 0) {
    return {
      valid: true,
      correct: false,
      message: 'Remember to write your answer in completed-square form with a squared bracket, e.g. (x + 3)² − 5.',
    };
  }
  if (squaredNodes > 1 || strayX) {
    return {
      valid: true,
      correct: false,
      message: 'All x terms should be inside a single squared bracket, e.g. a(x + p)² + q.',
    };
  }

  if (!areExpressionsEquivalent(normalized, question.questionExpr, { variables: ['x'] })) {
    return {
      valid: true,
      correct: false,
      message: 'Not quite — try expanding your completed square to check if it matches the original quadratic.',
    };
  }

  const maxTerms = question.q.num === 0 ? 1 : 2;
  if (countTopLevelAdditiveTerms(ast) > maxTerms) {
    return {
      valid: true,
      correct: false,
      message: 'Almost! Simplify the constant terms outside the squared bracket.',
    };
  }

  return {
    valid: true,
    correct: true,
    message: 'Correct! That is the exact completed-square form.',
  };
}
