/**
 * Pure question generation, GeoGebra vertex placement, and grading for
 * Geometric Transformations (`Transformations/`).
 *
 * Covers all 6 modes from mathlets.co.uk/Transformations:
 *   0: Translation (uses JLM column vector instead of legacy png/ images)
 *   1: Reflection
 *   2: Enlargement / Dilation
 *   3: Rotation
 *   4: KS3 Mixed
 *   5: GCSE Mixed (default)
 */

export const LEVEL_LABELS = Object.freeze({
  0: 'Translation',
  1: 'Reflection',
  2: 'Enlargement',
  3: 'Rotation',
  4: 'KS3 (Mixed)',
  5: 'GCSE (Mixed)',
});

const MODES = Object.freeze(['translation', 'reflection', 'enlargement', 'rotation']);

const REFLECTION_LINES = Object.freeze([
  { expr: 'y=x', latex: 'y = x' },
  { expr: 'y=-x', latex: 'y = -x' },
  { expr: 'x=0', latex: 'x = 0 \\; (y\\text{-axis})' },
  { expr: 'y=0', latex: 'y = 0 \\; (x\\text{-axis})' },
  { expr: 'y=x+0.5', latex: 'y = x + 0.5' },
  { expr: 'y=-x+0.5', latex: 'y = -x + 0.5' },
  { expr: 'x=0.5', latex: 'x = 0.5' },
  { expr: 'y=0.5', latex: 'y = 0.5' },
]);

function randomCoord(rng, bound, allowHalves) {
  if (allowHalves) {
    return rng.int(-bound * 2, bound * 2) / 2;
  }
  return rng.int(-bound, bound);
}

/**
 * Generate a deterministic Transformations question specification.
 *
 * @param {import('../lib/random.js').SeededRandom} rng
 * @param {string | number} [level='5']
 */
