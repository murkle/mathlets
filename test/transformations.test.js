import test from 'node:test';
import assert from 'node:assert/strict';
import { createRng } from '../lib/random.js';
import {
  applyTransformationToApplet,
  checkTransformationScore,
  generateTransformationQuestion,
} from '../Transformations/logic.js';
import { TRANSFORMATIONS_GGB_BASE64 } from '../Transformations/applet-data.js';

test('Transformations: covers all 6 modes (Translation, Reflection, Enlargement, Rotation, KS3, GCSE)', () => {
  assert.ok(TRANSFORMATIONS_GGB_BASE64.length > 3000);

  assert.equal(generateTransformationQuestion(createRng(1), '0').mode, 'translation');
  assert.equal(generateTransformationQuestion(createRng(1), '1').mode, 'reflection');
  assert.equal(generateTransformationQuestion(createRng(1), '2').mode, 'enlargement');
  assert.equal(generateTransformationQuestion(createRng(1), '3').mode, 'rotation');

  // KS3 mode only uses 180° rotations and positive scale factors {0.5, 2, 3}
  for (let s = 1; s <= 40; s += 1) {
    const q4 = generateTransformationQuestion(createRng(s), '4');
    assert.equal(q4.angle, 180);
    assert.ok([0.5, 2, 3].includes(q4.sf));
  }

  // Translation prompt uses JLM column vector (never legacy png/)
  const qt = generateTransformationQuestion(createRng(9), '0');
  assert.ok(qt.promptLatex.includes('\\begin{pmatrix}'));
  assert.ok(qt.xoffset !== 0 || qt.yoffset !== 0);
});

test('Transformations: vertex score grading and GeoGebra placement helper', () => {
  assert.equal(checkTransformationScore(0).correct, false);
  assert.equal(checkTransformationScore(3).correct, false);
  assert.equal(checkTransformationScore(4).correct, true);

  const cmds = [];
  const fakeApi = {
    setRepaintingActive() {},
    setVisible() {},
    setFixed() {},
    setCoords() {},
    evalCommand(cmd) {
      cmds.push(cmd);
    },
    getValue(name) {
      return name === 'onscreen' ? 1 : 0;
    },
  };
  const rng = createRng(55);
  const q = generateTransformationQuestion(rng, '5');
  const coords = applyTransformationToApplet(fakeApi, q, rng);
  assert.ok(coords && typeof coords.xA === 'number');
  assert.ok(cmds.some((c) => c.startsWith('transformationtype=')));
});
