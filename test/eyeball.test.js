import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyEyeBallRoundToApplet,
  EYEBALL_CHALLENGES,
  revealAndReadEyeBallError,
  scoreEyeBallError,
  TOTAL_ROUNDS,
} from '../EyeBall/logic.js';
import { EYEBALL_GGB_BASE64 } from '../EyeBall/applet-data.js';

test('EyeBall: has valid embedded worksheet.ggb base64 and all 11 geometric estimation challenges', () => {
  assert.ok(EYEBALL_GGB_BASE64.length > 5000);
  assert.equal(TOTAL_ROUNDS, 11);
  assert.equal(EYEBALL_CHALLENGES.length, 11);
  assert.equal(EYEBALL_CHALLENGES[0].title, 'Mark the midpoint');
  assert.equal(EYEBALL_CHALLENGES[10].title, 'Make a parallelogram');
});

test('EyeBall: scoring tiers match accuracy thresholds and handle NaN/invalid values safely', () => {
  assert.equal(scoreEyeBallError(0.004).points, 10);
  assert.equal(scoreEyeBallError(0.02).points, 5);
  assert.equal(scoreEyeBallError(0.04).points, 2);
  assert.equal(scoreEyeBallError(0.08).points, 1);
  assert.equal(scoreEyeBallError(0.15).points, 0);
  assert.equal(scoreEyeBallError(Number.NaN).points, 0);
});

test('EyeBall: GeoGebra round setup and reveal helpers execute expected commands', () => {
  const cmds = [];
  const fakeApi = {
    setCoords() {},
    setValue() {},
    setVisible() {},
    evalCommand(cmd) {
      cmds.push(cmd);
    },
    getValue(name) {
      return name === 'ANSWER' ? 0.008 : 0;
    },
  };
  applyEyeBallRoundToApplet(fakeApi, 4);
  assert.ok(cmds.includes('d = false'));
  assert.ok(cmds.includes('type=4'));

  const err = revealAndReadEyeBallError(fakeApi);
  assert.equal(err, 0.008);
  assert.ok(cmds.includes('d = true'));
});
