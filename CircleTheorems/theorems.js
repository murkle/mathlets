/**
 * Pure domain model for Circle Theorems (GeoGebra material `yshmp5fc`).
 *
 * Covers all 11 theorem cases defined in `yshmp5fc/geogebra.xml` (`type = 1..11`).
 * Kept DOM-free so all geometry logic, angle normalization, distractors, and
 * worked LaTeX solutions can be thoroughly verified with `node --test`.
 */

import { applyGgbSeed, createRng, deriveSeed } from '../lib/random.js';

export const CIRCLE_THEOREMS_MATERIAL_ID = 'yshmp5fc';

/** All 18 angle objects defined inside `yshmp5fc/geogebra.xml`. */
export const ALL_ANGLES = Object.freeze([
  'angle1',
  'angle2',
  'angle4',
  'angle5',
  'angle6',
  'angle7',
  'angle8',
  'angle9',
  'angle10',
  'angle11',
  'angle12',
  'angle13',
  'angle14',
  'angle15',
  'angle16',
  'angle17',
  'angle18',
  'angle19',
]);

/**
 * Angles whose GeoGebra `angleStyle` is 0..360° AND can legitimately be reflex (> 180°).
 * All other angles in `yshmp5fc` represent non-reflex interior/inscribed angles in [0°, 180°].
 */
export const REFLEX_ANGLES = Object.freeze(new Set(['angle17']));

/**
 * Definition of all 11 Circle Theorem cases matching `type = 1..11` in `yshmp5fc`.
 */
