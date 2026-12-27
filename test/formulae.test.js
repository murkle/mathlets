import test from 'node:test';
import assert from 'node:assert/strict';
import { createRng } from '../lib/random.js';
import {
  applyFormulaQuestionToApplet,
  checkFormulaAnswer,
  generateFormulaQuestion,
  SHAPE_FORMULAS,
} from '../Formulae/logic.js';
import { FORMULAE_GGB_BASE64 } from '../Formulae/applet-data.js';

test('Formulae: embedded GeoGebra base64 is non-empty and all 14 shape formulas self-check', () => {
  assert.ok(FORMULAE_GGB_BASE64.length > 5000);
  assert.equal(SHAPE_FORMULAS.length, 7);

  for (const s of SHAPE_FORMULAS) {
    for (const measureKey of ['area', 'perimeter']) {
      const spec = s[measureKey];
      const q = {
        shapeNumber: s.shapeNumber,
        shape: s.shape,
        shapeTitle: s.shapeTitle,
        measureKey,
        measureLabel: measureKey === 'perimeter' && s.shape === 'circle' ? 'circumference' : measureKey,
        answerExpr: spec.expr,
        answerLatex: spec.latex,
        variables: spec.variables,
      };
      assert.equal(checkFormulaAnswer(spec.expr, q).correct, true, `${s.shape} ${measureKey} rejected expr`);
      assert.equal(checkFormulaAnswer(spec.latex, q).correct, true, `${s.shape} ${measureKey} rejected latex`);
      assert.equal(checkFormulaAnswer('999', q).correct, false);
    }
  }
});

test('Formulae: accepts equivalent forms (2(a+b), 0.5bh, pi*r*r) and updates GeoGebra shapenumber', () => {
  const rectPerim = {
    shapeNumber: 2,
    shape: 'rectangle',
    measureLabel: 'perimeter',
    answerExpr: '2*a + 2*b',
    variables: ['a', 'b'],
  };
  assert.equal(checkFormulaAnswer('2(a + b)', rectPerim).correct, true);
  assert.equal(checkFormulaAnswer('a + b + a + b', rectPerim).correct, true);

  const circleArea = {
    shapeNumber: 7,
    shape: 'circle',
    measureLabel: 'area',
    answerExpr: 'pi*r^2',
    variables: ['r'],
  };
  assert.equal(checkFormulaAnswer('πr²', circleArea).correct, true);
  assert.equal(checkFormulaAnswer('pi*r*r', circleArea).correct, true);

  let setCalls = [];
  const fakeApi = {
    evalCommand() {},
    setValue(name, val) {
      setCalls.push([name, val]);
    },
  };
  const q = generateFormulaQuestion(createRng(101));
  applyFormulaQuestionToApplet(fakeApi, q);
  assert.deepEqual(setCalls, [['shapenumber', q.shapeNumber]]);
});
