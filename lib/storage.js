/**
 * Scoped persistence layer replacing legacy cookieLib.js / SCORM storage.
 *
 * Persists question seed, score, streak, and mathlet-specific metadata per
 * `(mathletId, level)` scope in localStorage, with safe fallback to in-memory
 * storage when localStorage is unavailable or blocked.
 */

import { generateSeed, normalizeSeed } from './random.js';

export const STORAGE_PREFIX = 'mathlets:v1:';
const PREFS_KEY = `${STORAGE_PREFIX}_prefs`;

/**
 * Sanitize a scope segment (mathlet ID or level ID).
 *
 * @param {string} segment
 * @param {string} fallback
 * @returns {string}
 */
function sanitizeSegment(segment, fallback) {
  const cleaned = String(segment ?? '')
    .trim()
    .replace(/[^a-zA-Z0-9._-]/g, '_');
  return cleaned || fallback;
}

/**
 * Build the storage key for a mathlet and level.
 *
 * @param {string} mathletId
 * @param {string | number} [level='default']
 * @returns {string}
 */
export function makeStorageKey(mathletId, level = 'default') {
  const m = sanitizeSegment(mathletId, 'unknown');
  const l = sanitizeSegment(String(level), 'default');
  return `${STORAGE_PREFIX}${m}:${l}`;
}

/**
 * Create a Web Storage-compatible in-memory backend (used for tests and
 * environments where `localStorage` throws).
 */
export function createMemoryStorage() {
  const map = new Map();
  return {
    get length() {
      return map.size;
    },
    key(index) {
      return Array.from(map.keys())[index] ?? null;
    },
    getItem(key) {
      return map.has(key) ? map.get(key) : null;
    },
    setItem(key, value) {
      map.set(String(key), String(value));
    },
    removeItem(key) {
      map.delete(String(key));
    },
    clear() {
      map.clear();
    },
  };
}

let fallbackMemoryStorage = null;

/**
 * Resolve a usable Storage backend (explicit backend -> localStorage -> memory).
 *
 * @param {Storage} [backend]
 * @returns {Storage}
 */
export function getStorageBackend(backend) {
  if (backend && typeof backend.getItem === 'function' && typeof backend.setItem === 'function') {
    return backend;
  }
  try {
    const ls = globalThis.localStorage;
    if (ls) {
      const probeKey = `${STORAGE_PREFIX}__probe__`;
      ls.setItem(probeKey, '1');
      ls.removeItem(probeKey);
      return ls;
    }
  } catch {
    // Fall through to in-memory storage when cookies/localStorage are disabled.
  }
  if (!fallbackMemoryStorage) {
    fallbackMemoryStorage = createMemoryStorage();
  }
  return fallbackMemoryStorage;
}

/**
 * Build a fresh default exercise state object.
 */
export function createDefaultState() {
  return {
    version: 1,
    seed: null,
    questionNumber: 1,
    attempted: 0,
    correct: 0,
    streak: 0,
    bestStreak: 0,
    answeredCurrent: false,
    lastInput: '',
    extra: {},
    updatedAt: null,
  };
}

/**
 * Validate and normalize parsed state against the schema.
 *
 * @param {unknown} raw
 */
function sanitizeState(raw) {
  const base = createDefaultState();
  if (!raw || typeof raw !== 'object') {
    return base;
  }
  const obj = /** @type {Record<string, unknown>} */ (raw);
  return {
    version: 1,
    seed: normalizeSeed(obj.seed),
    questionNumber:
      Number.isInteger(obj.questionNumber) && obj.questionNumber >= 1
        ? obj.questionNumber
        : base.questionNumber,
    attempted:
      Number.isInteger(obj.attempted) && obj.attempted >= 0 ? obj.attempted : base.attempted,
    correct: Number.isInteger(obj.correct) && obj.correct >= 0 ? obj.correct : base.correct,
    streak: Number.isInteger(obj.streak) && obj.streak >= 0 ? obj.streak : base.streak,
    bestStreak:
      Number.isInteger(obj.bestStreak) && obj.bestStreak >= 0 ? obj.bestStreak : base.bestStreak,
    answeredCurrent: Boolean(obj.answeredCurrent),
    lastInput: typeof obj.lastInput === 'string' ? obj.lastInput : '',
    extra:
      obj.extra && typeof obj.extra === 'object' && !Array.isArray(obj.extra)
        ? { ...obj.extra }
        : {},
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : null,
  };
}

