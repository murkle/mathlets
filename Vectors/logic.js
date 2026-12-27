/**
 * Pure question generation, exact 2D hexagon vector decomposition, GeoGebra
 * endpoint binding, and symbolic grading for Vectors (`Vectors/`).
 *
 * Uses exact vertex & edge-midpoint coordinates of the regular hexagon in the
 * GeoGebra construction (`V_0..V_6`, `M_1..M_6`) to compute exact rational
 * coefficients `u = p a + q b` for worked solutions and pure-JS grading.
 */

import { areExpressionsEquivalent, normalizeMathInput, parseExpression } from '../lib/math-eval.js';

export const LEVEL_LABELS = Object.freeze({
  0: 'Level 1 (Vertices)',
  1: 'Level 2 (Reversed Basis & Midpoints)',
});

const SQRT3 = Math.sqrt(3);

// Exact coordinates matching geogebra.xml regular hexagon
export const HEX_POINTS = Object.freeze({
  V_0: [1, 0.5],
  V_1: [0, 0.5],
  V_2: [1.5, 0.5 + SQRT3 / 2],
  V_3: [0.5, 0.5 + SQRT3 / 2], // Centre of hexagon
  V_4: [0, 0.5 + SQRT3],
  V_5: [-0.5, 0.5 + SQRT3 / 2],
  V_6: [1, 0.5 + SQRT3],
  M_1: [0.5, 0.5],
  M_2: [1.25, 0.5 + SQRT3 / 4],
  M_3: [1.25, 0.5 + (3 * SQRT3) / 4],
  M_4: [0.5, 0.5 + SQRT3],
  M_5: [-0.25, 0.5 + (3 * SQRT3) / 4],
  M_6: [-0.25, 0.5 + SQRT3 / 4],
});

function vecSub(p2, p1) {
  return [p2[0] - p1[0], p2[1] - p1[1]];
}

/**
 * Solve p*a + q*b = u in 2D and snap (p, q) to exact quarters/halves/integers.
 */
function solveVectorCoords(aVec, bVec, uVec) {
  const det = aVec[0] * bVec[1] - aVec[1] * bVec[0];
  if (Math.abs(det) < 1e-9) return null;
  const rawP = (uVec[0] * bVec[1] - uVec[1] * bVec[0]) / det;
  const rawQ = (aVec[0] * uVec[1] - aVec[1] * uVec[0]) / det;
  // All regular-hexagon vertex/midpoint combinations have denominator dividing 4
  const pNum = Math.round(rawP * 4);
  const qNum = Math.round(rawQ * 4);
  if (Math.abs(rawP - pNum / 4) > 1e-4 || Math.abs(rawQ - qNum / 4) > 1e-4) {
    return null;
  }
  return { p: reduceFrac(pNum, 4), q: reduceFrac(qNum, 4) };
}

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
  if (num === 0) return { num: 0, den: 1 };
  const g = gcd(num, den);
  return { num: num / g, den: den / g };
}

function formatVecTerm(f, varName, isFirst, { latex = true } = {}) {
  if (f.num === 0) return '';
  const neg = f.num < 0;
  const absN = Math.abs(f.num);
  const boldVar = latex ? `\\mathbf{${varName}}` : varName;

  let mag;
  if (f.den === 1) {
    mag = absN === 1 ? boldVar : `${absN}${boldVar}`;
  } else {
    mag = latex ? `\\frac{${absN}}{${f.den}}${boldVar}` : `(${absN}/${f.den})*${boldVar}`;
  }

  if (isFirst) return neg ? `-${mag}` : mag;
  return neg ? ` - ${mag}` : ` + ${mag}`;
}

function formatLinearCombo(p, q, { latex = true } = {}) {
  if (p.num === 0 && q.num === 0) return '0';
  const parts = [];
  if (p.num !== 0) parts.push(formatVecTerm(p, 'a', true, { latex }));
  if (q.num !== 0) parts.push(formatVecTerm(q, 'b', parts.length === 0, { latex }));
  return parts.join('');
}

/**
 * Generate a deterministic Vectors question.
 *
 * @param {import('../lib/random.js').SeededRandom} rng
 * @param {string | number} [level='0']
 */
