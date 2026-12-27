/**
 * Pure question generation, GeoGebra curve binding, and function-transformation
 * equivalence grading for Graph Transformations (`GraphTransformations/`).
 *
 * Level 0 (GCSE): cases 1–8 (reflections, stretches, translations)
 * Level 1 (C3):   cases 9–13 (modulus transformations & inverse f^{-1}(x))
 */

import { areNumbersEqual, evaluateExpression, normalizeMathInput, parseExpression } from '../lib/math-eval.js';

export const INVERSE_FUNCTION_TOKEN = '__INVERSE_F__';

export const LEVEL_LABELS = Object.freeze({
  0: 'Level 1 (GCSE)',
  1: 'Level 2 (C3 — Modulus & Inverse)',
});

const BASE_FUNCTIONS = Object.freeze([
  '(x-a)^2-b',
  '4/(x-a)',
  'sin(x-0.2)+a',
  '(1-x/a)*(1-x/b)*(1-x/c)',
]);

function randSign(rng) {
  return rng.next() < 0.5 ? -1 : 1;
}

/**
 * Generate a deterministic Graph Transformations question.
 *
 * @param {import('../lib/random.js').SeededRandom} rng
 * @param {string | number} [level='0']
 */
export function generateGraphTransformQuestion(rng, level = '0') {
  const lvl = Number.parseInt(String(level), 10) || 0;
  let a = rng.int(1, 3) * randSign(rng);
  let b = rng.int(1, 3) * randSign(rng);
  const c = Number(((0.25 + rng.next() * 0.7) * randSign(rng)).toFixed(3));
  const d = rng.int(1, 3) * randSign(rng);
  const eps = Number((rng.next() / 1000).toFixed(6));

  let caseId;
  if (lvl <= 0) {
    caseId = rng.int(1, 8);
  } else {
    a = Number((((rng.next() + 0.4) / 2) * randSign(rng)).toFixed(3));
    b = rng.int(1, 3);
    caseId = rng.int(9, 13);
  }

  const funcIndex = rng.int(0, BASE_FUNCTIONS.length - 1);
  const baseFunc = BASE_FUNCTIONS[funcIndex];

  return buildGraphTransformCase({ caseId, lvl, a, b, c, d, eps, baseFunc });
}

/**
 * Build a specific Graph Transformations case (1..13), exported for unit tests.
 */
