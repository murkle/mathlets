/**
 * Percentages interactive mathlet controller (`Percentages/`).
 * Supports Level 1 (Core Percentages) and Level 2 (Reverse & Compound Interest),
 * plus live evaluation preview as the student types their working in JLM `editor`.
 */

import { renderNav, renderFooter } from '../lib/nav.js';
import { bindQuickAdvance, createExerciseController } from '../lib/exercise.js';
import { createFormulaEditor, renderFormula } from '../lib/ggb-editor.js';
import {
  checkPercentageAnswer,
  evaluatePercentageWorking,
  generatePercentageQuestion,
} from './logic.js';

renderNav({ currentId: 'percentages', currentPath: 'Percentages/' });
renderFooter();

const levelSelectEl = document.getElementById('level-select');
const questionBadgeEl = document.getElementById('question-badge');
const seedBadgeEl = document.getElementById('seed-badge');
const scoreValueEl = document.getElementById('stat-score');
const streakValueEl = document.getElementById('stat-streak');
const bestStreakValueEl = document.getElementById('stat-best');

const questionProseEl = document.getElementById('question-prose');
const editorMountEl = document.getElementById('answer-editor-mount');
const liveEvalEl = document.getElementById('live-eval');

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
const initialLevel = params.get('level') === '1' ? '1' : '0';
levelSelectEl.value = initialLevel;

let editorHandle = null;
let lastQuestionKey = '';

function updateLivePreview(rawValue) {
  const res = evaluatePercentageWorking(rawValue);
  if (res.valid) {
    liveEvalEl.textContent = `= ${res.formatted}`;
  } else {
    liveEvalEl.textContent = '';
  }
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
      : 'Well done — review the multiplier method below or try a new question.';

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
  mathletId: 'percentages',
  level: initialLevel,
  generateQuestion({ rng, level }) {
    return generatePercentageQuestion(rng, level);
  },
  checkAnswer: checkPercentageAnswer,
  onStateChange(snapshot) {
    const { state, question, feedback, hintVisible, solutionVisible } = snapshot;

    scoreValueEl.textContent = `${state.correct}/${state.attempted}`;
    streakValueEl.textContent = String(state.streak);
    bestStreakValueEl.textContent = String(state.bestStreak);
    seedBadgeEl.textContent = state.seed ? `Seed #${state.seed}` : 'Seeding…';
    questionBadgeEl.textContent = `Question #${state.questionNumber} · ${
      snapshot.level === '1' ? 'Level 2 (GCSE)' : 'Level 1 (Core)'
    }`;

    if (question) {
      const qKey = `${snapshot.level}:${state.seed}:${question.promptText}`;
      if (qKey !== lastQuestionKey) {
        lastQuestionKey = qKey;
        questionProseEl.textContent = question.promptText;
        if (editorHandle) editorHandle.setValue(state.lastInput || '');
        updateLivePreview(state.lastInput || '');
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
    updateLivePreview('');
    await controller.nextQuestion();
    if (editorHandle) editorHandle.focus();
  },
});

hintBtn.addEventListener('click', () => controller.showHint());
revealBtn.addEventListener('click', () => controller.revealSolution());
keyboardBtn.addEventListener('click', () => editorHandle?.toggleKeyboard());

resetBtn.addEventListener('click', async () => {
  if (editorHandle) editorHandle.clear();
  updateLivePreview('');
  await controller.resetProgress();
});

levelSelectEl.addEventListener('change', async () => {
  const nextLevel = levelSelectEl.value;
  const url = new URL(window.location.href);
  if (nextLevel === '0') url.searchParams.delete('level');
  else url.searchParams.set('level', nextLevel);
  window.history.replaceState({}, '', url);
  if (editorHandle) editorHandle.clear();
  updateLivePreview('');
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
        onChange: ({ content, latex }) => updateLivePreview(content || latex),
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
      updateLivePreview(state.lastInput);
    }
  } catch (err) {
    console.error('Failed to initialize Percentages mathlet:', err);
  }
}

bootstrap();