export const THEOREM_CASES = Object.freeze([
  {
    type: 1,
    slug: 'centre-circumference',
    title: 'Angle at the centre is twice the angle at the circumference',
    shortTitle: 'Centre & Circumference',
    visibleAngles: ['angle1', 'angle2'],
    askableAngles: ['angle1', 'angle2'],
    distractorAngles: [],
    hint: 'Compare the angle at the red centre with the angle at the circumference standing on the same arc.',
    ruleLatex: '\\text{Angle at centre} = 2 \\times \\text{Angle at circumference}',
    buildSolution(unknownAngle, values) {
      if (unknownAngle === 'angle1') {
        const given = values.angle2;
        const answer = values.angle1;
        return {
          answer,
          givenAngle: 'angle2',
          givenValue: given,
          steps: [
            {
              note: 'The angle at the centre is twice the angle at the circumference on the same arc.',
              latex: `x = 2 \\times ${given}^\\circ = ${answer}^\\circ`,
            },
          ],
        };
      }
      const given = values.angle1;
      const answer = values.angle2;
      return {
        answer,
        givenAngle: 'angle1',
        givenValue: given,
        steps: [
          {
            note: 'The angle at the circumference is half the angle at the centre on the same arc.',
            latex: `x = \\frac{${given}^\\circ}{2} = ${answer}^\\circ`,
          },
        ],
      };
    },
  },
  {
    type: 2,
    slug: 'angle-in-semicircle',
    title: 'Angle in a semicircle is 90°',
    shortTitle: 'Angle in a Semicircle',
    visibleAngles: ['angle4'],
    askableAngles: ['angle4'],
    distractorAngles: [],
    hint: 'Notice the chord passing straight through the red centre — it is a diameter.',
    ruleLatex: '\\text{Angle in a semicircle} = 90^\\circ',
    buildSolution(_unknownAngle, values) {
      const answer = values.angle4 ?? 90;
      return {
        answer,
        givenAngle: null,
        givenValue: null,
        steps: [
          {
            note: 'The chord through the red centre is a diameter, so the angle at the circumference in a semicircle is a right angle.',
            latex: `x = ${answer}^\\circ`,
          },
        ],
      };
    },
  },
  {
    type: 3,
    slug: 'semicircle-triangle',
    title: 'Angle in a semicircle and angles in a triangle',
    shortTitle: 'Semicircle & Triangle',
    visibleAngles: ['angle5', 'angle6'],
    askableAngles: ['angle5', 'angle6'],
    distractorAngles: [],
    hint: 'The chord through the red centre is a diameter, so the third angle of the triangle is 90°.',
    ruleLatex: '\\text{Angle in a semicircle} = 90^\\circ,\\quad a + b + 90^\\circ = 180^\\circ',
    buildSolution(unknownAngle, values) {
      const givenAngle = unknownAngle === 'angle5' ? 'angle6' : 'angle5';
      const given = values[givenAngle];
      const answer = values[unknownAngle];
      return {
        answer,
        givenAngle,
        givenValue: given,
        steps: [
          {
            note: 'The chord through the centre is a diameter, so the angle in the semicircle is 90°.',
            latex: '90^\\circ \\text{ at the circumference}',
          },
          {
            note: 'Angles in a triangle add up to 180°.',
            latex: `x = 180^\\circ - 90^\\circ - ${given}^\\circ = ${answer}^\\circ`,
          },
        ],
      };
    },
  },
  {
    type: 4,
    slug: 'radius-tangent',
    title: 'A tangent meets a radius at 90°',
    shortTitle: 'Radius & Tangent',
    visibleAngles: ['angle7'],
    askableAngles: ['angle7'],
    distractorAngles: [],
    hint: 'Look at the straight line touching the circle at a single point and the segment from the red centre.',
    ruleLatex: '\\text{Radius} \\perp \\text{Tangent} \\implies x = 90^\\circ',
    buildSolution(_unknownAngle, values) {
      const answer = values.angle7 ?? 90;
      return {
        answer,
        givenAngle: null,
        givenValue: null,
        steps: [
          {
            note: 'A tangent to a circle is always perpendicular to the radius at the point of contact.',
            latex: `x = ${answer}^\\circ`,
          },
        ],
      };
    },
  },
  {
    type: 5,
    slug: 'centre-circumference-diameter',
    title: 'Angle at the centre is twice the angle at the circumference (diameter side)',
    shortTitle: 'Centre & Circumference (Diameter)',
    visibleAngles: ['angle1', 'angle6'],
    askableAngles: ['angle1', 'angle6'],
    distractorAngles: [],
    hint: 'One side passes through the red centre, creating an isosceles triangle with two radii — or use the centre/circumference theorem directly.',
    ruleLatex: '\\text{Angle at centre} = 2 \\times \\text{Angle at circumference}',
    buildSolution(unknownAngle, values) {
      if (unknownAngle === 'angle1') {
        const given = values.angle6;
        const answer = values.angle1;
        return {
          answer,
          givenAngle: 'angle6',
          givenValue: given,
          steps: [
            {
              note: 'The angle at the centre is twice the angle at the circumference standing on the same arc.',
              latex: `x = 2 \\times ${given}^\\circ = ${answer}^\\circ`,
            },
          ],
        };
      }
      const given = values.angle1;
      const answer = values.angle6;
      return {
        answer,
        givenAngle: 'angle1',
        givenValue: given,
        steps: [
          {
            note: 'The angle at the circumference is half the angle at the centre standing on the same arc.',
            latex: `x = \\frac{${given}^\\circ}{2} = ${answer}^\\circ`,
          },
        ],
      };
    },
  },
  {
    type: 6,
    slug: 'cyclic-quadrilateral',
    title: 'Opposite angles in a cyclic quadrilateral add up to 180°',
    shortTitle: 'Cyclic Quadrilateral',
    visibleAngles: ['angle8', 'angle9', 'angle10'],
    askableAngles: ['angle8', 'angle9'],
    distractorAngles: ['angle10'],
    hint: 'All four vertices lie on the circle. Pair x with the angle directly opposite it — ignore the adjacent angle.',
    ruleLatex: '\\text{Opposite angles in a cyclic quadrilateral sum to } 180^\\circ',
    buildSolution(unknownAngle, values) {
      const givenAngle = unknownAngle === 'angle8' ? 'angle9' : 'angle8';
      const given = values[givenAngle];
      const answer = values[unknownAngle];
      return {
        answer,
        givenAngle,
        givenValue: given,
        steps: [
          {
            note: 'Opposite angles of a cyclic quadrilateral always add up to 180° (the adjacent angle is not needed).',
            latex: `x = 180^\\circ - ${given}^\\circ = ${answer}^\\circ`,
          },
        ],
      };
    },
  },
  {
    type: 7,
    slug: 'alternate-segment',
    title: 'Alternate Segment Theorem',
    shortTitle: 'Alternate Segment Theorem',
    visibleAngles: ['angle11', 'angle12', 'angle13'],
    askableAngles: ['angle11', 'angle12'],
    distractorAngles: ['angle13'],
    hint: 'The angle between a tangent and a chord equals the angle in the alternate segment opposite that chord.',
    ruleLatex: '\\text{Angle(tangent, chord)} = \\text{Angle in alternate segment}',
    buildSolution(unknownAngle, values) {
      const givenAngle = unknownAngle === 'angle11' ? 'angle12' : 'angle11';
      const given = values[givenAngle];
      const answer = values[unknownAngle];
      return {
        answer,
        givenAngle,
        givenValue: given,
        steps: [
          {
            note: 'By the Alternate Segment Theorem, the angle between the tangent and chord equals the angle subtended by that chord in the alternate segment.',
            latex: `x = ${answer}^\\circ`,
          },
        ],
      };
    },
  },
  {
    type: 8,
    slug: 'same-segment',
    title: 'Angles in the same segment are equal',
    shortTitle: 'Same Segment',
    visibleAngles: ['angle2', 'angle14', 'angle15'],
    askableAngles: ['angle2', 'angle14'],
    distractorAngles: ['angle15'],
    hint: 'Trace the two chords from x to the circle — find the other angle standing on the exact same arc.',
    ruleLatex: '\\text{Angles subtended by the same arc are equal}',
    buildSolution(unknownAngle, values) {
      const givenAngle = unknownAngle === 'angle2' ? 'angle14' : 'angle2';
      const given = values[givenAngle];
      const answer = values[unknownAngle];
      return {
        answer,
        givenAngle,
        givenValue: given,
        steps: [
          {
            note: 'Both angles stand on the same arc in the same segment, so they are equal.',
            latex: `x = ${answer}^\\circ`,
          },
        ],
      };
    },
  },
  {
    type: 9,
    slug: 'isosceles-radii',
    title: 'Two radii form an isosceles triangle',
    shortTitle: 'Isosceles Triangle (Radii)',
    visibleAngles: ['angle5', 'angle16'],
    askableAngles: ['angle5', 'angle16'],
    distractorAngles: [],
    hint: 'Both lines from the red centre to the circumference are radii, so they have equal length.',
    ruleLatex: '\\text{Base angles of an isosceles triangle are equal}',
    buildSolution(unknownAngle, values) {
      const givenAngle = unknownAngle === 'angle5' ? 'angle16' : 'angle5';
      const given = values[givenAngle];
      const answer = values[unknownAngle];
      return {
        answer,
        givenAngle,
        givenValue: given,
        steps: [
          {
            note: 'The two sides from the red centre are radii of the circle, forming an isosceles triangle with equal base angles.',
            latex: `x = ${answer}^\\circ`,
          },
        ],
      };
    },
  },
  {
    type: 10,
    slug: 'reflex-centre-angle',
    title: 'Reflex angle at the centre is twice the obtuse angle at the circumference',
    shortTitle: 'Reflex Angle at Centre',
    visibleAngles: ['angle17', 'angle18'],
    askableAngles: ['angle17', 'angle18'],
    distractorAngles: [],
    hint: 'The angle at the centre is still twice the angle at the circumference, even when the central angle is reflex (> 180°).',
    ruleLatex: '\\text{Reflex angle at centre} = 2 \\times \\text{Angle at circumference}',
    buildSolution(unknownAngle, values) {
      if (unknownAngle === 'angle17') {
        const given = values.angle18;
        const answer = values.angle17;
        return {
          answer,
          givenAngle: 'angle18',
          givenValue: given,
          steps: [
            {
              note: 'The reflex angle at the centre is twice the angle at the circumference standing on the major arc.',
              latex: `x = 2 \\times ${given}^\\circ = ${answer}^\\circ`,
            },
          ],
        };
      }
      const given = values.angle17;
      const answer = values.angle18;
      return {
        answer,
        givenAngle: 'angle17',
        givenValue: given,
        steps: [
          {
            note: 'The angle at the circumference is half the reflex angle at the centre on the same major arc.',
            latex: `x = \\frac{${given}^\\circ}{2} = ${answer}^\\circ`,
          },
        ],
      };
    },
  },
  {
    type: 11,
    slug: 'reflex-and-full-turn',
    title: 'Angle at the centre, circumference, and angles around a point (360°)',
    shortTitle: 'Centre Angle & Full Turn (360°)',
    visibleAngles: ['angle18', 'angle19'],
    askableAngles: ['angle18', 'angle19'],
    distractorAngles: [],
    hint: 'Use angles around the red centre adding to 360° together with the centre-and-circumference theorem.',
    ruleLatex: '\\text{Reflex centre angle} = 360^\\circ - \\text{inner centre angle} = 2 \\times \\text{circumference angle}',
    buildSolution(unknownAngle, values) {
      if (unknownAngle === 'angle18') {
        const given = values.angle19;
        const reflex = 360 - given;
        const answer = values.angle18;
        return {
          answer,
          givenAngle: 'angle19',
          givenValue: given,
          steps: [
            {
              note: 'Angles around the centre add up to 360°, giving the reflex central angle:',
              latex: `360^\\circ - ${given}^\\circ = ${reflex}^\\circ`,
            },
            {
              note: 'The angle at the circumference is half the reflex angle at the centre:',
              latex: `x = \\frac{${reflex}^\\circ}{2} = ${answer}^\\circ`,
            },
          ],
        };
      }
      const given = values.angle18;
      const reflex = 2 * given;
      const answer = values.angle19;
      return {
        answer,
        givenAngle: 'angle18',
        givenValue: given,
        steps: [
          {
            note: 'The reflex angle at the centre is twice the angle at the circumference:',
            latex: `2 \\times ${given}^\\circ = ${reflex}^\\circ`,
          },
          {
            note: 'Angles around a point add up to 360°:',
            latex: `x = 360^\\circ - ${reflex}^\\circ = ${answer}^\\circ`,
          },
        ],
      };
    },
  },
]);

