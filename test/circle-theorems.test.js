import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_ANGLES,
  CIRCLE_THEOREMS_MATERIAL_ID,
  REFLEX_ANGLES,
  THEOREM_CASES,
  applyQuestionToApplet,
  getTheoremCase,
  parseAngleValueString,
  radiansToDisplayedDegrees,
  selectQuestionSpec,
} from '../CircleTheorems/theorems.js';
import { createRng } from '../lib/random.js';

const DEG = Math.PI / 180;

/**
 * Exact simulation of `yshmp5fc/geogebra.xml` geometry and GeoGebra API.
 * Mirrors the exact construction in `geogebra.xml`:
 *   β = 2 * Random[15, 20]°
 *   γ = 2 * Random[55, 75]°
 *   δ = β + 2 * Random[70, 85]°
 *   α = 2 * Random[140, 170]°
 *   Points on unit circle around O: D(β), A(γ), B(δ), C(α), E(δ - 180°)
 */
function createMockYshmp5fcApi() {
  let currentType = -1;
  let currentSeed = 1;
  const visible = new Map();
  const labelStyle = new Map();
  const labelVisible = new Map();
  const captions = new Map();
  const commands = [];

  // Default to the exact saved XML snapshot values from yshmp5fc/geogebra.xml
  let betaDeg = 38;
  let gammaDeg = 122;
  let deltaDeg = 186;
  let alphaDeg = 336;

  function recomputeFromSeed() {
    const rng = createRng(currentSeed);
    betaDeg = 2 * rng.int(15, 20);
    gammaDeg = 2 * rng.int(55, 75);
    deltaDeg = betaDeg + 2 * rng.int(70, 85);
    alphaDeg = 2 * rng.int(140, 170);
  }

  function point(deg) {
    const r = deg * DEG;
    return [Math.cos(r), Math.sin(r)];
  }

  // Oriented CCW angle from vector(V->P1) to vector(V->P2) in [0, 2pi), matching GeoGebra Angle(P1, V, P2)
  function ggbAngle(p1, v, p2) {
    const a1 = Math.atan2(p1[1] - v[1], p1[0] - v[0]);
    const a2 = Math.atan2(p2[1] - v[1], p2[0] - v[0]);
    let diff = a2 - a1;
    while (diff < 0) diff += 2 * Math.PI;
    while (diff >= 2 * Math.PI) diff -= 2 * Math.PI;
    return diff;
  }

  function computeAnglesRad() {
    const O = [0, 0];
    const D = point(betaDeg);
    const A = point(gammaDeg);
    const B = point(deltaDeg);
    const C = point(alphaDeg);
    const E = [-B[0], -B[1]]; // O + O - B
    // Tangent at B (perpendicular to OB): C_1 lies in the +90 deg CCW direction from O->B (matching geogebra.xml)
    const C1 = [B[0] - Math.sin(deltaDeg * DEG), B[1] + Math.cos(deltaDeg * DEG)];
    // Tangent at A (perpendicular to OA): D_1 on tangent
    const D1 = [A[0] - Math.sin(gammaDeg * DEG), A[1] + Math.cos(gammaDeg * DEG)];

    return {
      angle1: ggbAngle(A, O, B),
      angle2: ggbAngle(A, D, B),
      angle4: ggbAngle(B, A, E),
      angle5: ggbAngle(E, B, A),
      angle6: ggbAngle(A, E, B),
      angle7: ggbAngle(O, A, D1),
      angle8: ggbAngle(C, D, A),
      angle9: ggbAngle(A, B, C),
      angle10: ggbAngle(D, A, B),
      angle11: ggbAngle(C1, B, C),
      angle12: ggbAngle(C, D, B),
      angle13: ggbAngle(D, C, B),
      angle14: ggbAngle(A, C, B),
      angle15: ggbAngle(C, B, D),
      angle16: ggbAngle(O, A, B),
      angle17: ggbAngle(B, O, D),
      angle18: ggbAngle(B, A, D),
      angle19: ggbAngle(D, O, B),
    };
  }

  return {
    commands,
    visible,
    labelStyle,
    labelVisible,
    captions,
    setVisible(name, v) {
      visible.set(name, v);
    },
    setValue(name, val) {
      if (name === 'type') currentType = val;
    },
    getValue(name) {
      if (name === 'type') return currentType;
      const map = computeAnglesRad();
      return map[name];
    },
    setLabelStyle(name, style) {
      labelStyle.set(name, style);
    },
    setLabelVisible(name, v) {
      labelVisible.set(name, v);
    },
    setCaption(name, caption) {
      captions.set(name, caption);
    },
    evalCommand(cmd) {
      commands.push(cmd);
      const m = cmd.match(/^SetSeed\((\d+)\)$/);
      if (m) currentSeed = Number(m[1]);
      if (cmd === 'UpdateConstruction()') recomputeFromSeed();
    },
  };
}

test('THEOREM_CASES defines all 11 cases (type 1..11) with valid metadata and protected distractors', () => {
  assert.equal(CIRCLE_THEOREMS_MATERIAL_ID, 'yshmp5fc');
  assert.equal(THEOREM_CASES.length, 11);
  assert.equal(ALL_ANGLES.length, 18);

  const types = THEOREM_CASES.map((c) => c.type);
  assert.deepEqual(types, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);

  for (const c of THEOREM_CASES) {
    assert.ok(c.title.length > 0);
    assert.ok(c.hint.length > 0);
    assert.ok(c.ruleLatex.length > 0);
    assert.ok(c.askableAngles.length >= 1);

    for (const angle of c.visibleAngles) {
      assert.ok(ALL_ANGLES.includes(angle), `${angle} missing from ALL_ANGLES`);
    }
    for (const angle of c.askableAngles) {
      assert.ok(c.visibleAngles.includes(angle), `askable ${angle} must be visible`);
      assert.ok(
        !c.distractorAngles.includes(angle),
        `distractor ${angle} must never be asked as x`,
      );
    }
  }

  // Distractors from yshmp5fc must never be asked
  assert.ok(!getTheoremCase(6).askableAngles.includes('angle10'));
  assert.ok(!getTheoremCase(7).askableAngles.includes('angle13'));
  assert.ok(!getTheoremCase(8).askableAngles.includes('angle15'));
});

