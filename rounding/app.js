/**
 * Rounding & Bounds interactive mathlet controller (`rounding/`).
 * Supports Level 1 (Rounding) and Level 2 (Rounding & Error Bounds with dual JLM editors).
 */

import { renderNav, renderFooter } from '../lib/nav.js';
import { bindQuickAdvance, createExerciseController } from '../lib/exercise.js';
import { createFormulaEditor, renderFormula } from '../lib/ggb-editor.js';
import { checkRoundingAnswer, generateRoundingQuestion } from './logic.js';

renderNav({ currentId: 'rounding', currentPath: 'rounding/' });
renderFooter();

const levelSelectEl = document.getElementById('level-select');
const questionBadgeEl = document.getElementById('question-badge');
const seedBadgeEl = document.getElementById('seed-badge');
const scoreValueEl = document.getElementById('stat-score');
const streakValueEl = document.getElementById('stat-streak');
const bestStreakValueEl = document.getElementById('stat-best');

const questionProseEl = document.getElementById('question-prose');
const questionFormulaEl = document.getElementById('question-formula');

const singleRowEl = document.getElementById('single-answer-row');
const singleEditorMountEl = document.getElementById('single-editor-mount');

const boundsRowEl = document.getElementById('bounds-answer-row');
const lowerEditorMountEl = document.getElementById('lower-editor-mount');
const boundsMidFormulaEl = document.getElementById('bounds-mid-formula');
const upperEditorMountEl = document.getElementById('upper-editor-mount');

const answerLabelEl = document.getElementById('answer-label');
const checkBtn = document.getElementById('btn-check');
const nextBtn = document.getElementById('btn-next');
const hintBtn = document.getElementById('btn-hint');
const revealBtn = document.getElementById('btn-reveal');
const keyboardBtn = document.getElementById('btn-keyboard');
const resetBtn = document.getElementById('btn-reset');

const feedbackBoxEl = document.getElementById('feedback-box');
const hintBoxEl = document.getElementById('hint-box');
const solutionBoxEl = document.getElementById('solution-box');

const params = new URLSearchParams(window.location.search);
// Bug fix from original: default to Level 0 (Level 1: Rounding) when ?level is absent
const initialLevel = params.get('level') === '1' ? '1' : '0';
levelSelectEl.value = initialLevel;

let singleEditor = null;
let lowerEditor = null;
let upperEditor = null;
let lastQuestionKey = '';

function getActiveEditorForKeyboard() {
  const { question } = controller.getSnapshot();
  if (question?.mode === 'bounds') return lowerEditor;
  return singleEditor;
}

function clearEditors() {
  singleEditor?.clear();
  lowerEditor?.clear();
  upperEditor?.clear();
}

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

  const body =
    feedback.message && feedback.message.trim().toLowerCase() !== heading.trim().toLowerCase()
      ? feedback.message
      : 'Well done — review the working below or try a new question.';

  feedbackBoxEl.hidden = false;
  feedbackBoxEl.className = `callout ${variant}`;
  feedbackBoxEl.innerHTML = `
    <p class="callout__title">${heading}</p>
    <p class="callout__body">${body}</p>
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
    await renderFormula(formula, step.latex, { size: 20, ariaLabel: step.latex });
  }
}

let quickAdvance = null;

const controller = createExerciseController({
  mathletId: 'rounding',
  level: initialLevel,
  generateQuestion({ rng, level }) {
    return generateRoundingQuestion(rng, level);
  },
  checkAnswer: checkRoundingAnswer,
  onStateChange(snapshot) {
    const { state, question, feedback, hintVisible, solutionVisible } = snapshot;

    scoreValueEl.textContent = `${state.correct}/${state.attempted}`;
    streakValueEl.textContent = String(state.streak);
    bestStreakValueEl.textContent = String(state.bestStreak);
    seedBadgeEl.textContent = state.seed ? `Seed #${state.seed}` : 'Seeding…';
    questionBadgeEl.textContent = `Question #${state.questionNumber} · ${
      snapshot.level === '1' ? 'Level 2 (Rounding & Bounds)' : 'Level 1 (Rounding)'
    }`;

    if (question) {
      const isBounds = question.mode === 'bounds';
      singleRowEl.hidden = isBounds;
      boundsRowEl.hidden = !isBounds;
      answerLabelEl.textContent = isBounds
        ? 'Enter the lower and upper bounds within which x must lie:'
        : 'Enter the rounded value (press Enter or click Check):';

      const qKey = `${snapshot.level}:${state.seed}:${question.promptLatex}`;
      if (qKey !== lastQuestionKey) {
        lastQuestionKey = qKey;
        questionProseEl.textContent = question.promptText;
        renderFormula(questionFormulaEl, question.promptLatex, {
          size: 26,
          ariaLabel: question.promptText,
        }).catch(console.error);
        clearEditors();
      }
    }

    renderFeedback(feedback);
    renderHint(question, hintVisible);
    renderSolution(question, solutionVisible).catch(console.error);
    quickAdvance?.sync(snapshot);
  },
});

function submitCurrentValue() {
  const { question } = controller.getSnapshot();
  if (question?.mode === 'bounds') {
    controller.submitAnswer({
      lower: lowerEditor ? lowerEditor.getValue() : '',
      upper: upperEditor ? upperEditor.getValue() : '',
    });
  } else {
    controller.submitAnswer(singleEditor ? singleEditor.getValue() : '');
  }
}

quickAdvance = bindQuickAdvance({
  controller,
  checkBtn,
  nextBtn,
  onSubmit: submitCurrentValue,
  onNext: async () => {
    clearEditors();
    await controller.nextQuestion();
    const active = getActiveEditorForKeyboard();
    active?.focus();
  },
});

hintBtn.addEventListener('click', () => controller.showHint());
revealBtn.addEventListener('click', () => controller.revealSolution());
keyboardBtn.addEventListener('click', () => getActiveEditorForKeyboard()?.toggleKeyboard());

resetBtn.addEventListener('click', async () => {
  clearEditors();
  await controller.resetProgress();
});

levelSelectEl.addEventListener('change', async () => {
  const nextLevel = levelSelectEl.value;
  const url = new URL(window.location.href);
  if (nextLevel === '0') url.searchParams.delete('level');
  else url.searchParams.set('level', nextLevel);
  window.history.replaceState({}, '', url);
  clearEditors();
  await controller.setLevel(nextLevel);
});

async function bootstrap() {
  const editorOpts = {
    fontSize: 22,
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
  };

  try {
    const [edSingle, edLower, edUpper] = await Promise.all([
      createFormulaEditor(singleEditorMountEl, editorOpts),
      createFormulaEditor(lowerEditorMountEl, editorOpts),
      createFormulaEditor(upperEditorMountEl, editorOpts),
      renderFormula(boundsMidFormulaEl, '\\le x <', {
        size: 24,
        ariaLabel: 'less than or equal to x less than',
      }),
      controller.init(),
    ]);
    singleEditor = edSingle;
    lowerEditor = edLower;
    upperEditor = edUpper;
  } catch (err) {
    console.error('Failed to initialize Rounding mathlet:', err);
  }
}

bootstrap();