/**
 * Look up a theorem case definition by its `yshmp5fc` `type` integer (1..11).
 *
 * @param {number} type
 */
export function getTheoremCase(type) {
  return THEOREM_CASES.find((c) => c.type === Number(type)) ?? null;
}

/**
 * Deterministically pick the theorem case, target unknown angle, and GeoGebra seed
 * from a single persisted question `seed` and active `level` (`'mixed'` or `'1'`..`'11'`).
 *
 * @param {number} seed
 * @param {string | number} [level='mixed']
 */
export function selectQuestionSpec(seed, level = 'mixed') {
  const rng = createRng(deriveSeed(seed, 'circle-theorems-selection'));
  const levelStr = String(level ?? 'mixed');

  let theoremCase;
  if (levelStr === 'mixed' || levelStr === 'all' || levelStr === 'default') {
    theoremCase = rng.pick(THEOREM_CASES);
  } else {
    const parsedType = Number(levelStr);
    theoremCase = getTheoremCase(parsedType) ?? rng.pick(THEOREM_CASES);
  }

  const unknownAngle = rng.pick(theoremCase.askableAngles);
  const ggbSeed = deriveSeed(seed, `ggb-type-${theoremCase.type}`);

  return {
    seed,
    ggbSeed,
    type: theoremCase.type,
    theoremCase,
    unknownAngle,
  };
}

