/**
 * SOHCAHTOA (Trigonometry) interactive mathlet controller (`SOHCAHTOA/`).
 */

import { renderNav, renderFooter } from '../lib/nav.js';
import { bindQuickAdvance, createExerciseController } from '../lib/exercise.js';
import { mountGeoGebraApplet } from '../lib/ggb-applet.js';
import { renderFormula } from '../lib/ggb-editor.js';
import { SOHCAHTOA_GGB_BASE64 } from './applet-data.js';
import {
  applySohcahtoaToApplet,
  checkSohcahtoaAnswer,
  generateSohcahtoaQuestion,
  METHODS,
} from './logic.js';

renderNav({ currentId: 'sohcahtoa', currentPath: 'SOHCAHTOA/' });
renderFooter();

const appletMountEl = document.getElementById('ggb-applet-mount');
const caseBadgeEl = document.getElementById('case-badge');
const seedBadgeEl = document.getElementById('seed-badge');
const scoreValueEl = document.getElementById('stat-score');
const streakValueEl = document.getElementById('stat-streak');
const bestStreakValueEl = document.getElementById('stat-best');

const choiceGridEl = document.getElementById('choice-grid');
const nextBtn = document.getElementById('btn-next');
const hintBtn = document.getElementById('btn-hint');
const revealBtn = document.getElementById('btn-reveal');
const resetBtn = document.getElementById('btn-reset');

const feedbackBoxEl = document.getElementById('feedback-box');
const hintBoxEl = document.getElementById('hint-box');
const solutionBoxEl = document.getElementById('solution-box');

let appletHandle = null;

async function ensureAppletMounted(initialSeed) {
  if (appletHandle) return appletHandle;
  appletHandle = await mountGeoGebraApplet(appletMountEl, {
    ggbBase64: SOHCAHTOA_GGB_BASE64,
    seed: initialSeed,
    width: 520,
    height: 380,
    borderColor: '#ffffff',
    showToolBar: false,
    showAlgebraInput: false,
    showMenuBar: false,
    showResetIcon: false,
    enableShiftDragZoom: false,
    showZoomButtons: false,
    preventFocus: true,
  });
  return appletHandle;
}

const choiceButtons = [];
for (const m of METHODS) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'choice-btn';
  btn.dataset.choice = m.id;
  btn.textContent = m.label;
  btn.addEventListener('click', () => controller.submitAnswer(m.id));
  choiceGridEl.appendChild(btn);
  choiceButtons.push(btn);
}

function setControlsDisabled(disabled) {
  for (const btn of choiceButtons) btn.disabled = disabled;
  nextBtn.disabled = disabled;
  hintBtn.disabled = disabled;
  revealBtn.disabled = disabled;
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
  mathletId: 'sohcahtoa',
  level: '0',
  async generateQuestion({ rng, seed }) {
    const q = generateSohcahtoaQuestion(rng);
    const { api } = await ensureAppletMounted(seed);
    applySohcahtoaToApplet(api, q);
    return q;
  },
  checkAnswer: checkSohcahtoaAnswer,
  onStateChange(snapshot) {
    const { state, question, feedback, hintVisible, solutionVisible, loading } = snapshot;

    scoreValueEl.textContent = `${state.correct}/${state.attempted}`;
    streakValueEl.textContent = String(state.streak);
    bestStreakValueEl.textContent = String(state.bestStreak);
    seedBadgeEl.textContent = state.seed ? `Seed #${state.seed}` : 'Seeding…';
    setControlsDisabled(loading);

    if (question) {
      caseBadgeEl.textContent = `Question #${state.questionNumber}`;
    }

    // Highlight selected button states
    for (const btn of choiceButtons) {
      btn.classList.remove('choice-btn--correct', 'choice-btn--incorrect');
      if (feedback?.status === 'correct' && btn.dataset.choice === question?.ratio) {
        btn.classList.add('choice-btn--correct');
      } else if (feedback?.status === 'incorrect' && btn.dataset.choice === state.lastInput) {
        btn.classList.add('choice-btn--incorrect');
      }
    }

    renderFeedback(feedback);
    renderHint(question, hintVisible);
    renderSolution(question, solutionVisible).catch(console.error);
    quickAdvance?.sync(snapshot);
  },
});

quickAdvance = bindQuickAdvance({
  controller,
  nextBtn,
  onNext: () => controller.nextQuestion(),
  focusNextOnCorrect: true,
});
hintBtn.addEventListener('click', () => controller.showHint());
revealBtn.addEventListener('click', () => controller.revealSolution());
resetBtn.addEventListener('click', () => controller.resetProgress());

setControlsDisabled(true);
controller.init().catch((err) => console.error('Failed to initialize SOHCAHTOA mathlet:', err));
