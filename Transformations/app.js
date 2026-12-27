/**
 * Geometric Transformations interactive mathlet controller (`Transformations/`).
 */

import { renderNav, renderFooter } from '../lib/nav.js';
import { bindQuickAdvance, createExerciseController } from '../lib/exercise.js';
import { mountGeoGebraApplet } from '../lib/ggb-applet.js';
import { renderFormula } from '../lib/ggb-editor.js';
import { TRANSFORMATIONS_GGB_BASE64 } from './applet-data.js';
import {
  applyTransformationToApplet,
  checkTransformationScore,
  generateTransformationQuestion,
  LEVEL_LABELS,
  resetDraggableVertices,
} from './logic.js';

renderNav({ currentId: 'transformations', currentPath: 'Transformations/' });
renderFooter();

const levelSelectEl = document.getElementById('level-select');
const appletMountEl = document.getElementById('ggb-applet-mount');
const caseBadgeEl = document.getElementById('case-badge');
const seedBadgeEl = document.getElementById('seed-badge');
const scoreValueEl = document.getElementById('stat-score');
const streakValueEl = document.getElementById('stat-streak');
const bestStreakValueEl = document.getElementById('stat-best');

const promptTextEl = document.getElementById('prompt-text');
const promptFormulaEl = document.getElementById('prompt-formula');

const checkBtn = document.getElementById('btn-check');
const resetShapeBtn = document.getElementById('btn-reset-shape');
const nextBtn = document.getElementById('btn-next');
const hintBtn = document.getElementById('btn-hint');
const revealBtn = document.getElementById('btn-reveal');
const resetBtn = document.getElementById('btn-reset');

const feedbackBoxEl = document.getElementById('feedback-box');
const hintBoxEl = document.getElementById('hint-box');
const solutionBoxEl = document.getElementById('solution-box');

const VALID_LEVELS = new Set(['0', '1', '2', '3', '4', '5']);
const params = new URLSearchParams(window.location.search);
const requestedLevel = params.get('level') ?? '5';
const initialLevel = VALID_LEVELS.has(requestedLevel) ? requestedLevel : '5';
levelSelectEl.value = initialLevel;

let appletHandle = null;
let currentInitialCoords = null;
let lastQuestionKey = '';

async function ensureAppletMounted(initialSeed) {
  if (appletHandle) return appletHandle;
  appletHandle = await mountGeoGebraApplet(appletMountEl, {
    ggbBase64: TRANSFORMATIONS_GGB_BASE64,
    seed: initialSeed,
    width: 540,
    height: 400,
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

function setControlsDisabled(disabled) {
  checkBtn.disabled = disabled;
  resetShapeBtn.disabled = disabled;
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
    <p class="callout__title">Transformation Rule</p>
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
  mathletId: 'transformations',
  level: initialLevel,
  async generateQuestion({ rng, seed, level }) {
    const q = generateTransformationQuestion(rng, level);
    const { api } = await ensureAppletMounted(seed);
    currentInitialCoords = applyTransformationToApplet(api, q, rng);
    return q;
  },
  checkAnswer() {
    const count = appletHandle?.api ? appletHandle.api.getValue('transformationcorrect') : 0;
    return checkTransformationScore(count);
  },
  onStateChange(snapshot) {
    const { state, question, feedback, hintVisible, solutionVisible, loading } = snapshot;

    scoreValueEl.textContent = `${state.correct}/${state.attempted}`;
    streakValueEl.textContent = String(state.streak);
    bestStreakValueEl.textContent = String(state.bestStreak);
    seedBadgeEl.textContent = state.seed ? `Seed #${state.seed}` : 'Seeding…';
    setControlsDisabled(loading);

    if (question) {
      caseBadgeEl.textContent = `Question #${state.questionNumber} · ${LEVEL_LABELS[snapshot.level] ?? 'GCSE (Mixed)'}`;
      promptTextEl.textContent = question.promptText;
      const qKey = `${snapshot.level}:${state.seed}:${question.mode}:${question.promptLatex}`;
      if (qKey !== lastQuestionKey) {
        lastQuestionKey = qKey;
        if (question.promptLatex) {
          promptFormulaEl.hidden = false;
          renderFormula(promptFormulaEl, question.promptLatex, {
            size: 24,
            ariaLabel: question.promptLatex,
          }).catch(console.error);
        } else {
          promptFormulaEl.hidden = true;
          promptFormulaEl.replaceChildren();
        }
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
  checkBtn,
  nextBtn,
  onSubmit: () => controller.submitAnswer('check'),
  onNext: () => controller.nextQuestion(),
  submitOnBodyEnter: true,
});
resetShapeBtn.addEventListener('click', () => {
  if (appletHandle?.api && currentInitialCoords) {
    resetDraggableVertices(appletHandle.api, currentInitialCoords);
  }
});
hintBtn.addEventListener('click', () => controller.showHint());
revealBtn.addEventListener('click', () => controller.revealSolution());
resetBtn.addEventListener('click', () => controller.resetProgress());

levelSelectEl.addEventListener('change', async () => {
  const nextLevel = levelSelectEl.value;
  const url = new URL(window.location.href);
  if (nextLevel === '5') url.searchParams.delete('level');
  else url.searchParams.set('level', nextLevel);
  window.history.replaceState({}, '', url);
  await controller.setLevel(nextLevel);
});

setControlsDisabled(true);
controller.init().catch((err) => console.error('Failed to initialize Transformations mathlet:', err));