export function buildGraphTransformCase({ caseId, lvl = 0, a = 2, b = 1, c = 0.6, d = 2, eps = 0.0003, baseFunc = BASE_FUNCTIONS[0] }) {
  let ggbCmd = '';
  let answerExpr = '';
  let answerLatex = '';
  let isInverse = false;
  let hint = '';
  let steps = [];

  switch (caseId) {
    case 1:
      ggbCmd = 'g(x)=f(-x)';
      answerExpr = 'f(-x)';
      answerLatex = 'f(-x)';
      hint = 'The red curve is a reflection of y = f(x) in the y-axis.';
      steps = [{ note: 'Reflection in the y-axis replaces x with −x:', latex: 'y = f(-x)' }];
      break;

    case 2:
      ggbCmd = 'g(x)=-f(x)';
      answerExpr = '-f(x)';
      answerLatex = '-f(x)';
      hint = 'The red curve is a reflection of y = f(x) in the x-axis.';
      steps = [{ note: 'Reflection in the x-axis negates the output y:', latex: 'y = -f(x)' }];
      break;

    case 3:
      ggbCmd = 'g(x)=f(2x)';
      answerExpr = 'f(2*x)';
      answerLatex = 'f(2x)';
      hint = 'Horizontal stretch parallel to the x-axis with scale factor 1/2 (squashed towards the y-axis).';
      steps = [{ note: 'Horizontal stretch scale factor 1/2 multiplies x by 2 inside the bracket:', latex: 'y = f(2x)' }];
      break;

    case 4:
      ggbCmd = 'g(x)=f(x/2)';
      answerExpr = 'f(x/2)';
      answerLatex = 'f\\left(\\frac{x}{2}\\right)';
      hint = 'Horizontal stretch parallel to the x-axis with scale factor 2 (stretched away from the y-axis).';
      steps = [{ note: 'Horizontal stretch scale factor 2 divides x by 2 inside the bracket:', latex: 'y = f\\left(\\frac{x}{2}\\right)' }];
      break;

    case 5:
      ggbCmd = 'g(x)=2f(x)';
      answerExpr = '2*f(x)';
      answerLatex = '2f(x)';
      hint = 'Vertical stretch parallel to the y-axis with scale factor 2.';
      steps = [{ note: 'Vertical stretch scale factor 2 multiplies f(x) by 2:', latex: 'y = 2f(x)' }];
      break;

    case 6:
      ggbCmd = 'g(x)=f(x)/2';
      answerExpr = 'f(x)/2';
      answerLatex = '\\frac{1}{2}f(x)';
      hint = 'Vertical stretch parallel to the y-axis with scale factor 1/2.';
      steps = [{ note: 'Vertical stretch scale factor 1/2 multiplies f(x) by 1/2:', latex: 'y = \\frac{1}{2}f(x) = \\frac{f(x)}{2}' }];
      break;

    case 7: {
      const sign = d > 0 ? '+' : '-';
      const absD = Math.abs(d);
      ggbCmd = `g(x)=f(x)+(${d})`;
      answerExpr = `f(x) ${sign} ${absD}`;
      answerLatex = `f(x) ${sign} ${absD}`;
      hint = d > 0 ? `Translated vertically UP by ${absD} units.` : `Translated vertically DOWN by ${absD} units.`;
      steps = [
        { note: `Vertical translation by ${d > 0 ? `+${absD}` : `−${absD}`} adds ${d} outside f(x):`, latex: `y = ${answerLatex}` },
      ];
      break;
    }

    case 8: {
      // g(x) = f(x - d) shifts right by d when d > 0, left by |d| when d < 0
      const innerSign = d > 0 ? '-' : '+';
      const absD = Math.abs(d);
      ggbCmd = `g(x)=f(x-(${d}))`;
      answerExpr = `f(x ${innerSign} ${absD})`;
      answerLatex = `f(x ${innerSign} ${absD})`;
      hint = d > 0 ? `Translated horizontally RIGHT by ${absD} units (remember inside the bracket goes the opposite way!).` : `Translated horizontally LEFT by ${absD} units (remember inside the bracket goes the opposite way!).`;
      steps = [
        { note: `Horizontal shift ${d > 0 ? `right by ${absD}` : `left by ${absD}`}:`, latex: `y = ${answerLatex}` },
      ];
      break;
    }

    case 9:
      ggbCmd = 'g(x)=f(abs(x))';
      answerExpr = 'f(abs(x))';
      answerLatex = 'f(|x|)';
      hint = 'The right half (x ≥ 0) is kept and reflected across the y-axis onto x < 0 — where does the modulus go?';
      steps = [{ note: 'Replacing x with |x| reflects the x ≥ 0 branch in the y-axis:', latex: 'y = f(|x|)' }];
      break;

    case 10:
      ggbCmd = 'g(x)=abs(f(x))';
      answerExpr = 'abs(f(x))';
      answerLatex = '|f(x)|';
      hint = 'Any part of y = f(x) below the x-axis is reflected upwards so y ≥ 0 everywhere.';
      steps = [{ note: 'Taking the modulus of the output reflects negative y-values above the x-axis:', latex: 'y = |f(x)|' }];
      break;

    case 11:
      ggbCmd = 'g(x)=-f(abs(x))';
      answerExpr = '-f(abs(x))';
      answerLatex = '-f(|x|)';
      hint = 'Symmetric about the y-axis (like f(|x|)), AND reflected vertically in the x-axis.';
      steps = [{ note: 'First take f(|x|), then reflect in the x-axis:', latex: 'y = -f(|x|)' }];
      break;

    case 12:
      ggbCmd = 'g(x)=-abs(f(x))';
      answerExpr = '-abs(f(x))';
      answerLatex = '-|f(x)|';
      hint = 'The entire red curve lies on or below the x-axis (y ≤ 0 everywhere).';
      steps = [{ note: 'Take |f(x)| and reflect in the x-axis so all outputs are ≤ 0:', latex: 'y = -|f(x)|' }];
      break;

    case 13:
    default:
      ggbCmd = 'g(x)=100+0.123';
      answerExpr = INVERSE_FUNCTION_TOKEN;
      answerLatex = 'f^{-1}(x)';
      isInverse = true;
      hint = 'Notice the red curve is a reflection of y = f(x) in the diagonal line y = x!';
      steps = [{ note: 'Reflection in the line y = x produces the inverse function:', latex: 'y = f^{-1}(x)' }];
      break;
  }

  return {
    caseId,
    level: lvl,
    a,
    b,
    c,
    d,
    eps,
    baseFunc,
    ggbCmd,
    answerExpr,
    answerLatex,
    isInverse,
    hint,
    steps,
  };
}

