/**
 * Fractions interactive mathlet controller (`Fractions/`).
 * Also shared by `AlgebraicFractions/` via `mountFractionsApp`.
 */

import { renderNav, renderFooter } from '../lib/nav.js';
import { bindQuickAdvance, createExerciseController } from '../lib/exercise.js';
import { createFormulaEditor, renderFormula } from '../lib/ggb-editor.js';
import { checkFractionAnswer, generateFractionQuestion, LEVEL_LABELS } from './logic.js';

/**
 * Mount the Fractions / Algebraic Fractions controller on the current page.
 *
 * @param {{ navId?: string, navPath?: string, defaultLevel?: '0' | '1' }} [config]
 */
export function mountFractionsApp({
  navId = 'fractions',
  navPath = 'Fractions/',
  defaultLevel = '0',
} = {}) {
  renderNav({ currentId: navId, currentPath: navPath });
  renderFooter();

  const levelSelectEl = document.getElementById('level-select');
  const questionBadgeEl = document.getElementById('question-badge');
  const seedBadgeEl = document.getElementById('seed-badge');
  const scoreValueEl = document.getElementById('stat-score');
  const streakValueEl = document.getElementById('stat-streak');
  const bestStreakValueEl = document.getElementById('stat-best');

  const questionFormulaEl = document.getElementById('question-formula');
  const answerLabelEl = document.getElementById('answer-label');
  const editorMountEl = document.getElementById('answer-editor-mount');

  const checkBtn = document.getElementById('btn-check');
  const nextBtn = document.getElementById('btn-next');
  const hintBtn = document.getElementById('btn-hint');
  const revealBtn = document.getElementById('btn-reveal');
  const keyboardBtn = document.getElementById('btn-keyboard');
  const resetBtn = document.getElementById('btn-reset');

  const feedbackBoxEl = document.getElementById('feedback-box');
  const hintBoxEl = document.getElementById('hint-box');
  const solutionBoxEl = document.getElementById('solution-box');

  const VALID_LEVELS = new Set(['0', '1']);
  const params = new URLSearchParams(window.location.search);
  const requestedLevel = params.get('level') ?? defaultLevel;
  const initialLevel = VALID_LEVELS.has(requestedLevel) ? requestedLevel : defaultLevel;
  levelSelectEl.value = initialLevel;

  let editorHandle = null;
  let lastQuestionKey = '';

  function updateAnswerPrompt(level) {
    if (level === '1') {
      answerLabelEl.innerHTML =
        'Enter a single algebraic fraction (use <code>/</code> for fractions, e.g. <code>(2x+5)/x^2</code>):';
    } else {
      answerLabelEl.innerHTML =
        'Enter your answer as a single fraction (e.g. <code>-7/4</code> or <code>2/3</code>):';
    }
  }

  updateAnswerPrompt(initialLevel);

  function renderFeedback(feedback) {
    if (!feedback) {
      feedbackBoxEl.hidden = true;
      feedbackBoxEl.replaceChildren();
      return;
    }
    let variant = 'callout--neutral';
    let heading = 'Check your answer';
    if (feedback.status === 'correct') {
      variant = 'callout--correct';
      heading = 'Correct!';
    } else if (feedback.status === 'incorrect' || feedback.status === 'invalid') {
      variant = 'callout--incorrect';
      heading = feedback.status === 'invalid' ? 'Check your entry' : 'Not quite yet';
    } else if (feedback.status === 'revealed') {
      variant = 'callout--neutral';
      heading = 'Worked solution';
    }

    feedbackBoxEl.hidden = false;
    feedbackBoxEl.className = `callout ${variant}`;
    feedbackBoxEl.innerHTML = `
      <p class="callout__title">${heading}</p>
      <p class="callout__body">${feedback.message}</p>
    `;
  }

  function renderHint(question, visible) {
    if (!visible || !question) {
      hintBoxEl.hidden = true;
      hintBoxEl.replaceChildren();
      return;
    }
    hintBoxEl.hidden = false;
    hintBoxEl.className = 'callout callout--hint';
    hintBoxEl.innerHTML = `
      <p class="callout__title">Hint</p>
      <p class="callout__body">${question.hint}</p>
    `;
  }

  async function renderSolution(question, visible) {
    if (!visible || !question) {
      solutionBoxEl.hidden = true;
      solutionBoxEl.replaceChildren();
      return;
    }

    solutionBoxEl.hidden = false;
    solutionBoxEl.className = 'callout callout--neutral';
    solutionBoxEl.innerHTML = `
      <p class="callout__title">Worked Solution</p>
      <div class="solution-steps" id="solution-steps-list"></div>
    `;

    const list = solutionBoxEl.querySelector('#solution-steps-list');
    for (const step of question.steps) {
      const row = document.createElement('div');
      row.className = 'solution-step';
      const note = document.createElement('div');
      note.className = 'solution-step__note';
      note.textContent = step.note;
      const formula = document.createElement('div');
      formula.className = 'solution-step__formula';
      row.append(note, formula);
      list.appendChild(row);
      await renderFormula(formula, step.latex, { size: 22, ariaLabel: step.latex });
    }
  }

  let quickAdvance = null;

  const controller = createExerciseController({
    mathletId: 'fractions',
    level: initialLevel,
    generateQuestion({ rng, level }) {
      return generateFractionQuestion(rng, level);
    },
    checkAnswer: checkFractionAnswer,
    onStateChange(snapshot) {
      const { state, question, feedback, hintVisible, solutionVisible } = snapshot;

      scoreValueEl.textContent = `${state.correct}/${state.attempted}`;
      streakValueEl.textContent = String(state.streak);
      bestStreakValueEl.textContent = String(state.bestStreak);
      seedBadgeEl.textContent = state.seed ? `Seed #${state.seed}` : 'Seeding…';
      questionBadgeEl.textContent = `Question #${state.questionNumber} · ${LEVEL_LABELS[snapshot.level] ?? 'Level 1'}`;
      updateAnswerPrompt(snapshot.level);

      if (question) {
        const qKey = `${snapshot.level}:${state.seed}:${question.latex}`;
        if (qKey !== lastQuestionKey) {
          lastQuestionKey = qKey;
          renderFormula(questionFormulaEl, question.latex, {
            size: 32,
            ariaLabel: `Write as a single fraction: ${question.latex}`,
          }).catch(console.error);
          if (editorHandle) {
            editorHandle.setValue(state.lastInput || '');
          }
        }
      }

      renderFeedback(feedback);
      renderHint(question, hintVisible);
      renderSolution(question, solutionVisible).catch(console.error);
      quickAdvance?.sync(snapshot);
    },
  });

  function submitCurrentValue() {
    controller.submitAnswer(editorHandle ? editorHandle.getValue() : '');
  }

  quickAdvance = bindQuickAdvance({
    controller,
    checkBtn,
    nextBtn,
    onSubmit: submitCurrentValue,
    onNext: async () => {
      if (editorHandle) editorHandle.clear();
      await controller.nextQuestion();
      if (editorHandle) editorHandle.focus();
    },
  });

  hintBtn.addEventListener('click', () => controller.showHint());
  revealBtn.addEventListener('click', () => controller.revealSolution());
  keyboardBtn.addEventListener('click', () => editorHandle?.toggleKeyboard());

  resetBtn.addEventListener('click', async () => {
    if (editorHandle) editorHandle.clear();
    await controller.resetProgress();
  });

  levelSelectEl.addEventListener('change', async () => {
    const nextLevel = levelSelectEl.value;
    const url = new URL(window.location.href);
    if (nextLevel === defaultLevel) url.searchParams.delete('level');
    else url.searchParams.set('level', nextLevel);
    window.history.replaceState({}, '', url);
    if (editorHandle) editorHandle.clear();
    await controller.setLevel(nextLevel);
  });

  async function bootstrap() {
    try {
      const [editorCtrl] = await Promise.all([
        createFormulaEditor(editorMountEl, {
          fontSize: 24,
          keyboardType: 'scientific',
          showKeyboardOnFocus: false,
          foregroundColor: '#182030',
          backgroundColor: '#ffffff',
          preventFocus: true,
          onSubmit: () => quickAdvance.submit(),
          onKeyboardChange: (isOpen) => {
            keyboardBtn.setAttribute('aria-pressed', String(isOpen));
            keyboardBtn.textContent = isOpen ? 'Hide keypad' : 'Math keypad';
          },
        }),
        controller.init(),
      ]);
      editorHandle = editorCtrl;
      const { state } = controller.getSnapshot();
      if (state.lastInput) {
        editorHandle.setValue(state.lastInput);
      }
    } catch (err) {
      console.error('Failed to initialize Fractions mathlet:', err);
    }
  }

  bootstrap();
}

// Auto-mount when loaded directly by Fractions/index.html
if (document.body?.dataset?.mathlet === 'fractions') {
  mountFractionsApp({ navId: 'fractions', navPath: 'Fractions/', defaultLevel: '0' });
}
