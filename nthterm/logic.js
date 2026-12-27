/**
 * Pure question generation and answer verification for
 * nth Terms of Sequences (`nthterm/`).
 *
 * Covers all 7 sequence families from mathlets.co.uk/nthterm while fixing
 * original bugs (Case 1 allowing constant a = 0; Case 3 duplicating Case 1
 * instead of negative/harder linear gradients) and exposing 2 selectable levels:
 *   Level 0 (Linear):            cases 1, 3, 4 (arithmetic & half-step sequences)
 *   Level 1 (Quadratic & Mixed): cases 1–7 (linear, 2^n, n^2, n^2 ± 1, (n ± 1)^2, triangular)
 */

import { areNumbersEqual, evaluateExpression, normalizeMathInput, parseExpression } from '../lib/math-eval.js';

export const LEVEL_LABELS = Object.freeze({
  0: 'Level 1 (Linear)',
  1: 'Level 2 (Quadratic & Mixed)',
});

function formatTerm(val) {
  if (Number.isInteger(val)) return String(val);
  return String(Number(val.toFixed(4)));
}

function formatLinearN(a, b) {
  const parts = [];
  if (a === 1) parts.push('n');
  else if (a === -1) parts.push('-n');
  else parts.push(`${a}n`);
  if (b > 0) parts.push(` + ${b}`);
  else if (b < 0) parts.push(` - ${Math.abs(b)}`);
  return parts.join('');
}

/**
 * Generate a deterministic nth-term sequence question.
 *
 * @param {import('../lib/random.js').SeededRandom} rng
 * @param {string | number} [level='0']
 */
export function generateNthTermQuestion(rng, level = '0') {
  const lvl = Number.parseInt(String(level), 10) || 0;
  let caseId;
  if (lvl <= 0) {
    const linearPool = [1, 1, 3, 3, 4];
    caseId = linearPool[rng.int(0, linearPool.length - 1)];
  } else {
    caseId = rng.int(1, 7);
  }
  return buildNthTermCase(rng, caseId, lvl);
}

/**
 * Build a specific nth-term case (1..7), exported for deterministic testing.
 */
