/**
 * Pure question generation, GeoGebra shape binding, and symbolic grading
 * for Formulas (Area, Perimeter & Circumference) (`Formulae/`).
 *
 * Covers all 7 labelled shapes in the GeoGebra construction (14 total tasks):
 *   1. Square        (side a)
 *   2. Rectangle     (sides a, b)
 *   3. Triangle      (sides a, b, c; perpendicular height h)
 *   4. Parallelogram (sides a, b; perpendicular height h)
 *   5. Rhombus       (side b; perpendicular height h)
 *   6. Trapezium     (parallel sides a, b; slanted sides c, d; height h)
 *   7. Circle        (radius r)
 */

import { areExpressionsEquivalent, normalizeMathInput, parseExpression } from '../lib/math-eval.js';

export const SHAPE_FORMULAS = Object.freeze([
  {
    shapeNumber: 1,
    shape: 'square',
    shapeTitle: 'Square',
    area: {
      expr: 'a^2',
      latex: 'a^{2}',
      variables: ['a'],
      hint: 'Multiply the side length a by itself.',
      steps: [{ note: 'Area of a square with side a:', latex: 'A = a \\times a = a^{2}' }],
    },
    perimeter: {
      expr: '4*a',
      latex: '4a',
      variables: ['a'],
      hint: 'Add all four equal sides of length a.',
      steps: [{ note: 'Perimeter of a square (4 equal sides):', latex: 'P = a + a + a + a = 4a' }],
    },
  },
  {
    shapeNumber: 2,
    shape: 'rectangle',
    shapeTitle: 'Rectangle',
    area: {
      expr: 'a*b',
      latex: 'ab',
      variables: ['a', 'b'],
      hint: 'Multiply the length and width (a and b).',
      steps: [{ note: 'Area of a rectangle:', latex: 'A = a \\times b = ab' }],
    },
    perimeter: {
      expr: '2*a + 2*b',
      latex: '2a + 2b',
      variables: ['a', 'b'],
      hint: 'Add all four sides: two sides of length a and two sides of length b.',
      steps: [{ note: 'Perimeter of a rectangle:', latex: 'P = 2a + 2b = 2(a + b)' }],
    },
  },
  {
    shapeNumber: 3,
    shape: 'triangle',
    shapeTitle: 'Triangle',
    area: {
      expr: '(b*h)/2',
      latex: '\\frac{1}{2}bh',
      variables: ['b', 'h'],
      hint: 'Half of base × perpendicular height (b and h).',
      steps: [{ note: 'Area of a triangle:', latex: 'A = \\frac{1}{2}bh = \\frac{bh}{2}' }],
    },
    perimeter: {
      expr: 'a + b + c',
      latex: 'a + b + c',
      variables: ['a', 'b', 'c'],
      hint: 'Add the lengths of all three outer sides (a, b, and c — not the height h).',
      steps: [{ note: 'Perimeter of a triangle:', latex: 'P = a + b + c' }],
    },
  },
  {
    shapeNumber: 4,
    shape: 'parallelogram',
    shapeTitle: 'Parallelogram',
    area: {
      expr: 'b*h',
      latex: 'bh',
      variables: ['b', 'h'],
      hint: 'Base × perpendicular height (b and h, not the slanted side a).',
      steps: [{ note: 'Area of a parallelogram:', latex: 'A = b \\times h = bh' }],
    },
    perimeter: {
      expr: '2*a + 2*b',
      latex: '2a + 2b',
      variables: ['a', 'b'],
      hint: 'Add all four outer sides (two of length a and two of length b).',
      steps: [{ note: 'Perimeter of a parallelogram:', latex: 'P = 2a + 2b = 2(a + b)' }],
    },
  },
  {
    shapeNumber: 5,
    shape: 'rhombus',
    shapeTitle: 'Rhombus',
    area: {
      expr: 'b*h',
      latex: 'bh',
      variables: ['b', 'h'],
      hint: 'A rhombus is a parallelogram: multiply base b by perpendicular height h.',
      steps: [{ note: 'Area of a rhombus:', latex: 'A = b \\times h = bh' }],
    },
    perimeter: {
      expr: '4*b',
      latex: '4b',
      variables: ['b'],
      hint: 'All four sides of a rhombus have equal length b.',
      steps: [{ note: 'Perimeter of a rhombus:', latex: 'P = 4b' }],
    },
  },
  {
    shapeNumber: 6,
    shape: 'trapezium',
    shapeTitle: 'Trapezium',
    area: {
      expr: 'h*(a + b)/2',
      latex: '\\frac{1}{2}(a + b)h',
      variables: ['a', 'b', 'h'],
      hint: 'Average of the two parallel sides (a and b) multiplied by the perpendicular height h.',
      steps: [{ note: 'Area of a trapezium:', latex: 'A = \\frac{1}{2}(a + b)h = \\frac{h(a + b)}{2}' }],
    },
    perimeter: {
      expr: 'a + b + c + d',
      latex: 'a + b + c + d',
      variables: ['a', 'b', 'c', 'd'],
      hint: 'Add all four outer sides a, b, c, and d (not the interior height h).',
      steps: [{ note: 'Perimeter of a trapezium:', latex: 'P = a + b + c + d' }],
    },
  },
  {
    shapeNumber: 7,
    shape: 'circle',
    shapeTitle: 'Circle',
    area: {
      expr: 'pi*r^2',
      latex: '\\pi r^{2}',
      variables: ['r'],
      hint: 'Area of a circle is π times the radius squared (use pi or π).',
      steps: [{ note: 'Area of a circle with radius r:', latex: 'A = \\pi r^{2}' }],
    },
    perimeter: {
      expr: '2*pi*r',
      latex: '2\\pi r',
      variables: ['r'],
      hint: 'Circumference of a circle is 2π times the radius r (use pi or π).',
      steps: [{ note: 'Circumference of a circle with radius r:', latex: 'C = 2\\pi r' }],
    },
  },
]);