export function generateTransformationQuestion(rng, level = '5') {
  const parsed = Number.parseInt(String(level), 10);
  const lvl = Number.isInteger(parsed) && parsed >= 0 && parsed <= 5 ? parsed : 5;

  const scaleFactors = lvl === 4 ? [0.5, 2, 3] : [-1, -0.5, 0.5, 1.5, 2, 3];
  const sf = scaleFactors[rng.int(0, scaleFactors.length - 1)];

  const angles = lvl === 4 ? [180] : [90, -90, 180, 180];
  const angle = angles[rng.int(0, angles.length - 1)];

  const lineObj = REFLECTION_LINES[rng.int(0, REFLECTION_LINES.length - 1)];

  let xoffset = 0;
  let yoffset = 0;
  while (xoffset === 0 && yoffset === 0) {
    xoffset = rng.int(-5, 5);
    yoffset = rng.int(-5, 5);
  }

  const transformationType = lvl < 4 ? lvl : rng.int(0, 3);
  const mode = MODES[transformationType];

  let promptText = '';
  let promptLatex = null;
  let hint = '';
  let steps = [];

  if (mode === 'translation') {
    promptText = 'Drag A′, B′, C′, D′ to translate ABCD by the column vector:';
    promptLatex = `\\begin{pmatrix} ${xoffset} \\\\ ${yoffset} \\end{pmatrix}`;
    const hDir = xoffset === 0 ? '0 horizontally' : xoffset > 0 ? `${xoffset} units right` : `${Math.abs(xoffset)} units left`;
    const vDir = yoffset === 0 ? '0 vertically' : yoffset > 0 ? `${yoffset} units up` : `${Math.abs(yoffset)} units down`;
    hint = `Move every vertex (A, B, C, D) ${hDir} and ${vDir}.`;
    steps = [
      { note: `Shift each vertex ${hDir} and ${vDir}:`, latex: `(x, y) \\mapsto (x ${xoffset >= 0 ? `+ ${xoffset}` : `- ${Math.abs(xoffset)}`},\\; y ${yoffset >= 0 ? `+ ${yoffset}` : `- ${Math.abs(yoffset)}`})` },
    ];
  } else if (mode === 'reflection') {
    promptText = 'Drag A′, B′, C′, D′ to reflect ABCD in the dashed mirror line:';
    promptLatex = lineObj.latex;
    hint = 'Each image vertex sits on the opposite side of the mirror line at the exact same perpendicular distance.';
    steps = [
      { note: 'Measure perpendicularly from each vertex to the mirror line and repeat the same distance on the far side:', latex: `\\text{Mirror line: } ${lineObj.latex}` },
    ];
  } else if (mode === 'enlargement') {
    promptText = `Drag A′, B′, C′, D′ to enlarge ABCD by scale factor ${sf} about centre O.`;
    promptLatex = `k = ${sf}`;
    hint =
      sf < 0
        ? `Multiply each vector from O to a vertex by ${sf} — a negative scale factor sends each vertex to the opposite side of O.`
        : `Multiply the horizontal and vertical distances from centre O to each vertex by ${sf}.`;
    steps = [
      { note: 'Vector rule from centre of enlargement O:', latex: `\\overrightarrow{OP'} = ${sf}\\,\\overrightarrow{OP}` },
    ];
  } else {
    const dir = angle > 0 ? 'anticlockwise' : 'clockwise';
    const absAngle = Math.abs(angle);
    promptText = `Drag A′, B′, C′, D′ to rotate ABCD ${absAngle}° ${dir} about centre O.`;
    promptLatex = `${absAngle}^{\\circ}\\;\\text{${dir}}`;
    hint =
      absAngle === 180
        ? 'A 180° rotation sends each vertex directly through O to the opposite side at the same distance.'
        : `Track the vector from O to each vertex: a 90° ${dir} turn swaps horizontal and vertical steps.`;
    steps = [
      { note: `Rotate each vector from O by ${absAngle}° ${dir}:`, latex: `\\text{Centre } O,\\; \\theta = ${absAngle}^{\\circ}\\;\\text{${dir}}` },
    ];
  }

  return {
    level: lvl,
    transformationType,
    mode,
    sf,
    angle,
    line: lineObj.expr,
    lineLatex: lineObj.latex,
    xoffset,
    yoffset,
    promptText,
    promptLatex,
    hint,
    steps,
    initialVertices: null,
  };
}

/**
 * Configure the GeoGebra applet for the generated transformation and place
 * valid non-self-intersecting vertices A, B, C, D (plus centre O and draggable A'B'C'D').
 */