export function buildNthTermCase(rng, caseId, lvl = 0) {
  let answerExpr = '';
  let answerLatex = '';
  let hint = '';
  let steps = [];

  switch (caseId) {
    case 1: {
      // Easier linear: a*n + b with a in {-1, 1, 2, 3, 4} (never a = 0)
      const choices = [-1, 1, 2, 3, 4];
      const a = choices[rng.int(0, choices.length - 1)];
      const b = rng.int(-5, 5);
      answerExpr = `${a}*n + (${b})`;
      answerLatex = formatLinearN(a, b);
      const first = a + b;
      hint = `The common difference between consecutive terms is ${a}, so the rule starts with ${a === 1 ? 'n' : a === -1 ? '−n' : `${a}n`}.`;
      steps = [
        { note: `Common difference d = ${a}, so compare with ${a === 1 ? 'n' : a === -1 ? '-n' : `${a}n`}:`, latex: `\\text{1st term: } ${a}(1) ${b >= 0 ? `+ ${b}` : `- ${Math.abs(b)}`} = ${first}` },
        { note: 'nth term rule:', latex: `u_{n} = ${answerLatex}` },
      ];
      break;
    }

    case 2: {
      // 2^n or n^2
      if (rng.next() < 0.5) {
        answerExpr = '2^n';
        answerLatex = '2^{n}';
        hint = 'Each term doubles the previous term — look at powers of 2.';
        steps = [
          { note: 'The terms are powers of 2 (2¹, 2², 2³, …):', latex: 'u_{n} = 2^{n}' },
        ];
      } else {
        answerExpr = 'n^2';
        answerLatex = 'n^{2}';
        hint = 'Recognise the square numbers: 1², 2², 3², 4², 5².';
        steps = [
          { note: 'Each term is the square of its position n:', latex: 'u_{n} = n^{2}' },
        ];
      }
      break;
    }

    case 3: {
      // Harder linear with negative / steeper gradients (fixes original copy-paste bug)
      const choices = [-6, -5, -4, -3, -2, 5, 6];
      const a = choices[rng.int(0, choices.length - 1)];
      const b = rng.int(-8, 8);
      answerExpr = `${a}*n + (${b})`;
      answerLatex = formatLinearN(a, b);
      const first = a + b;
      hint = `The sequence changes by ${a} each step, so start with ${a}n and adjust to match the first term (${first}).`;
      steps = [
        { note: `Common difference d = ${a}, so try ${a}n and find the zeroth term (${b}):`, latex: `${a}(1) ${b >= 0 ? `+ ${b}` : `- ${Math.abs(b)}`} = ${first}` },
        { note: 'nth term rule:', latex: `u_{n} = ${answerLatex}` },
      ];
      break;
    }

    case 4: {
      // Fractional linear: ±n/2 + b
      const b = rng.int(-5, 5);
      const pos = rng.next() < 0.5;
      const bTail = b === 0 ? '' : b > 0 ? ` + ${b}` : ` - ${Math.abs(b)}`;
      answerExpr = pos ? `n/2 + (${b})` : `-n/2 + (${b})`;
      answerLatex = pos ? `\\frac{n}{2}${bTail}` : `-\\frac{n}{2}${bTail}`;
      const diff = pos ? '+0.5' : '−0.5';
      hint = `The common difference is ${diff} (= ${pos ? '1/2' : '−1/2'}), so start with ${pos ? 'n/2' : '−n/2'} (or ${pos ? '0.5n' : '−0.5n'}).`;
      steps = [
        { note: `Common difference is ${diff}:`, latex: `u_{n} = ${answerLatex}` },
      ];
      break;
    }

    case 5: {
      // n^2 + 1 or n^2 - 1
      const isPlus = rng.next() < 0.5;
      answerExpr = isPlus ? 'n^2 + 1' : 'n^2 - 1';
      answerLatex = isPlus ? 'n^{2} + 1' : 'n^{2} - 1';
      hint = `Compare each term with the square numbers 1, 4, 9, 16, 25.`;
      steps = [
        { note: `Each term is ${isPlus ? '1 more' : '1 less'} than n²:`, latex: `u_{n} = ${answerLatex}` },
      ];
      break;
    }

    case 6: {
      // (n + 1)^2 or (n - 1)^2
      const isPlus = rng.next() < 0.5;
      answerExpr = isPlus ? '(n + 1)^2' : '(n - 1)^2';
      answerLatex = isPlus ? '(n + 1)^{2}' : '(n - 1)^{2}';
      hint = 'All terms are square numbers, shifted by 1 position from n².';
      steps = [
        {
          note: isPlus ? 'Terms are 2², 3², 4², 5², 6²:' : 'Terms are 0², 1², 2², 3², 4²:',
          latex: `u_{n} = ${answerLatex} = ${isPlus ? 'n^{2} + 2n + 1' : 'n^{2} - 2n + 1'}`,
        },
      ];
      break;
    }

    case 7:
    default: {
      // Triangular numbers: n(n + 1)/2
      answerExpr = 'n*(n + 1)/2';
      answerLatex = '\\frac{n(n + 1)}{2}';
      hint = 'These are the triangular numbers — the second difference is constant (+1), so try ½n² + … or n(n + 1)/2.';
      steps = [
        { note: 'First differences are 2, 3, 4, 5 and second differences are 1 (so coefficient of n² is 1/2):', latex: 'u_{n} = \\frac{1}{2}n^{2} + \\frac{1}{2}n = \\frac{n(n + 1)}{2}' },
      ];
      break;
    }
  }

  const terms = [];
  for (let n = 1; n <= 8; n += 1) {
    terms.push(evaluateExpression(answerExpr, { n }));
  }

  const displayTerms = terms.slice(0, 5).map(formatTerm);
  const latex = `${displayTerms.join(',\\; ')},\\; \\ldots`;

  return {
    caseId,
    level: lvl,
    terms,
    displayTerms,
    latex,
    answerExpr,
    answerLatex,
    hint,
    steps,
  };
}

/**
 * Grade a student's nth-term formula by verifying terms n = 1..8.
 *
 * @param {string} rawInput
 * @param {ReturnType<typeof generateNthTermQuestion>} question
 */
export function checkNthTermAnswer(rawInput, question) {
  const raw = String(rawInput ?? '').trim();
  if (!raw) {
    return { valid: false, correct: false, message: 'Please enter a formula in terms of n.' };
  }

  const normalized = normalizeMathInput(raw);
  try {
    parseExpression(normalized);
  } catch {
    return {
      valid: false,
      correct: false,
      message: 'Could not read that formula — try something like 3n - 2, n^2 + 1, or n(n+1)/2.',
    };
  }

  // Detect common mistake of writing x instead of n
  if (/\bx\b/.test(normalized) && !/\bn\b/.test(normalized)) {
    return {
      valid: false,
      correct: false,
      message: 'Please use the variable n (not x) for the term position.',
    };
  }

  try {
    for (let n = 1; n <= 8; n += 1) {
      const userVal = evaluateExpression(normalized, { n });
      const expectedVal = question.terms[n - 1];
      if (!areNumbersEqual(userVal, expectedVal, 1e-6)) {
        const preview = [1, 2, 3]
          .map((k) => formatTerm(evaluateExpression(normalized, { n: k })))
          .join(', ');
        return {
          valid: true,
          correct: false,
          message: `Not quite — your formula gives ${preview}, … for n = 1, 2, 3.`,
        };
      }
    }
  } catch {
    return {
      valid: false,
      correct: false,
      message: 'Your formula should only use the variable n (e.g. 2n + 3 or 2^n).',
    };
  }

  return {
    valid: true,
    correct: true,
    message: 'Correct! Your formula generates the exact sequence.',
  };
}