/**
 * Apply the base curve f(x) and red transformed curve g(x) (or inversef) to GeoGebra.
 */
export function applyGraphTransformToApplet(api, question) {
  if (!api || typeof api.evalCommand !== 'function') return;
  if (typeof api.setRepaintingActive === 'function') api.setRepaintingActive(false);

  api.evalCommand(`a=${question.a}`);
  api.evalCommand(`b=${question.b}`);
  api.evalCommand(`c=${question.c}`);
  api.evalCommand(`d=${question.d}`);
  api.evalCommand(`f(x)=${question.eps}+${question.baseFunc}`);

  if (typeof api.setFixed === 'function') api.setFixed('g', false);
  if (typeof api.setVisible === 'function') {
    api.setVisible('inversef', Boolean(question.isInverse));
    api.setVisible('input1', false);
  }
  api.evalCommand(question.ggbCmd);
  if (typeof api.setFixed === 'function') api.setFixed('g', true);
  if (typeof api.setLayer === 'function') {
    api.setLayer('f', 1);
    api.setLayer('g', 0);
  }
  if (typeof api.setRepaintingActive === 'function') api.setRepaintingActive(true);
}

/**
 * Plot the student's submitted transformation in blue on the GeoGebra graph.
 */
export function plotStudentTransformAttempt(api, exprString) {
  if (!api || typeof api.evalCommand !== 'function' || !exprString) return;
  try {
    if (typeof api.setErrorDialogsActive === 'function') api.setErrorDialogsActive(false);
    if (typeof api.setFixed === 'function') api.setFixed('input1', false);
    const ok = api.evalCommand(`input1(x) = ${exprString}`);
    if (ok) {
      if (typeof api.setColor === 'function') api.setColor('input1', 29, 78, 216);
      if (typeof api.setVisible === 'function') api.setVisible('input1', true);
      if (typeof api.setFixed === 'function') api.setFixed('input1', true);
    }
  } catch {
    // Ignore preview plot failure
  }
}

/* -------------------------------------------------------------------------- */
/* Pure-JS transformation expression normalizer & probe evaluator             */
/* -------------------------------------------------------------------------- */

/**
 * Convert modulus bars `|expr|` and `\left|expr\right|` to `abs(expr)`.
 */
function convertModulusBars(raw) {
  let s = String(raw ?? '')
    .replace(/\\left\s*\|/g, '|')
    .replace(/\\right\s*\|/g, '|')
    .replace(/\\lvert/g, '|')
    .replace(/\\rvert/g, '|');

  // Replace innermost |...| pairs iteratively
  for (let pass = 0; pass < 4; pass += 1) {
    const next = s.replace(/\|([^|]+)\|/g, 'abs($1)');
    if (next === s) break;
    s = next;
  }
  return s;
}

/**
 * Substitute `f(<arg>)` with a fixed asymmetric probe function F(u) so we can
 * test functional identity purely in JS.
 */
