/**
 * Shared exercise lifecycle controller for all mathlets.
 *
 * Manages per-mathlet, per-level persistence (`lib/storage.js`), deterministic
 * seeded question generation (`lib/random.js`), answer checking, hints,
 * worked solutions, and reload-safe question state.
 */

import { createRng, generateSeed, nextSeed, normalizeSeed } from './random.js';
import { createExerciseStore } from './storage.js';
import { checkNumericAnswer } from './math-eval.js';

/**
 * Create a reusable exercise controller.
 *
 * @param {{
 *   mathletId: string,
 *   level?: string | number,
 *   backend?: Storage,
 *   generateQuestion: (context: {
 *     seed: number,
 *     rng: ReturnType<typeof createRng>,
 *     level: string,
 *     questionNumber: number,
 *   }) => Promise<any> | any,
 *   checkAnswer?: (rawInput: string, question: any) => {
 *     valid: boolean,
 *     correct: boolean,
 *     message?: string,
 *     numericValue?: number | null,
 *     error?: string | null,
 *   },
 *   onStateChange?: (snapshot: any) => void,
 * }} config
 */
export function createExerciseController(config) {
  if (!config || !config.mathletId) {
    throw new TypeError('createExerciseController requires a mathletId');
  }
  if (typeof config.generateQuestion !== 'function') {
    throw new TypeError('createExerciseController requires a generateQuestion function');
  }

  let currentLevel = String(config.level ?? 'default');
  let store = createExerciseStore(config.mathletId, currentLevel, { backend: config.backend });
  let state = store.load();
  let currentQuestion = null;
  let lastFeedback = null;
  let hintVisible = false;
  let solutionVisible = false;
  let loading = false;

  function getSnapshot() {
    return {
      mathletId: config.mathletId,
      level: currentLevel,
      state: { ...state, extra: { ...state.extra } },
      question: currentQuestion,
      feedback: lastFeedback,
      hintVisible,
      solutionVisible,
      loading,
    };
  }

  function emit() {
    if (typeof config.onStateChange === 'function') {
      config.onStateChange(getSnapshot());
    }
  }

  async function loadCurrentQuestion() {
    loading = true;
    hintVisible = false;
    solutionVisible = false;
    lastFeedback = null;
    emit();

    state = store.ensureSeed(generateSeed);
    const rng = createRng(state.seed);

    try {
      currentQuestion = await config.generateQuestion({
        seed: state.seed,
        rng,
        level: currentLevel,
        questionNumber: state.questionNumber,
      });
    } finally {
      loading = false;
    }

    emit();
    return getSnapshot();
  }

  /**
   * Initialize the controller and restore (or seed) the active question.
   * Calling init() across reloads preserves the exact stored seed & question.
   */
  async function init() {
    state = store.ensureSeed(generateSeed);
    return loadCurrentQuestion();
  }

  /**
   * Check a student's answer against the active question.
   *
   * @param {string} rawInput
   */
  function submitAnswer(rawInput) {
    if (!currentQuestion) {
      return { status: 'no-question', valid: false, correct: false };
    }

    const checker =
      typeof config.checkAnswer === 'function'
        ? config.checkAnswer
        : (input, q) =>
            checkNumericAnswer(input, q.answer, {
              tolerance: q.tolerance ?? 1e-6,
              stripDegrees: Boolean(q.stripDegrees),
            });

    const result = checker(rawInput, currentQuestion);

    if (!result.valid) {
      lastFeedback = {
        status: 'invalid',
        message: result.message ?? result.error ?? 'Please enter a valid answer.',
      };
      emit();
      return lastFeedback;
    }

    if (state.answeredCurrent) {
      lastFeedback = {
        status: result.correct ? 'correct' : 'incorrect',
        alreadyAnswered: true,
        message: result.correct
          ? 'Correct! Click "New Question" to continue.'
          : 'Not quite — try again or view the worked solution.',
      };
      emit();
      return lastFeedback;
    }

    if (result.correct) {
      const nextStreak = state.streak + 1;
      state = store.update((prev) => ({
        ...prev,
        attempted: prev.attempted + 1,
        correct: prev.correct + 1,
        streak: nextStreak,
        bestStreak: Math.max(prev.bestStreak, nextStreak),
        answeredCurrent: true,
        lastInput: String(rawInput ?? ''),
      }));
      solutionVisible = true;
      lastFeedback = {
        status: 'correct',
        message: result.message ?? 'Correct!',
        numericValue: result.numericValue ?? null,
      };
    } else {
      state = store.update((prev) => ({
        ...prev,
        attempted: prev.attempted + 1,
        streak: 0,
        lastInput: String(rawInput ?? ''),
      }));
      lastFeedback = {
        status: 'incorrect',
        message: result.message ?? 'Not quite — check your working and try again.',
        numericValue: result.numericValue ?? null,
      };
    }

    emit();
    return lastFeedback;
  }

  /**
   * Toggle or show a hint for the current question without revealing the answer.
   */
  function showHint() {
    hintVisible = true;
    emit();
    return getSnapshot();
  }

  /**
   * Reveal the worked solution for the current question.
   * Marks the current question as completed (resetting streak if unsolved).
   */
  function revealSolution() {
    if (!state.answeredCurrent) {
      state = store.update((prev) => ({
        ...prev,
        attempted: prev.attempted + 1,
        streak: 0,
        answeredCurrent: true,
      }));
    }
    solutionVisible = true;
    lastFeedback = {
      status: 'revealed',
      message: 'Solution shown below. Try a new question when ready.',
    };
    emit();
    return getSnapshot();
  }

  /**
   * Advance to a fresh question with a new persisted seed.
   *
   * @param {number} [explicitSeed] Optional explicit seed (primarily for testing/sharing)
   */
  async function nextQuestion(explicitSeed) {
    const newSeed = normalizeSeed(explicitSeed) ?? nextSeed(state.seed ?? generateSeed());
    state = store.update((prev) => ({
      ...prev,
      seed: newSeed,
      questionNumber: prev.questionNumber + 1,
      answeredCurrent: false,
      lastInput: '',
    }));
    return loadCurrentQuestion();
  }

  /**
   * Switch to another level/mode (each level maintains its own persisted seed & score).
   *
   * @param {string | number} nextLevel
   */
  async function setLevel(nextLevel) {
    const normalized = String(nextLevel ?? 'default');
    currentLevel = normalized;
    store = createExerciseStore(config.mathletId, currentLevel, { backend: config.backend });
    state = store.ensureSeed(generateSeed);
    return loadCurrentQuestion();
  }

  /**
   * Reset score, streak, and generate a brand new seed for the active level.
   */
  async function resetProgress() {
    store.clear();
    state = store.ensureSeed(generateSeed);
    return loadCurrentQuestion();
  }

  return {
    init,
    submitAnswer,
    showHint,
    revealSolution,
    nextQuestion,
    setLevel,
    resetProgress,
    getSnapshot,
    getStore: () => store,
  };
}