/**
 * Normalize a raw radian angle read from GeoGebra's `getValue(angleName)` into
 * the displayed degree measure, respecting `angleStyle=1` (0..180°) vs reflex angles.
 *
 * @param {number} radians
 * @param {string} angleName
 * @returns {number}
 */
export function radiansToDisplayedDegrees(radians, angleName) {
  if (!Number.isFinite(radians)) {
    throw new RangeError(`Invalid radian value for ${angleName}: ${radians}`);
  }
  const allowReflex = REFLEX_ANGLES.has(angleName);
  let deg = (((radians * 180) / Math.PI) % 360 + 360) % 360;
  if (!allowReflex && deg > 180.5) {
    deg = 360 - deg;
  }
  const nearestInt = Math.round(deg);
  if (Math.abs(deg - nearestInt) < 1e-3) {
    return nearestInt;
  }
  return Math.round(deg * 10) / 10;
}

/**
 * Parse a GeoGebra angle value string such as `"angle8 = 107°"` into a number.
 * Returns null if the string cannot be parsed.
 *
 * @param {unknown} valueString
 * @returns {number | null}
 */
export function parseAngleValueString(valueString) {
  if (typeof valueString !== 'string') return null;
  const match = valueString.match(/(-?\d+(?:\.\d+)?)\s*°/);
  if (!match) return null;
  const parsed = Number(match[1]);
  return Number.isFinite(parsed) ? parsed : null;
}

