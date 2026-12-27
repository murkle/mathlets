/**
 * Pure domain logic for Tables & Operation Squares (`OperationSquare/`).
 *
 * Modernized from mathlets.co.uk/OperationSquare/ covering all 5 original modes:
 * - `mul5`: Multiplication 5×5
 * - `mul10`: Multiplication 10×10
 * - `add5`: Addition 5×5
 * - `sub5`: Subtraction 5×5 (including 10 and 20 for number bonds)
 * - `div5`: Division 1×5 (exact integer factor division)
 *
 * Bug fixes from original:
 * - Fixed `LeftCells[currentrow].innerHTML = ""` bug that erased row headers while typing
 * - Fixed out-of-bounds crash on finishing the last cell (`Cells[rows][0]`)
 * - Deterministic grid generation from a persisted seed (reload keeps the same grid!)
 */

export const OPERATION_MODES = Object.freeze([
  { id: 'mul5', label: 'Multiplication 5 × 5', op: '*', opLatex: '\\times', rows: 5, cols: 5 },
  { id: 'mul10', label: 'Multiplication 10 × 10', op: '*', opLatex: '\\times', rows: 10, cols: 10 },
  { id: 'add5', label: 'Addition 5 × 5', op: '+', opLatex: '+', rows: 5, cols: 5 },
  { id: 'sub5', label: 'Subtraction 5 × 5', op: '-', opLatex: '-', rows: 5, cols: 5 },
  { id: 'div5', label: 'Division 1 × 5', op: '/', opLatex: '\\div', rows: 1, cols: 5 },
]);

const DIVISION_NUMBERS = Object.freeze([
  12, 16, 18, 20, 24, 28, 30, 32, 36, 40, 42, 45, 48, 50, 60, 70, 80, 90, 100,
]);

/**
 * Return all positive integer factors of `n` in ascending order.
 *
 * @param {number} n
 * @returns {number[]}
 */
export function getFactors(n) {
  const result = [];
  for (let i = 1; i <= n; i += 1) {
    if (n % i === 0) result.push(i);
  }
  return result;
}

/**
 * Look up an operation mode by ID (defaulting to `mul5`).
 *
 * @param {string} modeId
 */
export function getOperationMode(modeId) {
  return OPERATION_MODES.find((m) => m.id === modeId) ?? OPERATION_MODES[0];
}

/**
 * Compute the exact cell answer for `left <op> top`.
 *
 * @param {number} left
 * @param {number} top
 * @param {'*' | '+' | '-' | '/'} op
 * @returns {number}
 */
export function computeCellAnswer(left, top, op) {
  switch (op) {
    case '*':
      return left * top;
    case '+':
      return left + top;
    case '-':
      return left - top;
    case '/':
      return left / top;
    default:
      throw new Error(`Unsupported operation "${op}"`);
  }
}

/**
 * Generate a deterministic Operation Square grid from a seeded RNG and mode ID.
 *
 * @param {ReturnType<import('../lib/random.js').createRng>} rng
 * @param {string} [modeId='mul5']
 */
export function generateOperationGrid(rng, modeId = 'mul5') {
  const mode = getOperationMode(modeId);
  let leftNos;
  let topNos;

  if (mode.id === 'mul5') {
    leftNos = rng.shuffle([-1, 0, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]).slice(0, mode.rows);
    topNos = rng.shuffle([-1, 6, 7, 8, 9, 11, 12]).slice(0, mode.cols);
  } else if (mode.id === 'mul10') {
    leftNos = rng.shuffle([12, 11, 9, 8, 7, 6, 5, 4, 3, 0]);
    topNos = rng.shuffle([-1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  } else if (mode.id === 'add5') {
    leftNos = rng.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]).slice(0, mode.rows);
    topNos = rng.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]).slice(0, mode.cols);
  } else if (mode.id === 'sub5') {
    leftNos = rng.shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, mode.rows);
    topNos = rng.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]).slice(0, mode.cols);
    // Guarantee 10 and 20 appear in two distinct rows to practise number bonds to 10 and 20
    const [tenRow, twentyRow] = rng.shuffle([0, 1, 2, 3, 4]).slice(0, 2);
    leftNos[tenRow] = 10;
    leftNos[twentyRow] = 20;
  } else {
    // div5: 1 x 5 exact integer factor division
    const n = rng.pick(DIVISION_NUMBERS);
    leftNos = [n];
    topNos = rng.shuffle(getFactors(n)).slice(0, mode.cols);
  }

  const answers = leftNos.map((left) =>
    topNos.map((top) => computeCellAnswer(left, top, mode.op)),
  );

  return {
    mode,
    rows: mode.rows,
    cols: mode.cols,
    totalCells: mode.rows * mode.cols,
    leftNos,
    topNos,
    answers,
  };
}

/**
 * Format elapsed seconds as `M:SS`.
 *
 * @param {number} totalSeconds
 * @returns {string}
 */
export function formatClock(totalSeconds) {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}
