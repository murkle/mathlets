/**
 * Transformation Matrices interactive mathlet controller (`Matrices/`).
 */

import { renderNav, renderFooter } from '../lib/nav.js';
import { bindQuickAdvance, createExerciseController } from '../lib/exercise.js';
import { createFormulaEditor, renderFormula } from '../lib/ggb-editor.js';
import { checkMatrixAnswer, generateMatrixQuestion } from './logic.js';

renderNav({ currentId: 'matrices', currentPath: 'Matrices/' });
renderFooter();

const levelSelectEl = document.getElementById('level-select');
const questionBadgeEl = document.getElementById('question-badge');
const seedBadgeEl = document.getElementById('seed-badge');
const scoreValueEl = document.getElementById('stat-score');
const streakValueEl = document.getElementById('stat-streak');
const bestStreakValueEl = document.getElementById('stat-best');

const questionProseEl = document.getElementById('question-prose');
const mounts = {
  m00: document.getElementById('editor-m00'),
  m01: document.getElementById('editor-m01'),
  m10: document.getElementById('editor-m10'),
  m11: document.getElementById('editor-m11'),
};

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
const initialLevel = params.get('level') === '0' ? '0' : '1';
levelSelectEl.value = initialLevel;

const editors = {};
let lastQuestionKey = '';

function clearEditors() {
  for (const ed of Object.values(editors)) ed?.clear();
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
      : 'Well done — review the matrix product below or try a new transformation.';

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
  mathletId: 'matrices',
  level: initialLevel,
  generateQuestion({ rng, level }) {
    return generateMatrixQuestion(rng, level);
  },
  checkAnswer: checkMatrixAnswer,
  onStateChange(snapshot) {
    const { state, question, feedback, hintVisible, solutionVisible } = snapshot;

    scoreValueEl.textContent = `${state.correct}/${state.attempted}`;
    streakValueEl.textContent = String(state.streak);
    bestStreakValueEl.textContent = String(state.bestStreak);
    seedBadgeEl.textContent = state.seed ? `Seed #${state.seed}` : 'Seeding…';
    questionBadgeEl.textContent = `Question #${state.questionNumber} · ${
      snapshot.level === '0' ? 'Single Transformation' : 'Combined Transformations'
    }`;

    if (question) {
      const qKey = `${snapshot.level}:${state.seed}:${question.promptText}`;
      if (qKey !== lastQuestionKey) {
        lastQuestionKey = qKey;
        questionProseEl.textContent = question.promptText;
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
  controller.submitAnswer({
    m00: editors.m00?.getValue() ?? '',
    m01: editors.m01?.getValue() ?? '',
    m10: editors.m10?.getValue() ?? '',
    m11: editors.m11?.getValue() ?? '',
  });
}

quickAdvance = bindQuickAdvance({
  controller,
  checkBtn,
  nextBtn,
  onSubmit: submitCurrentValue,
  onNext: async () => {
    clearEditors();
    await controller.nextQuestion();
    editors.m00?.focus();
  },
});

hintBtn.addEventListener('click', () => controller.showHint());
revealBtn.addEventListener('click', () => controller.revealSolution());
keyboardBtn.addEventListener('click', () => editors.m00?.toggleKeyboard());

resetBtn.addEventListener('click', async () => {
  clearEditors();
  await controller.resetProgress();
});

levelSelectEl.addEventListener('change', async () => {
  const nextLevel = levelSelectEl.value;
  const url = new URL(window.location.href);
  if (nextLevel === '1') url.searchParams.delete('level');
  else url.searchParams.set('level', nextLevel);
  window.history.replaceState({}, '', url);
  clearEditors();
  await controller.setLevel(nextLevel);
});

async function bootstrap() {
  const opts = {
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
    const [m00, m01, m10, m11] = await Promise.all([
      createFormulaEditor(mounts.m00, opts),
      createFormulaEditor(mounts.m01, opts),
      createFormulaEditor(mounts.m10, opts),
      createFormulaEditor(mounts.m11, opts),
      controller.init(),
    ]);
    Object.assign(editors, { m00, m01, m10, m11 });
  } catch (err) {
    console.error('Failed to initialize Matrices mathlet:', err);
  }
}

bootstrap();