/**
 * Create a scoped store for a specific `(mathletId, level)` pair.
 *
 * @param {string} mathletId
 * @param {string | number} [level='default']
 * @param {{ backend?: Storage }} [options]
 */
export function createExerciseStore(mathletId, level = 'default', options = {}) {
  const key = makeStorageKey(mathletId, level);
  const storage = getStorageBackend(options.backend);

  function load() {
    try {
      const raw = storage.getItem(key);
      if (!raw) return createDefaultState();
      return sanitizeState(JSON.parse(raw));
    } catch {
      return createDefaultState();
    }
  }

  function save(state) {
    const clean = sanitizeState(state);
    clean.updatedAt = new Date().toISOString();
    try {
      storage.setItem(key, JSON.stringify(clean));
    } catch {
      // Ignore quota errors gracefully; state still returns cleanly in memory.
    }
    return clean;
  }

  function update(patchOrFn) {
    const current = load();
    const next =
      typeof patchOrFn === 'function' ? patchOrFn(current) : { ...current, ...patchOrFn };
    return save(next);
  }

  /**
   * Ensure a valid question seed exists in storage for this mathlet + level.
   * Preserves the existing seed across page reloads.
   *
   * @param {() => number} [seedGenerator]
   */
  function ensureSeed(seedGenerator = generateSeed) {
    const state = load();
    if (state.seed !== null) {
      return state;
    }
    const seed = normalizeSeed(seedGenerator()) ?? generateSeed();
    return save({ ...state, seed });
  }

  function clear() {
    try {
      storage.removeItem(key);
    } catch {
      // Ignore storage errors.
    }
  }

  return {
    key,
    mathletId,
    level: String(level),
    load,
    save,
    update,
    ensureSeed,
    clear,
  };
}

/**
 * Load a global UI preference.
 *
 * @template T
 * @param {string} name
 * @param {T} defaultValue
 * @param {Storage} [backend]
 * @returns {T}
 */
export function loadPreference(name, defaultValue, backend) {
  const storage = getStorageBackend(backend);
  try {
    const raw = storage.getItem(PREFS_KEY);
    if (!raw) return defaultValue;
    const prefs = JSON.parse(raw);
    if (prefs && typeof prefs === 'object' && Object.prototype.hasOwnProperty.call(prefs, name)) {
      return prefs[name];
    }
  } catch {
    // Fall back to defaultValue.
  }
  return defaultValue;
}

/**
 * Save a global UI preference.
 *
 * @param {string} name
 * @param {unknown} value
 * @param {Storage} [backend]
 */
export function savePreference(name, value, backend) {
  const storage = getStorageBackend(backend);
  let prefs = {};
  try {
    const raw = storage.getItem(PREFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') prefs = parsed;
    }
  } catch {
    prefs = {};
  }
  prefs[name] = value;
  try {
    storage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore quota errors.
  }
  return prefs;
}

/**
 * List all saved level keys belonging to a mathlet.
 *
 * @param {string} mathletId
 * @param {Storage} [backend]
 * @returns {string[]}
 */
export function listSavedLevels(mathletId, backend) {
  const storage = getStorageBackend(backend);
  const prefix = `${STORAGE_PREFIX}${sanitizeSegment(mathletId, 'unknown')}:`;
  const levels = [];
  for (let i = 0; i < storage.length; i += 1) {
    const k = storage.key(i);
    if (k && k.startsWith(prefix)) {
      levels.push(k.slice(prefix.length));
    }
  }
  return levels.sort();
}