/**
 * Read the displayed degree value of a named angle from a live GeoGebra API.
 *
 * @param {{ getValue: (name: string) => number, getValueString?: (name: string) => string }} ggbApi
 * @param {string} angleName
 * @returns {number}
 */
export function readAngleDegrees(ggbApi, angleName) {
  if (typeof ggbApi.getValueString === 'function') {
    const parsedFromString = parseAngleValueString(ggbApi.getValueString(angleName));
    if (parsedFromString !== null) {
      const allowReflex = REFLEX_ANGLES.has(angleName);
      if (allowReflex || parsedFromString <= 180.5) {
        return Math.round(parsedFromString * 10) / 10;
      }
    }
  }
  return radiansToDisplayedDegrees(ggbApi.getValue(angleName), angleName);
}

/**
 * Configure a live `yshmp5fc` GeoGebra applet for a selected question spec,
 * applying deterministic seeding (`SetSeed()` + `UpdateConstruction()`) and
 * marking only the target unknown angle with the `<i>x°</i>` caption.
 *
 * @param {any} ggbApi
 * @param {ReturnType<typeof selectQuestionSpec>} spec
 */
export function applyQuestionToApplet(ggbApi, spec) {
  if (typeof ggbApi.setVisible === 'function') {
    ggbApi.setVisible('type', false);
    ggbApi.setVisible('text1', false);
    ggbApi.setVisible('text2', false);
  }
  if (typeof ggbApi.setCoordSystem === 'function') {
    // Circle centre O ≈ (4.96, 0.95), radius ≈ 3.97 -> 1:1 square framing with balanced margins
    ggbApi.setCoordSystem(0.0, 10.0, -4.05, 5.95);
  }

  // Set `type` first, then apply deterministic seed + UpdateConstruction() so
  // initial load, page reload, and subsequent questions always run the exact
  // same random draw sequence from `spec.ggbSeed`.
  ggbApi.setValue('type', spec.type);
  applyGgbSeed(ggbApi, spec.ggbSeed, { update: true });

  // Reset every angle to show its numeric value (labelStyle = 2),
  // then mark ONLY the target unknown angle as `<i>x°</i>` (labelStyle = 3).
  for (const name of ALL_ANGLES) {
    if (typeof ggbApi.setLabelStyle === 'function') {
      ggbApi.setLabelStyle(name, 2);
    }
    if (typeof ggbApi.setLabelVisible === 'function') {
      ggbApi.setLabelVisible(name, true);
    }
  }

  if (typeof ggbApi.setCaption === 'function') {
    ggbApi.setCaption(spec.unknownAngle, '<i>x°</i>');
  }
  if (typeof ggbApi.setLabelStyle === 'function') {
    ggbApi.setLabelStyle(spec.unknownAngle, 3);
  }
  if (typeof ggbApi.setLabelVisible === 'function') {
    ggbApi.setLabelVisible(spec.unknownAngle, true);
  }

  /** @type {Record<string, number>} */
  const angleValues = {};
  for (const name of spec.theoremCase.visibleAngles) {
    angleValues[name] = readAngleDegrees(ggbApi, name);
  }

  const solution = spec.theoremCase.buildSolution(spec.unknownAngle, angleValues);

  return {
    ...spec,
    angleValues,
    answer: solution.answer,
    givenAngle: solution.givenAngle,
    givenValue: solution.givenValue,
    steps: solution.steps,
    stripDegrees: true,
    tolerance: 1e-4,
  };
}
