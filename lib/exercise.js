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

function isOtherInteractiveTarget(target) {
  if (!target || typeof target.closest !== 'function') return false;
  return Boolean(
    target.closest('button, a, select, summary, [role="button"], [role="link"]'),
  );
}

function isInsideFormulaEditor(target) {
  if (!target || typeof target.closest !== 'function') return false;
  return Boolean(target.closest('.ggb-editor-host, .editor-shell'));
}

/**
 * Wire swift answer progression across a mathlet:
 * - Morphs `checkBtn` from `checkLabel` ("Check Answer", `.btn--primary`) to
 *   `nextLabel` ("New Question →", `.btn--success`) whenever the current question
 *   has been answered correctly, and restores it automatically on new questions,
 *   level switches, or resets.
 * - Pressing `<Enter>` a first time submits the answer; pressing `<Enter>` a
 *   second time once correct immediately triggers `onNext()` (whether focus stays
 *   inside the JLM editor, moved to the document body, or sits on `checkBtn`).
 * - Deduplicates a single physical `<Enter>` keystroke that emits both a JLM
 *   `editorKeyTyped` event and a DOM `keydown` event.
 *
 * @param {{
 *   controller: ReturnType<typeof createExerciseController>,
 *   checkBtn?: HTMLButtonElement | null,
 *   nextBtn?: HTMLButtonElement | null,
 *   onSubmit?: (() => void) | null,
 *   onNext: () => void | Promise<void>,
 *   checkLabel?: string,
 *   nextLabel?: string,
 *   isReadyToAdvance?: (snapshot: any) => boolean,
 *   submitOnBodyEnter?: boolean,
 *   focusNextOnCorrect?: boolean,
 *   targetDocument?: Document | null,
 *   cooldownMs?: number,
 *   now?: () => number,
 * }} options
 */
export function bindQuickAdvance(options) {
  const {
    controller,
    checkBtn = null,
    nextBtn = null,
    onSubmit = null,
    onNext,
    checkLabel = 'Check Answer',
    nextLabel = 'New Question →',
    isReadyToAdvance = (snapshot) => snapshot?.feedback?.status === 'correct',
    submitOnBodyEnter = false,
    focusNextOnCorrect = false,
    targetDocument = typeof document !== 'undefined' ? document : null,
    cooldownMs = 180,
    now = () => Date.now(),
  } = options ?? {};

  if (!controller || typeof controller.getSnapshot !== 'function') {
    throw new TypeError('bindQuickAdvance requires an exercise controller');
  }
  if (typeof onNext !== 'function') {
    throw new TypeError('bindQuickAdvance requires an onNext handler');
  }

  let ready = false;
  let advancing = false;
  let lastEnterAt = -Infinity;

  function applyButtonState(isReady) {
    if (!checkBtn) return;
    checkBtn.textContent = isReady ? nextLabel : checkLabel;
    if (checkBtn.classList) {
      checkBtn.classList.toggle('btn--success', isReady);
      checkBtn.classList.toggle('btn--primary', !isReady);
    }
    if (typeof checkBtn.setAttribute === 'function') {
      checkBtn.setAttribute('data-action', isReady ? 'next' : 'check');
    }
  }

  function sync(snapshot) {
    const nextReady = Boolean(snapshot && !snapshot.loading && isReadyToAdvance(snapshot));
    const becameReady = nextReady && !ready;
    ready = nextReady;
    applyButtonState(ready);

    if (becameReady && focusNextOnCorrect && nextBtn && typeof nextBtn.focus === 'function') {
      try {
        nextBtn.focus({ preventScroll: true });
      } catch {
        nextBtn.focus();
      }
    }
  }

  async function triggerNext() {
    if (advancing) return;
    const snap = controller.getSnapshot();
    if (snap.loading) return;
    advancing = true;
    try {
      await onNext();
    } finally {
      advancing = false;
    }
  }

  async function handleCheckClick() {
    if (advancing) return;
    const snap = controller.getSnapshot();
    if (snap.loading) return;
    if (isReadyToAdvance(snap)) {
      await triggerNext();
      return;
    }
    if (typeof onSubmit === 'function') {
      onSubmit();
    }
  }

  async function handleEditorSubmit() {
    const t = now();
    if (t - lastEnterAt < cooldownMs) return;
    if (advancing) return;
    const snap = controller.getSnapshot();
    if (snap.loading) return;
    lastEnterAt = t;
    if (isReadyToAdvance(snap)) {
      await triggerNext();
      return;
    }
    if (typeof onSubmit === 'function') {
      onSubmit();
    }
  }

  async function handleDocumentKeydown(evt) {
    if (!evt || evt.key !== 'Enter') return;
    if (evt.repeat || evt.altKey || evt.ctrlKey || evt.metaKey || evt.shiftKey) return;
    if (isOtherInteractiveTarget(evt.target)) return;

    const snap = controller.getSnapshot();
    if (snap.loading || advancing) return;

    const readyNow = isReadyToAdvance(snap);
    if (readyNow) {
      const t = now();
      if (typeof evt.preventDefault === 'function') evt.preventDefault();
      if (typeof evt.stopPropagation === 'function') evt.stopPropagation();
      if (t - lastEnterAt < cooldownMs) {
        return;
      }
      lastEnterAt = t;
      await triggerNext();
      return;
    }

    if (submitOnBodyEnter && typeof onSubmit === 'function' && !isInsideFormulaEditor(evt.target)) {
      const t = now();
      if (t - lastEnterAt < cooldownMs) return;
      if (typeof evt.preventDefault === 'function') evt.preventDefault();
      lastEnterAt = t;
      onSubmit();
    }
  }

  if (checkBtn && typeof checkBtn.addEventListener === 'function') {
    checkBtn.addEventListener('click', handleCheckClick);
  }
  if (nextBtn && typeof nextBtn.addEventListener === 'function') {
    nextBtn.addEventListener('click', triggerNext);
  }
  if (targetDocument && typeof targetDocument.addEventListener === 'function') {
    targetDocument.addEventListener('keydown', handleDocumentKeydown, true);
  }

  sync(controller.getSnapshot());

  return {
    sync,
    submit: handleEditorSubmit,
    next: triggerNext,
    isReady: () => ready,
    destroy() {
      if (checkBtn && typeof checkBtn.removeEventListener === 'function') {
        checkBtn.removeEventListener('click', handleCheckClick);
      }
      if (nextBtn && typeof nextBtn.removeEventListener === 'function') {
        nextBtn.removeEventListener('click', triggerNext);
      }
      if (targetDocument && typeof targetDocument.removeEventListener === 'function') {
        targetDocument.removeEventListener('keydown', handleDocumentKeydown, true);
      }
    },
  };
}