export function applyTransformationToApplet(api, question, rng) {
  if (!api || typeof api.evalCommand !== 'function') return null;

  if (typeof api.setRepaintingActive === 'function') api.setRepaintingActive(false);

  api.evalCommand(`transformationtype=${question.transformationType + 1}`);

  if (question.mode === 'enlargement') {
    if (typeof api.setVisible === 'function') {
      api.setVisible('line', false);
      api.setVisible('O', true);
    }
    api.evalCommand(`sf=${question.sf}`);
  } else if (question.mode === 'rotation') {
    if (typeof api.setVisible === 'function') {
      api.setVisible('line', false);
      api.setVisible('O', true);
    }
    api.evalCommand(`angle=${question.angle}°`);
  } else if (question.mode === 'translation') {
    if (typeof api.setVisible === 'function') {
      api.setVisible('line', false);
      api.setVisible('O', false);
    }
    api.evalCommand(`V_{end}=(${question.xoffset / 2},${question.yoffset / 2})`);
  } else {
    if (typeof api.setVisible === 'function') {
      api.setVisible('line', true);
      api.setVisible('O', false);
    }
    if (typeof api.setFixed === 'function') api.setFixed('line', false);
    api.evalCommand(`line:${question.line}`);
    if (typeof api.setFixed === 'function') api.setFixed('line', true);
  }

  // Randomize A, B, C, D, O deterministically until valid & onscreen
  const vertices = ['A', 'B', 'C', 'D', 'O'];
  if (typeof api.setFixed === 'function') {
    for (const v of vertices) api.setFixed(v, false);
  }

  let variance = 4;
  let varianceO = 3;
  let allowHalves = true;
  if (question.transformationType === 2 && question.sf === 3) {
    variance = 2;
    varianceO = 0;
  }
  if (question.transformationType === 2 && !Number.isInteger(question.sf)) {
    allowHalves = false;
  }

  let coords = { xA: 0, yA: 0, xB: 2, yB: 0, xC: 2, yC: 2, xD: 0, yD: 2, xO: 0, yO: 0 };

  for (let tries = 0; tries < 250; tries += 1) {
    const xA = randomCoord(rng, variance, allowHalves);
    const yA = randomCoord(rng, variance, allowHalves);
    const xB = randomCoord(rng, variance, allowHalves);
    const yB = randomCoord(rng, variance, allowHalves);
    const xC = randomCoord(rng, variance, allowHalves);
    const yC = randomCoord(rng, variance, allowHalves);
    const xD = randomCoord(rng, variance, allowHalves);
    const yD = randomCoord(rng, variance, allowHalves);
    const onVertex = rng.next() <= 0.2;
    const xO = onVertex ? xA : randomCoord(rng, varianceO, allowHalves);
    const yO = onVertex ? yA : randomCoord(rng, varianceO, allowHalves);

    if (typeof api.setCoords === 'function') {
      api.setCoords('A', xA, yA);
      api.setCoords('B', xB, yB);
      api.setCoords('C', xC, yC);
      api.setCoords('D', xD, yD);
      api.setCoords('O', xO, yO);
    }

    const selfInt = typeof api.getValue === 'function' ? api.getValue('selfintersecting') : 0;
    const colin = typeof api.getValue === 'function' ? api.getValue('colinear') : 0;
    const onScr = typeof api.getValue === 'function' ? api.getValue('onscreen') : 1;
    const undefAng = typeof api.getValue === 'function' ? api.getValue('anglesundefined') : 0;

    coords = { xA, yA, xB, yB, xC, yC, xD, yD, xO, yO };
    if (selfInt !== 1 && colin <= 0 && onScr !== 0 && undefAng <= 0) {
      break;
    }
  }

  if (typeof api.setFixed === 'function') {
    for (const v of vertices) api.setFixed(v, true);
  }
  resetDraggableVertices(api, coords);

  if (typeof api.setRepaintingActive === 'function') api.setRepaintingActive(true);
  return coords;
}

/**
 * Reset the draggable vertices A', B', C', D' back to the starting shape ABCD.
 */
export function resetDraggableVertices(api, coords) {
  if (!api || !coords || typeof api.setCoords !== 'function') return;
  api.setCoords("A'", coords.xA, coords.yA);
  api.setCoords("B'", coords.xB, coords.yB);
  api.setCoords("C'", coords.xC, coords.yC);
  api.setCoords("D'", coords.xD, coords.yD);
}

/**
 * Grade the user's dragged quadrilateral from `transformationcorrect` (0..4).
 */
export function checkTransformationScore(correctVertexCount) {
  const count = Math.round(Number(correctVertexCount) || 0);
  if (count >= 4) {
    return {
      valid: true,
      correct: true,
      message: 'All 4 vertices (A′, B′, C′, D′) are in the exact right position!',
    };
  }
  const messages = {
    0: '0 of 4 vertices correct — check the transformation rule and drag A′, B′, C′, D′ onto the image.',
    1: 'Only 1 of 4 vertices is in the right place — keep adjusting the other three.',
    2: '2 of 4 vertices correct — you are halfway there!',
    3: '3 of 4 vertices correct — check the last remaining vertex carefully!',
  };
  return {
    valid: true,
    correct: false,
    message: messages[count] ?? messages[0],
  };
}
