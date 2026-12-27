/**
 * Pure challenge catalog, GeoGebra state setup, and accuracy scoring for
 * Estimation / EyeBall (`EyeBall/`).
 *
 * Replaces the legacy 2009 Java `<applet>` and SCORM LMS debug console with
 * GeoGebra Web3D ES6 (`web3d.nocache.mjs`) and modern scoped persistence.
 */

export const EYEBALL_CHALLENGES = Object.freeze([
  { id: 1, title: 'Mark the midpoint', instruction: 'Drag the target point to the exact midpoint of the segment.' },
  { id: 2, title: 'Draw the perpendicular bisector', instruction: 'Position the line so it bisects the segment at a right angle (90°).' },
  { id: 3, title: 'Draw the angle bisector', instruction: 'Aim the ray so it splits the angle into two equal halves.' },
  { id: 4, title: 'Mark the point equidistant from the points', instruction: 'Place the point at the circumcentre — equally far from all three points.' },
  { id: 5, title: 'Mark the point of convergence', instruction: 'Place the point where the converging rays would meet if extended.' },
  { id: 6, title: 'Make an equilateral triangle', instruction: 'Drag the vertex so all three sides have the same length (all angles 60°).' },
  { id: 7, title: 'Make a right-angle', instruction: 'Adjust the ray so the angle is exactly 90°.' },
  { id: 8, title: 'Make a rhombus', instruction: 'Drag the vertex so all four sides are equal in length.' },
  { id: 9, title: 'Mark the centre of the circle', instruction: 'Drag the point to the exact centre of the circle.' },
  { id: 10, title: 'Mark the point equidistant from the lines', instruction: 'Place the point at the incentre — equally far from all three sides.' },
  { id: 11, title: 'Make a parallelogram', instruction: 'Drag the vertex so opposite sides are parallel and equal in length.' },
]);

export const MAX_SCORE_PER_ROUND = 10;
export const TOTAL_ROUNDS = EYEBALL_CHALLENGES.length;

/**
 * Compute points (0–10) and feedback from GeoGebra's `ANSWER` error metric.
 *
 * @param {number} rawError
 */
export function scoreEyeBallError(rawError) {
  const err = Number.isFinite(rawError) && rawError >= 0 ? rawError : 1000;

  if (err < 0.01) {
    return { points: 10, tier: 'perfect', error: err, message: 'Amazing! Spot on — 10 points!' };
  }
  if (err < 0.03) {
    return { points: 5, tier: 'great', error: err, message: 'Well done, almost perfect — 5 points!' };
  }
  if (err < 0.05) {
    return { points: 2, tier: 'good', error: err, message: 'Pretty good — 2 points!' };
  }
  if (err < 0.1) {
    return { points: 1, tier: 'close', error: err, message: 'Only just inside tolerance — 1 point!' };
  }
  if (err < 0.2) {
    return { points: 0, tier: 'miss', error: err, message: 'Almost — compare your estimate with the revealed target.' };
  }
  if (err < 0.5) {
    return { points: 0, tier: 'miss', error: err, message: 'A fair way off — check the revealed geometric target.' };
  }
  return {
    points: 0,
    tier: 'miss',
    error: err,
    message: 'Way off — look closely at the revealed exact construction and try the next round!',
  };
}

/**
 * Configure the GeoGebra EyeBall construction for challenge number `1..11`.
 */
export function applyEyeBallRoundToApplet(api, roundNumber) {
  if (!api || typeof api.evalCommand !== 'function') return;
  const clamped = Math.min(TOTAL_ROUNDS, Math.max(1, Math.round(roundNumber)));
  api.evalCommand('d = false');
  if (typeof api.setCoords === 'function') {
    api.setCoords('D', 0, 0);
    api.setCoords('C', 0, 0);
  }
  if (typeof api.setValue === 'function') {
    api.setValue('m', 1);
    api.setValue('n', 1);
  }
  if (typeof api.setVisible === 'function') {
    api.setVisible('type', false);
  }
  api.evalCommand(`type=${clamped}`);
}

/**
 * Reveal the exact geometric target (`d = true`) and read the `ANSWER` error metric.
 */
export function revealAndReadEyeBallError(api) {
  if (!api) return Number.NaN;
  const err = typeof api.getValue === 'function' ? api.getValue('ANSWER') : Number.NaN;
  if (typeof api.evalCommand === 'function') {
    api.evalCommand('d = true');
  }
  return err;
}