test('radiansToDisplayedDegrees folds angleStyle=1 (>180°) angles while preserving reflex angle17', () => {
  // Exact radian values from yshmp5fc/geogebra.xml
  assert.equal(radiansToDisplayedDegrees(1.1170107212763714, 'angle1'), 64);
  assert.equal(radiansToDisplayedDegrees(0.5585053606381857, 'angle2'), 32);
  assert.equal(radiansToDisplayedDegrees(1.5707963267948966, 'angle4'), 90);
  assert.equal(radiansToDisplayedDegrees(4.712388980384691, 'angle7'), 90);
  assert.equal(radiansToDisplayedDegrees(4.415683007545653, 'angle8'), 107);
  assert.equal(radiansToDisplayedDegrees(5.009094953223726, 'angle9'), 73);
  assert.equal(radiansToDisplayedDegrees(4.974188368183839, 'angle12'), 75);
  assert.equal(radiansToDisplayedDegrees(5.270894341022875, 'angle16'), 58);

  // Reflex angle17 MUST stay > 180° (212°)
  assert.equal(REFLEX_ANGLES.has('angle17'), true);
  assert.equal(radiansToDisplayedDegrees(3.7000980142279785, 'angle17'), 212);
  assert.equal(radiansToDisplayedDegrees(1.8500490071139895, 'angle18'), 106);
  assert.equal(radiansToDisplayedDegrees(2.5830872929516078, 'angle19'), 148);

  assert.equal(parseAngleValueString('angle8 = 107°'), 107);
  assert.equal(parseAngleValueString('angle17 = 212°'), 212);
  assert.equal(parseAngleValueString('invalid'), null);
});

test('all 11 circle theorem cases satisfy exact geometric identities and label controls', () => {
  for (const theoremCase of THEOREM_CASES) {
    for (const unknownAngle of theoremCase.askableAngles) {
      const api = createMockYshmp5fcApi();
      const spec = {
        seed: 5000 + theoremCase.type,
        ggbSeed: 10000 + theoremCase.type * 17,
        type: theoremCase.type,
        theoremCase,
        unknownAngle,
      };

      const question = applyQuestionToApplet(api, spec);

      // `type` slider must be hidden and seeded via SetSeed + UpdateConstruction
      assert.equal(api.visible.get('type'), false);
      assert.deepEqual(api.commands, [`SetSeed(${spec.ggbSeed})`, 'UpdateConstruction()']);

      // Only the unknown angle has labelStyle = 3 (<i>x°</i>); every other angle is 2 (value)
      for (const name of ALL_ANGLES) {
        if (name === unknownAngle) {
          assert.equal(api.labelStyle.get(name), 3);
          assert.equal(api.captions.get(name), '<i>x°</i>');
        } else {
          assert.equal(api.labelStyle.get(name), 2);
        }
      }

      // Mathematical verification of each theorem's exact invariant
      const v = question.angleValues;
      switch (theoremCase.type) {
        case 1:
          assert.equal(v.angle1, 2 * v.angle2);
          break;
        case 2:
          assert.equal(question.answer, 90);
          break;
        case 3:
          assert.equal(v.angle5 + v.angle6, 90);
          break;
        case 4:
          assert.equal(question.answer, 90);
          break;
        case 5:
          assert.equal(v.angle1, 2 * v.angle6);
          break;
        case 6:
          assert.equal(v.angle8 + v.angle9, 180);
          break;
        case 7:
          assert.equal(v.angle11, v.angle12);
          break;
        case 8:
          assert.equal(v.angle2, v.angle14);
          break;
        case 9:
          assert.equal(v.angle5, v.angle16);
          break;
        case 10:
          assert.ok(v.angle17 > 180, 'angle17 must be reflex');
          assert.equal(v.angle17, 2 * v.angle18);
          break;
        case 11:
          assert.equal(v.angle19 + 2 * v.angle18, 360);
          break;
        default:
          assert.fail(`Unexpected theorem type ${theoremCase.type}`);
      }

      assert.equal(question.answer, v[unknownAngle]);
      assert.ok(question.steps.length >= 1);
      assert.ok(question.steps[question.steps.length - 1].latex.includes(String(question.answer)));
    }
  }
});

test('selectQuestionSpec reproduces identical questions across reloads and covers all 11 types in mixed mode', () => {
  const s1 = selectQuestionSpec(314159, 'mixed');
  const s2 = selectQuestionSpec(314159, 'mixed');
  assert.deepEqual(s1, s2);

  // Individual level selection pins the exact theorem case
  for (let t = 1; t <= 11; t += 1) {
    const pinned = selectQuestionSpec(314159, String(t));
    assert.equal(pinned.type, t);
  }

  // Across many seeds, mixed mode reaches all 11 theorem cases
  const seenTypes = new Set();
  for (let seed = 1; seed <= 250; seed += 1) {
    seenTypes.add(selectQuestionSpec(seed, 'mixed').type);
  }
  assert.equal(seenTypes.size, 11, 'Mixed mode should reach all 11 theorem cases');
});
