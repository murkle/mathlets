/**
 * Deterministic seeded PRNG and GeoGebra seed helpers.
 *
 * Seeds are normalized to positive 31-bit signed integers [1, 2147483646]
 * so the same seed can be persisted in storage, fed to Mulberry32 in JS,
 * and passed directly to GeoGebra via `randomSeed` and `SetSeed(seed)`.
 */

export const MIN_SEED = 1;
export const MAX_SEED = 2147483646;

/**
 * Coerce any numeric or string input into a valid positive 31-bit seed.
 * Returns null if the value cannot be normalized (e.g., null, undefined, NaN).
 *
 * @param {unknown} value
 * @returns {number | null}
 */
export function normalizeSeed(value) {
  if (value === null || value === undefined || value === '') {
    return null;
  }
  const num = typeof value === 'number' ? value : Number(String(value).trim());
  if (!Number.isFinite(num)) {
    return null;
  }
  const intVal = Math.abs(Math.trunc(num));
  if (intVal >= MIN_SEED && intVal <= MAX_SEED) {
    return intVal;
  }
  const span = MAX_SEED - MIN_SEED + 1;
  return MIN_SEED + (intVal % span);
}

/**
 * Generate a fresh valid positive 31-bit integer seed.
 *
 * @param {() => number} [randomFloat] Optional custom float generator in [0, 1).
 * @returns {number}
 */
export function generateSeed(randomFloat) {
  if (typeof randomFloat === 'function') {
    const raw = Math.floor(Math.abs(randomFloat()) * MAX_SEED);
    return normalizeSeed(raw) ?? MIN_SEED;
  }
  if (globalThis.crypto && typeof globalThis.crypto.getRandomValues === 'function') {
    const buf = new Uint32Array(1);
    globalThis.crypto.getRandomValues(buf);
    return normalizeSeed(buf[0] & 0x7fffffff) ?? MIN_SEED;
  }
  return normalizeSeed(Math.floor(Math.random() * MAX_SEED) + 1) ?? MIN_SEED;
}

/**
 * Deterministically mix a seed with an integer or string salt (SplitMix32-style).
 * Useful for deriving independent JS and GeoGebra sub-streams from one stored seed.
 *
 * @param {number} seed
 * @param {number | string} [salt=1]
 * @returns {number}
 */
export function deriveSeed(seed, salt = 1) {
  let h = (normalizeSeed(seed) ?? MIN_SEED) >>> 0;
  if (typeof salt === 'string') {
    for (let i = 0; i < salt.length; i += 1) {
      h = Math.imul(h ^ salt.charCodeAt(i), 0x45d9f3b) >>> 0;
    }
  } else {
    h = (h + Math.imul((Number(salt) | 0) >>> 0, 0x9e3779b9)) >>> 0;
  }
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
  h = (h ^ (h >>> 16)) >>> 0;
  return normalizeSeed(h & 0x7fffffff) ?? MIN_SEED;
}

/**
 * Advance deterministically from the current seed to a new distinct seed.
 *
 * @param {number} currentSeed
 * @returns {number}
 */
export function nextSeed(currentSeed) {
  const base = normalizeSeed(currentSeed) ?? MIN_SEED;
  const candidate = deriveSeed(base, 0x9e3779b9);
  return candidate === base ? normalizeSeed(base + 1) : candidate;
}

/**
 * Create a deterministic Mulberry32 PRNG instance.
 *
 * @param {number} seed
 */
export function createRng(seed) {
  const normalized = normalizeSeed(seed) ?? MIN_SEED;
  let state = normalized >>> 0;

  /**
   * Return next uniform float in [0, 1).
   * @returns {number}
   */
  function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /**
   * Return an integer uniformly in [min, max] inclusive.
   * @param {number} min
   * @param {number} max
   * @returns {number}
   */
  function int(min, max) {
    const lo = Math.ceil(Math.min(min, max));
    const hi = Math.floor(Math.max(min, max));
    return lo + Math.floor(next() * (hi - lo + 1));
  }

  /**
   * Return a non-zero integer in [min, max] inclusive.
   * @param {number} min
   * @param {number} max
   * @returns {number}
   */
  function nonZeroInt(min, max) {
    const lo = Math.ceil(Math.min(min, max));
    const hi = Math.floor(Math.max(min, max));
    if (lo === 0 && hi === 0) {
      throw new RangeError('nonZeroInt range cannot contain only 0');
    }
    const candidates = [];
    for (let v = lo; v <= hi; v += 1) {
      if (v !== 0) candidates.push(v);
    }
    return candidates[Math.floor(next() * candidates.length)];
  }

  /**
   * Pick a single element from a non-empty array.
   * @template T
   * @param {readonly T[]} items
   * @returns {T}
   */
  function pick(items) {
    if (!Array.isArray(items) || items.length === 0) {
      throw new RangeError('pick() requires a non-empty array');
    }
    return items[Math.floor(next() * items.length)];
  }

  /**
   * Return a new Fisher-Yates shuffled copy of an array.
   * @template T
   * @param {readonly T[]} items
   * @returns {T[]}
   */
  function shuffle(items) {
    const copy = Array.from(items);
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(next() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  /**
   * Return true with probability `probability`.
   * @param {number} [probability=0.5]
   * @returns {boolean}
   */
  function boolean(probability = 0.5) {
    return next() < probability;
  }

  return {
    seed: normalized,
    next,
    int,
    nonZeroInt,
    pick,
    shuffle,
    boolean,
  };
}

/**
 * Format a GeoGebra `SetSeed(...)` command for a normalized integer seed.
 *
 * @param {number} seed
 * @returns {string}
 */
export function buildGgbSetSeedCommand(seed) {
  const normalized = normalizeSeed(seed) ?? MIN_SEED;
  return `SetSeed(${normalized})`;
}

/**
 * Apply a deterministic seed to a live GeoGebra applet API and optionally
 * trigger `UpdateConstruction()` so random objects recompute deterministically.
 *
 * @param {{ evalCommand?: (cmd: string) => unknown }} ggbApi
 * @param {number} seed
 * @param {{ update?: boolean }} [options]
 * @returns {number} The normalized seed applied to the applet.
 */
export function applyGgbSeed(ggbApi, seed, { update = true } = {}) {
  const normalized = normalizeSeed(seed) ?? MIN_SEED;
  if (ggbApi && typeof ggbApi.evalCommand === 'function') {
    ggbApi.evalCommand(buildGgbSetSeedCommand(normalized));
    if (update) {
      ggbApi.evalCommand('UpdateConstruction()');
    }
  }
  return normalized;
}
