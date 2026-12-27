/**
 * Pure question generation, GeoGebra parabola plotting, and equivalence grading
 * for Quadratic Graphs (`QuadraticGraphs/`).
 *
 * Covers both original parabola families:
 *   Type 1 (Factored / Roots): y = ±(x - a)(x - b)
 *   Type 2 (Vertex form):      y = ±(x - d)^2 + e
 */

import { areExpressionsEquivalent, normalizeMathInput, parseExpression } from '../lib/math-eval.js';

const VERTEX_COORDS = Object.freeze([0, 0, 0, 0, 0, 0, 1, -1, 2, -2, 3, -3, 4, -4]);

function formatExpandedQuad(A, B, C, { latex = true } = {}) {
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

function formatRootFactor(r) {
  if (r === 0) return 'x';
  return r > 0 ? `(x - ${r})` : `(x + ${Math.abs(r)})`;
}

/**
 * Generate a deterministic Quadratic Graphs question.
 *
 * @param {import('../lib/random.js').SeededRandom} rng
 */
export function generateQuadraticGraphQuestion(rng) {
  const c = rng.next() < 0.5 ? -1 : 1;
  const signPrefix = c < 0 ? '-' : '';

  if (rng.next() < 0.5) {
    // Type 1: c * (x - a) * (x - b)
    const a = rng.int(-4, 4);
    const b = rng.int(-4, 4);
    const A = c;
    const B = -c * (a + b);
    const C = c * a * b;
    const expandedLatex = formatExpandedQuad(A, B, C, { latex: true });
    const answerExpr = formatExpandedQuad(A, B, C, { latex: false });

    const factoredLatex =
      a === b
        ? a === 0
          ? `${signPrefix}x^{2}`
          : `${signPrefix}${formatRootFactor(a)}^{2}`
        : `${signPrefix}${formatRootFactor(a)}${formatRootFactor(b)}`;

    const direction = c > 0 ? 'opens upwards (+x²)' : 'opens downwards (−x²)';
    const hint =
      a === b
        ? `The parabola ${direction} and touches the x-axis at x = ${a}.`
        : `The parabola ${direction} and crosses the x-axis at x = ${a} and x = ${b}.`;

    const steps = [
      {
        note: a === b ? `Repeated root at x = ${a} and ${direction}:` : `Read x-intercepts x = ${a}, x = ${b} (${direction}):`,
        latex: `y = ${factoredLatex}`,
      },
      { note: 'Equivalent expanded form:', latex: `y = ${expandedLatex}` },
    ];

    return {
      type: 1,
      c,
      p1: a,
      p2: b,
      listCmd: `list = {${c}, ${a}, ${b}}`,
      answerExpr,
      answerLatex: factoredLatex,
      expandedLatex,
      hint,
      steps,
    };
  }

  // Type 2: c * (x - d)^2 + e
  const d = VERTEX_COORDS[rng.int(0, VERTEX_COORDS.length - 1)];
  const e = VERTEX_COORDS[rng.int(0, VERTEX_COORDS.length - 1)];
  const A = c;
  const B = -2 * c * d;
  const C = c * d * d + e;
  const expandedLatex = formatExpandedQuad(A, B, C, { latex: true });
  const answerExpr = formatExpandedQuad(A, B, C, { latex: false });

  const sqPart = d === 0 ? `${signPrefix}x^{2}` : `${signPrefix}${formatRootFactor(d)}^{2}`;
  const ePart = e === 0 ? '' : e > 0 ? ` + ${e}` : ` - ${Math.abs(e)}`;
  const vertexLatex = `${sqPart}${ePart}`;

  const direction = c > 0 ? 'minimum (opens upwards, +x²)' : 'maximum (opens downwards, −x²)';
  const hint = `Locate the turning point (vertex) at (${d}, ${e}) and note it is a ${direction}.`;

  const steps = [
    { note: `Vertex at (${d}, ${e}) with ${direction}:`, latex: `y = ${vertexLatex}` },
    { note: 'Equivalent expanded form:', latex: `y = ${expandedLatex}` },
  ];

  return {
    type: 2,
    c,
    p1: d,
    p2: e,
    listCmd: `list = {${c}, ${d}, ${e}}`,
    answerExpr,
    answerLatex: vertexLatex,
    expandedLatex,
    hint,
    steps,
  };
}

/**
 * Initialize helper functions `f_1` and `f_2` on the GeoGebra applet once.
 */
export function initQuadraticApplet(api) {
  if (!api || typeof api.evalCommand !== 'function') return;
  api.evalCommand('list={1,0,0}');
  api.evalCommand('f_1(x)=Element[list,1]*(x-Element[list,2])*(x-Element[list,3])');
  api.evalCommand('f_2(x)=Element[list,1]*(x-Element[list,2])^2 + Element[list,3]');
  if (typeof api.setVisible === 'function') api.setVisible('f', false);
  if (typeof api.setLineThickness === 'function') {
    api.setLineThickness('f_1', 4);
    api.setLineThickness('f_2', 4);
  }
  if (typeof api.setColor === 'function') {
    api.setColor('f_1', 214, 58, 47);
    api.setColor('f_2', 214, 58, 47);
  }
}

/**
 * Display the target quadratic curve on the GeoGebra applet and hide any previous attempt.
 */
export function applyQuadraticGraphToApplet(api, question) {
  if (!api || typeof api.evalCommand !== 'function') return;
  if (typeof api.setRepaintingActive === 'function') api.setRepaintingActive(false);
  if (typeof api.setFixed === 'function') {
    api.setFixed('f_1', false);
    api.setFixed('f_2', false);
  }
  if (typeof api.setVisible === 'function') {
    api.setVisible('f_1', false);
    api.setVisible('f_2', false);
    api.setVisible('input1', false);
  }
  api.evalCommand(question.listCmd);
  if (typeof api.setVisible === 'function') {
    api.setVisible(question.type === 1 ? 'f_1' : 'f_2', true);
  }
  if (typeof api.setFixed === 'function') {
    api.setFixed('f_1', true);
    api.setFixed('f_2', true);
  }
  if (typeof api.setRepaintingActive === 'function') api.setRepaintingActive(true);
}

/**
 * Plot the student's submitted quadratic attempt in blue for visual comparison.
 */
export function plotStudentQuadraticAttempt(api, exprString) {
  if (!api || typeof api.evalCommand !== 'function' || !exprString) return;
  try {
    if (typeof api.setErrorDialogsActive === 'function') api.setErrorDialogsActive(false);
    if (typeof api.setRepaintingActive === 'function') api.setRepaintingActive(false);
    if (typeof api.deleteObject === 'function') api.deleteObject('input1');
    const ok = api.evalCommand(`input1(x) = ${exprString}`);
    if (ok) {
      if (typeof api.setColor === 'function') api.setColor('input1', 29, 78, 216);
      if (typeof api.setLineThickness === 'function') api.setLineThickness('input1', 3);
      if (typeof api.setVisible === 'function') api.setVisible('input1', true);
      if (typeof api.setFixed === 'function') api.setFixed('input1', true);
    }
    if (typeof api.setRepaintingActive === 'function') api.setRepaintingActive(true);
  } catch {
    if (typeof api.setRepaintingActive === 'function') api.setRepaintingActive(true);
  }
}

/**
 * Grade a student's quadratic RHS expression (with or without leading `y =`).
 *
 * @param {string} rawInput
 * @param {ReturnType<typeof generateQuadraticGraphQuestion>} question
 */
export function checkQuadraticGraphAnswer(rawInput, question) {
  const raw = String(rawInput ?? '').trim();
  if (!raw) {
    return { valid: false, correct: false, message: 'Please enter the equation of the parabola.' };
  }

  const normalized = normalizeMathInput(raw);
  try {
    parseExpression(normalized);
  } catch {
    return {
      valid: false,
      correct: false,
      message: 'Could not read that expression — try e.g. (x - 2)(x + 1), (x - 1)^2 - 3, or x^2 - 2x - 2.',
    };
  }

  const equivalent = areExpressionsEquivalent(normalized, question.answerExpr, {
    variables: ['x'],
  });

  if (!equivalent) {
    return {
      valid: true,
      correct: false,
      plotExpr: normalized,
      message: 'Not quite — compare your blue curve with the red parabola and check the sign of x², the vertex, or the roots.',
    };
  }

  return {
    valid: true,
    correct: true,
    message: 'Correct! Your equation matches the red parabola exactly.',
  };
}
