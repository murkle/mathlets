import test from 'node:test';
import assert from 'node:assert/strict';
import { createRng } from '../lib/random.js';
import {
  OPERATION_MODES,
  computeCellAnswer,
  formatClock,
  generateOperationGrid,
  getFactors,
} from '../OperationSquare/logic.js';

test('generateOperationGrid generates valid deterministic grids for all 5 modes', () => {
  assert.equal(OPERATION_MODES.length, 5);

  for (const mode of OPERATION_MODES) {
    const g1 = generateOperationGrid(createRng(2025), mode.id);
    const g2 = generateOperationGrid(createRng(2025), mode.id);
    assert.deepEqual(g1, g2, `Mode ${mode.id} must be deterministic`);
    assert.equal(g1.leftNos.length, mode.rows);
    assert.equal(g1.topNos.length, mode.cols);
    assert.equal(g1.totalCells, mode.rows * mode.cols);

    for (let r = 0; r < mode.rows; r += 1) {
      for (let c = 0; c < mode.cols; c += 1) {
        const ans = g1.answers[r][c];
        assert.equal(ans, computeCellAnswer(g1.leftNos[r], g1.topNos[c], mode.op));
        assert.ok(Number.isInteger(ans), `Expected integer answer in ${mode.id}`);
      }
    }
  }
});

test('subtraction mode guarantees 10 and 20 rows and division mode uses exact integer factors', () => {
  for (let seed = 1; seed <= 25; seed += 1) {
    const sub = generateOperationGrid(createRng(seed), 'sub5');
    assert.ok(sub.leftNos.includes(10), 'sub5 must include 10');
    assert.ok(sub.leftNos.includes(20), 'sub5 must include 20');

    const div = generateOperationGrid(createRng(seed), 'div5');
    const n = div.leftNos[0];
    for (const f of div.topNos) {
      assert.equal(n % f, 0, `${f} must evenly divide ${n}`);
    }
  }

  assert.deepEqual(getFactors(12), [1, 2, 3, 4, 6, 12]);
  assert.equal(formatClock(0), '0:00');
  assert.equal(formatClock(65), '1:05');
});
