/**
 * PEDMAS / BIDMAS interactive mathlet controller (`BIDMAS/`).
 */

import { renderNav, renderFooter } from '../lib/nav.js';
import { bindQuickAdvance, createExerciseController } from '../lib/exercise.js';
import { createFormulaEditor, renderFormula } from '../lib/ggb-editor.js';
import { checkBidmasAnswer, generateBidmasQuestion } from './logic.js';

renderNav({ currentId: 'bidmas', currentPath: 'BIDMAS/' });
renderFooter();

const workspaceEl = document.getElementById('workspace');
const questionBadgeEl = document.getElementById('question-badge');
const seedBadgeEl = document.getElementById('seed-badge');
const scoreValueEl = document.getElementById('stat-score');
const streakValueEl = document.getElementById('stat-streak');
const bestStreakValueEl = document.getElementById('stat-best');
const scoreStripEl = document.getElementById('score-strip');

const questionFormulaEl = document.getElementById('question-formula');
const answerSectionEl = document.getElementById('answer-section');
const editorMountEl = document.getElementById('answer-editor-mount');

const checkBtn = document.getElementById('btn-check');
const nextBtn = document.getElementById('btn-next');
const hintBtn = document.getElementById('btn-hint');
const revealBtn = document.getElementById('btn-reveal');
const keyboardBtn = document.getElementById('btn-keyboard');
const resetBtn = document.getElementById('btn-reset');
const wholeClassBtn = document.getElementById('btn-whole-class');

const feedbackBoxEl = document.getElementById('feedback-box');
const hintBoxEl = document.getElementById('hint-box');
const solutionBoxEl = document.getElementById('solution-box');

let editorHandle = null;
let wholeClassMode = false;
let lastQuestionKey = '';

async function renderQuestionFormula(question) {
  if (!question) return;
  await renderFormula(questionFormulaEl, question.latex, {
    size: wholeClassMode ? 44 : 32,
    ariaLabel: `Evaluate ${question.expression}`,
  });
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
      : 'Well done — review the steps below or try a new question.';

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
  mathletId: 'bidmas',
  level: '0',
  generateQuestion({ rng }) {
    return generateBidmasQuestion(rng);
  },
  checkAnswer: checkBidmasAnswer,
  onStateChange(snapshot) {
    const { state, question, feedback, hintVisible, solutionVisible } = snapshot;

    scoreValueEl.textContent = `${state.correct}/${state.attempted}`;
    streakValueEl.textContent = String(state.streak);
    bestStreakValueEl.textContent = String(state.bestStreak);
    seedBadgeEl.textContent = state.seed ? `Seed #${state.seed}` : 'Seeding…';
    questionBadgeEl.textContent = `Question #${state.questionNumber}`;

    if (question) {
      const qKey = `${state.seed}:${question.expression}`;
      if (qKey !== lastQuestionKey) {
        lastQuestionKey = qKey;
        renderQuestionFormula(question).catch(console.error);
        if (editorHandle) editorHandle.setValue(state.lastInput || '');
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
    if (editorHandle && !wholeClassMode) editorHandle.focus();
  },
});

hintBtn.addEventListener('click', () => controller.showHint());
revealBtn.addEventListener('click', () => controller.revealSolution());
keyboardBtn.addEventListener('click', () => editorHandle?.toggleKeyboard());

resetBtn.addEventListener('click', async () => {
  if (editorHandle) editorHandle.clear();
  await controller.resetProgress();
});

wholeClassBtn.addEventListener('click', () => {
  wholeClassMode = !wholeClassMode;
  workspaceEl.classList.toggle('whole-class-active', wholeClassMode);
  answerSectionEl.hidden = wholeClassMode;
  scoreStripEl.hidden = wholeClassMode;
  wholeClassBtn.setAttribute('aria-pressed', String(wholeClassMode));
  wholeClassBtn.textContent = wholeClassMode ? 'Exit whole class mode' : 'Whole class mode';
  if (wholeClassMode && editorHandle) editorHandle.closeKeyboard();
  const { question } = controller.getSnapshot();
  renderQuestionFormula(question).catch(console.error);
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
    if (state.lastInput) editorHandle.setValue(state.lastInput);
  } catch (err) {
    console.error('Failed to initialize BIDMAS mathlet:', err);
  }
}

bootstrap();
