import test from 'node:test';
import assert from 'node:assert/strict';
import { createRng } from '../lib/random.js';
import {
  applySohcahtoaToApplet,
  checkSohcahtoaAnswer,
  generateSohcahtoaQuestion,
} from '../SOHCAHTOA/logic.js';
import { SOHCAHTOA_GGB_BASE64 } from '../SOHCAHTOA/applet-data.js';

test('SOHCAHTOA: generates all 4 methods (sin, cos, tan, pythag) and grades choices accurately', () => {
  assert.ok(SOHCAHTOA_GGB_BASE64.length > 1500);

  const seen = new Set();
  for (let s = 1; s <= 60; s += 1) {
    const q = generateSohcahtoaQuestion(createRng(s));
    seen.add(q.ratio);
    assert.equal(checkSohcahtoaAnswer(q.ratio, q).correct, true);
    const wrong = q.ratio === 'sin' ? 'cos' : 'sin';
    assert.equal(checkSohcahtoaAnswer(wrong, q).correct, false);
  }

  assert.deepEqual(seen, new Set(['sin', 'cos', 'tan', 'pythag']));
});

test('SOHCAHTOA: applies angles and all 8 visibility flags to GeoGebra API', () => {
  const values = {};
  const vis = {};
  const fakeApi = {
    setRepaintingActive() {},
    setValue(k, v) {
      values[k] = v;
    },
    setVisible(k, v) {
      vis[k] = v;
    },
  };
  const q = generateSohcahtoaQuestion(createRng(77));
  applySohcahtoaToApplet(fakeApi, q);
  assert.equal(values.a, q.angle1);
  assert.ok(Math.abs(values.b - (q.angle1 + q.angle2)) < 1e-9);
  assert.equal(Object.keys(vis).length, 8);
});
