import test from 'node:test';
import assert from 'node:assert/strict';
import { createRng } from '../lib/random.js';
import {
  applyVectorQuestionToApplet,
  checkVectorAnswer,
  generateVectorQuestion,
} from '../Vectors/logic.js';
import { VECTORS_GGB_BASE64 } from '../Vectors/applet-data.js';

test('Vectors: both levels solve exact hexagon vector coordinates and grade equivalent expressions', () => {
  assert.ok(VECTORS_GGB_BASE64.length > 1500);

  for (const level of ['0', '1']) {
    for (let s = 1; s <= 30; s += 1) {
      const q = generateVectorQuestion(createRng(1000 + s), level);
      assert.equal(checkVectorAnswer(q.answerExpr, q).correct, true, `level ${level} seed ${s} rejected "${q.answerExpr}"`);
      assert.equal(checkVectorAnswer(`u = ${q.answerExpr}`, q).correct, true);
      assert.equal(checkVectorAnswer(q.answerExpr.toUpperCase(), q).correct, true);
      assert.equal(checkVectorAnswer('99a - 99b', q).correct, false);
      assert.equal(checkVectorAnswer('u', q).valid, false);
    }
  }
});

test('Vectors: applies all 6 vector endpoints to GeoGebra API', () => {
  const cmds = [];
  const fakeApi = {
    setRepaintingActive() {},
    evalCommand(cmd) {
      cmds.push(cmd);
    },
  };
  const q = generateVectorQuestion(createRng(123), '1');
  applyVectorQuestionToApplet(fakeApi, q);
  assert.equal(cmds.length, 6);
  assert.ok(cmds.includes(`A_1=${q.aFrom}`));
  assert.ok(cmds.includes(`U_2=${q.uTo}`));
});