/**
 * Generate a deterministic Geometry Formulas question.
 *
 * @param {import('../lib/random.js').SeededRandom} rng
 */
export function generateFormulaQuestion(rng) {
  const shapeEntry = SHAPE_FORMULAS[rng.int(0, SHAPE_FORMULAS.length - 1)];
  const measureKey = rng.next() < 0.5 ? 'area' : 'perimeter';
  const measureLabel =
    measureKey === 'perimeter' && shapeEntry.shape === 'circle' ? 'circumference' : measureKey;
  const spec = shapeEntry[measureKey];

  return {
    shapeNumber: shapeEntry.shapeNumber,
    shape: shapeEntry.shape,
    shapeTitle: shapeEntry.shapeTitle,
    measureKey,
    measureLabel,
    promptText: `What is the ${measureLabel} of the ${shapeEntry.shape}?`,
    answerExpr: spec.expr,
    answerLatex: spec.latex,
    variables: spec.variables,
    hint: spec.hint,
    steps: spec.steps,
  };
}

/**
 * Update the GeoGebra applet to display the chosen shape (`shapenumber = 1..7`).
 *
 * @param {any} api
 * @param {ReturnType<typeof generateFormulaQuestion>} question
 */
export function applyFormulaQuestionToApplet(api, question) {
  if (!api || typeof api.evalCommand !== 'function') return;
  if (typeof api.setValue === 'function') {
    api.setValue('shapenumber', question.shapeNumber);
  } else {
    api.evalCommand(`shapenumber=${question.shapeNumber}`);
  }
}

/**
 * Grade a student's geometry formula expression.
 *
 * @param {string} rawInput
 * @param {ReturnType<typeof generateFormulaQuestion>} question
 */
export function checkFormulaAnswer(rawInput, question) {
  const raw = String(rawInput ?? '').trim();
  if (!raw) {
    return { valid: false, correct: false, message: 'Please enter the formula.' };
  }

  const normalized = normalizeMathInput(raw);
  try {
    parseExpression(normalized);
  } catch {
    return {
      valid: false,
      correct: false,
      message: 'Could not read that formula — check your variables, brackets, and powers (use pi or π for circles).',
    };
  }

  const equivalent = areExpressionsEquivalent(normalized, question.answerExpr, {
    variables: question.variables,
    samplePoints: [1.3, 2.7, 3.9, 5.1, 6.4],
  });

  if (!equivalent) {
    return {
      valid: true,
      correct: false,
      message: `Not quite — check the letters labelled on the ${question.shape} diagram and try again.`,
    };
  }

  return {
    valid: true,
    correct: true,
    message: `Correct! That is the exact formula for the ${question.measureLabel} of a ${question.shape}.`,
  };
}