function expandProbeF(expr) {
  let s = expr;
  for (let pass = 0; pass < 4; pass += 1) {
    const match = /(?<![a-zA-Z])f\s*\(/i.exec(s);
    if (!match) break;
    const idx = match.index;
    const openIdx = s.indexOf('(', idx);
    let depth = 0;
    let closeIdx = -1;
    for (let i = openIdx; i < s.length; i += 1) {
      if (s[i] === '(') depth += 1;
      else if (s[i] === ')') {
        depth -= 1;
        if (depth === 0) {
          closeIdx = i;
          break;
        }
      }
    }
    if (closeIdx === -1) return null;
    const inner = s.slice(openIdx + 1, closeIdx);
    const replacement = `(sin(1.3*(${inner}) + 0.4) + 0.17*(${inner})^2 - 0.5)`;
    s = s.slice(0, idx) + replacement + s.slice(closeIdx + 1);
  }
  return s;
}

const PROBE_X = [-2.4, -1.1, -0.35, 0.45, 1.3, 2.7];

/**
 * Grade a student's graph transformation expression in terms of f(x).
 *
 * @param {string} rawInput
 * @param {ReturnType<typeof generateGraphTransformQuestion>} question
 */
export function checkGraphTransformAnswer(rawInput, question) {
  const raw = String(rawInput ?? '').trim();
  if (!raw) {
    return { valid: false, correct: false, message: 'Please enter the equation in terms of f(x) (e.g. f(x + 2) or 2f(x)).' };
  }

  const compact = raw.replace(/\s+/g, '').toLowerCase();
  const claimedInverse =
    raw === INVERSE_FUNCTION_TOKEN ||
    compact === 'f^-1(x)' ||
    compact === 'f^{-1}(x)' ||
    compact === 'y=f^-1(x)' ||
    compact === 'y=f^{-1}(x)' ||
    compact === 'f⁻¹(x)' ||
    compact === 'inverse';

  if (claimedInverse) {
    if (question.isInverse) {
      return {
        valid: true,
        correct: true,
        message: 'Correct! Reflecting y = f(x) in the line y = x gives the inverse function y = f⁻¹(x).',
      };
    }
    return {
      valid: true,
      correct: false,
      message: 'This red curve is not the inverse f⁻¹(x) — look for a modulus or reflection transformation.',
    };
  }

  if (question.isInverse) {
    return {
      valid: true,
      correct: false,
      message: 'Not quite — check symmetry in the line y = x! Click "Inverse f⁻¹(x)" if it is the inverse.',
    };
  }

  // Convert modulus bars before normalizeMathInput
  const withAbs = convertModulusBars(raw);
  const normalized = normalizeMathInput(withAbs);

  if (/(?<![a-zA-Z])g\s*\(/i.test(normalized)) {
    return {
      valid: false,
      correct: false,
      message: 'Write your answer in terms of f(x), not g(x).',
    };
  }

  if (!/(?<![a-zA-Z])f\s*\(/i.test(normalized)) {
    return {
      valid: false,
      correct: false,
      message: 'Your answer must be written in terms of f(x), e.g. f(x - 2), 2f(x), or |f(x)|.',
    };
  }

  const userProbe = expandProbeF(normalized);
  const expectedProbe = expandProbeF(question.answerExpr);

  if (!userProbe || !expectedProbe) {
    return {
      valid: false,
      correct: false,
      message: 'Could not read your brackets around f(...) — please check your entry.',
    };
  }

  try {
    parseExpression(userProbe);
  } catch {
    return {
      valid: false,
      correct: false,
      message: 'Could not read that expression — try e.g. f(x + 2), -f(x), or |f(x)|.',
    };
  }

  let matched = true;
  for (const x of PROBE_X) {
    try {
      const u = evaluateExpression(userProbe, { x });
      const e = evaluateExpression(expectedProbe, { x });
      if (!areNumbersEqual(u, e, 1e-5)) {
        matched = false;
        break;
      }
    } catch {
      matched = false;
      break;
    }
  }

  if (!matched) {
    return {
      valid: true,
      correct: false,
      plotExpr: normalized,
      message: 'Not quite — compare your blue curve with the red target curve and try again.',
    };
  }

  return {
    valid: true,
    correct: true,
    message: 'Correct! Your transformation matches the red curve exactly.',
  };
}