export function generateVectorQuestion(rng, level = '0') {
  const lvl = Number.parseInt(String(level), 10) || 0;

  let aFrom;
  let aTo;
  let bFrom;
  let bTo;
  let uFrom;
  let uTo;
  let solved = null;

  for (let tries = 0; tries < 80; tries += 1) {
    let i = lvl <= 0 ? 1 : rng.int(1, 3);
    let j = lvl <= 0 ? 2 : rng.int(1, 2);
    if (i === j) j += 1;
    const pt1 = `V_${i}`;
    const pt2 = `V_${j}`;

    const swapA = lvl >= 1 && rng.next() < 0.5;
    const swapB = lvl >= 1 && rng.next() < 0.5;
    aFrom = swapA ? 'V_0' : pt1;
    aTo = swapA ? pt1 : 'V_0';
    bFrom = swapB ? 'V_0' : pt2;
    bTo = swapB ? pt2 : 'V_0';

    const ui = rng.int(1, 6);
    let uj = rng.int(1, 5);
    if (ui === uj) uj += 1;

    const useMid1 = lvl >= 1 && rng.next() < 0.35;
    const useMid2 = lvl >= 1 && rng.next() < 0.35;
    uFrom = `${useMid1 ? 'M' : 'V'}_${ui}`;
    uTo = `${useMid2 ? 'M' : 'V'}_${uj}`;

    const aVec = vecSub(HEX_POINTS[aTo], HEX_POINTS[aFrom]);
    const bVec = vecSub(HEX_POINTS[bTo], HEX_POINTS[bFrom]);
    const uVec = vecSub(HEX_POINTS[uTo], HEX_POINTS[uFrom]);

    if (Math.hypot(uVec[0], uVec[1]) < 1e-4) continue;
    const res = solveVectorCoords(aVec, bVec, uVec);
    if (res && (res.p.num !== 0 || res.q.num !== 0)) {
      solved = res;
      break;
    }
  }

  const { p, q } = solved;
  const answerExpr = formatLinearCombo(p, q, { latex: false });
  const answerLatex = formatLinearCombo(p, q, { latex: true });

  const hint =
    'Trace a path from the tail of u to the tip of u by moving along edges parallel to a and b (going against an arrow negates the vector).';
  const steps = [
    {
      note: 'Decompose the path from the start of u to its tip into steps along a and b:',
      latex: `\\mathbf{u} = ${answerLatex}`,
    },
  ];

  return {
    level: lvl,
    aFrom,
    aTo,
    bFrom,
    bTo,
    uFrom,
    uTo,
    p,
    q,
    answerExpr,
    answerLatex,
    hint,
    steps,
  };
}

/**
 * Update vector endpoints `A_1, A_2, B_1, B_2, U_1, U_2` on the GeoGebra hexagon.
 */
export function applyVectorQuestionToApplet(api, question) {
  if (!api || typeof api.evalCommand !== 'function') return;
  if (typeof api.setRepaintingActive === 'function') api.setRepaintingActive(false);
  api.evalCommand(`A_1=${question.aFrom}`);
  api.evalCommand(`A_2=${question.aTo}`);
  api.evalCommand(`B_1=${question.bFrom}`);
  api.evalCommand(`B_2=${question.bTo}`);
  api.evalCommand(`U_1=${question.uFrom}`);
  api.evalCommand(`U_2=${question.uTo}`);
  if (typeof api.setRepaintingActive === 'function') api.setRepaintingActive(true);
}

/**
 * Grade a student's vector combination in terms of `a` and `b`.
 *
 * @param {string} rawInput
 * @param {ReturnType<typeof generateVectorQuestion>} question
 */
export function checkVectorAnswer(rawInput, question) {
  const raw = String(rawInput ?? '').trim();
  if (!raw) {
    return { valid: false, correct: false, message: 'Please express u in terms of a and b (e.g. a + b or 2a - b).' };
  }

  // Case-insensitive for A/B, and strip optional "u ="
  const lowered = raw
    .replace(/^\s*u\s*=\s*/i, '')
    .replace(/\bA\b/g, 'a')
    .replace(/\bB\b/g, 'b')
    .replace(/([0-9)\s])A/g, '$1a')
    .replace(/([0-9)\s])B/g, '$1b');

  if (/\bu\b/i.test(lowered)) {
    return {
      valid: false,
      correct: false,
      message: 'Express u purely in terms of a and b (do not include u on the right-hand side).',
    };
  }

  const normalized = normalizeMathInput(lowered);
  try {
    parseExpression(normalized);
  } catch {
    return {
      valid: false,
      correct: false,
      message: 'Could not read that vector expression — try e.g. a + b, -a + 2b, or (1/2)a - b.',
    };
  }

  const equivalent = areExpressionsEquivalent(normalized, question.answerExpr, {
    variables: ['a', 'b'],
  });

  if (!equivalent) {
    return {
      valid: true,
      correct: false,
      message: 'Not quite — check the arrow directions on a, b, and u and trace the path again.',
    };
  }

  return {
    valid: true,
    correct: true,
    message: 'Correct! Your vector combination matches u exactly.',
  };
}
