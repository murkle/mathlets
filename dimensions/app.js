/**
 * Dimensions of Formulas interactive mathlet controller (`dimensions/`).
 */

import { renderNav, renderFooter } from '../lib/nav.js';
import { bindQuickAdvance, createExerciseController } from '../lib/exercise.js';
import { renderFormula } from '../lib/ggb-editor.js';
import {
  DIMENSION_CHOICES,
  checkDimensionAnswer,
  generateDimensionQuestion,
} from './logic.js';

renderNav({ currentId: 'dimensions', currentPath: 'dimensions/' });
renderFooter();

const questionBadgeEl = document.getElementById('question-badge');
const seedBadgeEl = document.getElementById('seed-badge');
const scoreValueEl = document.getElementById('stat-score');
const streakValueEl = document.getElementById('stat-streak');
const bestStreakValueEl = document.getElementById('stat-best');

const questionFormulaEl = document.getElementById('question-formula');
const choiceGridEl = document.getElementById('choice-grid');

const nextBtn = document.getElementById('btn-next');
const hintBtn = document.getElementById('btn-hint');
const revealBtn = document.getElementById('btn-reveal');
const resetBtn = document.getElementById('btn-reset');

const feedbackBoxEl = document.getElementById('feedback-box');
const hintBoxEl = document.getElementById('hint-box');
const solutionBoxEl = document.getElementById('solution-box');

let lastQuestionKey = '';
let lastWrongChoice = null;

function renderChoices(question, state) {
  choiceGridEl.innerHTML = DIMENSION_CHOICES.map((c) => {
    let cls = 'choice-btn';
    if (state.answeredCurrent && question && c.id === question.answer) {
      cls += ' is-correct';
    } else if (lastWrongChoice === c.id) {
      cls += ' is-wrong';
    }
    return `<button type="button" class="${cls}" data-choice="${c.id}" id="choice-${c.id}">${c.label}</button>`;
  }).join('');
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
    heading = 'Not quite yet';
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
    <p class="callout__title">Dimensional Analysis</p>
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
  mathletId: 'dimensions',
  level: '0',
  generateQuestion({ rng }) {
    return generateDimensionQuestion(rng);
  },
  checkAnswer: checkDimensionAnswer,
  onStateChange(snapshot) {
    const { state, question, feedback, hintVisible, solutionVisible } = snapshot;

    scoreValueEl.textContent = `${state.correct}/${state.attempted}`;
    streakValueEl.textContent = String(state.streak);
    bestStreakValueEl.textContent = String(state.bestStreak);
    seedBadgeEl.textContent = state.seed ? `Seed #${state.seed}` : 'Seeding…';
    questionBadgeEl.textContent = `Question #${state.questionNumber}`;

    if (question) {
      const qKey = `${state.seed}:${question.latex}`;
      if (qKey !== lastQuestionKey) {
        lastQuestionKey = qKey;
        lastWrongChoice = null;
        renderFormula(questionFormulaEl, question.latex, {
          size: 34,
          ariaLabel: question.latex,
        }).catch(console.error);
      }
    }

    renderChoices(question, state);
    renderFeedback(feedback);
    renderHint(question, hintVisible);
    renderSolution(question, solutionVisible).catch(console.error);
    quickAdvance?.sync(snapshot);
  },
});

choiceGridEl.addEventListener('click', (evt) => {
  const btn = evt.target.closest('button[data-choice]');
  if (!btn) return;
  const choiceId = Number(btn.getAttribute('data-choice'));
  const res = controller.submitAnswer(choiceId);
  if (res.status === 'incorrect') {
    lastWrongChoice = choiceId;
    const { question, state } = controller.getSnapshot();
    renderChoices(question, state);
  }
});

quickAdvance = bindQuickAdvance({
  controller,
  nextBtn,
  onNext: async () => {
    lastWrongChoice = null;
    await controller.nextQuestion();
  },
  focusNextOnCorrect: true,
});

hintBtn.addEventListener('click', () => controller.showHint());
revealBtn.addEventListener('click', () => controller.revealSolution());
resetBtn.addEventListener('click', async () => {
  lastWrongChoice = null;
  await controller.resetProgress();
});

controller.init();
