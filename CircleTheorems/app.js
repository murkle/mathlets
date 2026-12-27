/**
 * Interactive Circle Theorems mathlet controller (`CircleTheorems/`).
 *
 * Wires:
 * - Shared navigation bar (`../lib/nav.js`)
 * - GeoGebra Web3D ES6 module (`../lib/ggb-applet.js`) with material `yshmp5fc`
 * - GeoGebra JLM ES6 module (`../lib/ggb-editor.js`) for both formula rendering
 *   (`formula`) and student answer entry (`editor`)
 * - Scoped reload-safe persistence (`../lib/exercise.js` + `../lib/storage.js`)
 */

import { renderNav, renderFooter } from '../lib/nav.js';
import { bindQuickAdvance, createExerciseController } from '../lib/exercise.js';
import { mountGeoGebraApplet } from '../lib/ggb-applet.js';
import { createFormulaEditor, renderFormula } from '../lib/ggb-editor.js';
import { checkNumericAnswer } from '../lib/math-eval.js';
import {
  CIRCLE_THEOREMS_MATERIAL_ID,
  THEOREM_CASES,
  applyQuestionToApplet,
  selectQuestionSpec,
} from './theorems.js';

renderNav({ currentId: 'circle-theorems', currentPath: 'CircleTheorems/' });
renderFooter();

const levelSelectEl = document.getElementById('theorem-level-select');
const appletMountEl = document.getElementById('ggb-applet-mount');
const seedBadgeEl = document.getElementById('seed-badge');
const caseBadgeEl = document.getElementById('case-badge');
const scoreValueEl = document.getElementById('stat-score');
const streakValueEl = document.getElementById('stat-streak');
const bestStreakValueEl = document.getElementById('stat-best');

const promptFormulaEl = document.getElementById('prompt-formula');
const prefixFormulaEl = document.getElementById('answer-prefix-formula');
const suffixFormulaEl = document.getElementById('answer-suffix-formula');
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
const referenceGridEl = document.getElementById('reference-grid');

// Populate theorem mode selector ("All 11 Theorems (Mixed)" + individual cases 1..11)
function populateLevelSelector() {
  const options = [
    { value: 'mixed', label: 'All 11 Theorems (Mixed)' },
    ...THEOREM_CASES.map((c) => ({
      value: String(c.type),
      label: `${c.type}. ${c.shortTitle}`,
    })),
  ];

  levelSelectEl.innerHTML = options
    .map((o) => `<option value="${o.value}">${o.label}</option>`)
    .join('');

  const params = new URLSearchParams(window.location.search);
  const urlLevel = params.get('level');
  if (urlLevel && options.some((o) => o.value === urlLevel)) {
    levelSelectEl.value = urlLevel;
  } else {
    levelSelectEl.value = 'mixed';
  }
}

function populateReferenceSheet() {
  referenceGridEl.innerHTML = THEOREM_CASES.map(
    (c) => `
      <div class="reference-item">
        <h3 class="reference-item__name">${c.type}. ${c.shortTitle}</h3>
        <p class="reference-item__desc">${c.title}.</p>
      </div>
    `,
  ).join('');
}

populateLevelSelector();
populateReferenceSheet();

/** @type {Awaited<ReturnType<typeof mountGeoGebraApplet>> | null} */
let appletHandle = null;
/** @type {Awaited<ReturnType<typeof createFormulaEditor>> | null} */
let editorHandle = null;
let lastRenderedQuestionKey = '';

async function ensureAppletMounted(initialSeed) {
  if (appletHandle) return appletHandle;
  appletHandle = await mountGeoGebraApplet(appletMountEl, {
    materialId: CIRCLE_THEOREMS_MATERIAL_ID,
    seed: initialSeed,
    width: 460,
    height: 460,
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
  nextBtn.disabled = disabled;
  hintBtn.disabled = disabled;
  revealBtn.disabled = disabled;
}

async function renderStaticFormulas() {
  await Promise.all([
    renderFormula(promptFormulaEl, 'x = \\; ?^\\circ', {
      size: 20,
      ariaLabel: 'Find the value of x in degrees',
    }),
    renderFormula(prefixFormulaEl, 'x =', {
      size: 22,
      ariaLabel: 'x equals',
    }),
    renderFormula(suffixFormulaEl, '^\\circ', {
      size: 22,
      ariaLabel: 'degrees',
    }),
  ]);
}

async function renderSolutionPanel(question, visible) {
  if (!visible || !question) {
    solutionBoxEl.hidden = true;
    solutionBoxEl.replaceChildren();
    return;
  }

  solutionBoxEl.hidden = false;
  solutionBoxEl.className = 'callout callout--neutral';
  solutionBoxEl.innerHTML = `
    <p class="callout__title">${question.theoremCase.title}</p>
    <div class="solution-steps" id="solution-steps-list"></div>
  `;

  const stepsContainer = solutionBoxEl.querySelector('#solution-steps-list');
  for (const step of question.steps) {
    const stepEl = document.createElement('div');
    stepEl.className = 'solution-step';

    const noteEl = document.createElement('div');
    noteEl.className = 'solution-step__note';
    noteEl.textContent = step.note;

    const formulaEl = document.createElement('div');
    formulaEl.className = 'solution-step__formula';

    stepEl.append(noteEl, formulaEl);
    stepsContainer.appendChild(stepEl);

    await renderFormula(formulaEl, step.latex, {
      size: 19,
      ariaLabel: step.latex,
    });
  }
}

async function renderHintPanel(question, visible) {
  if (!visible || !question) {
    hintBoxEl.hidden = true;
    hintBoxEl.replaceChildren();
    return;
  }

  hintBoxEl.hidden = false;
  hintBoxEl.className = 'callout callout--hint';
  hintBoxEl.innerHTML = `
    <p class="callout__title">Hint</p>
    <p class="callout__body">${question.theoremCase.hint}</p>
    <div class="solution-steps">
      <div class="solution-step__formula" id="hint-rule-formula"></div>
    </div>
  `;
  const formulaHost = hintBoxEl.querySelector('#hint-rule-formula');
  await renderFormula(formulaHost, question.theoremCase.ruleLatex, {
    size: 17,
    ariaLabel: question.theoremCase.title,
  });
}

function renderFeedbackPanel(feedback) {
  if (!feedback) {
    feedbackBoxEl.hidden = true;
    feedbackBoxEl.replaceChildren();
    return;
  }

  feedbackBoxEl.hidden = false;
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

  const bodyText =
    feedback.message && feedback.message.trim().toLowerCase() !== heading.trim().toLowerCase()
      ? feedback.message
      : 'Well done — review the worked solution below or try a new question.';

  feedbackBoxEl.className = `callout ${variant}`;
  feedbackBoxEl.innerHTML = `
    <p class="callout__title">${heading}</p>
    <p class="callout__body">${bodyText}</p>
  `;
}

let quickAdvance = null;

const controller = createExerciseController({
  mathletId: 'circle-theorems',
  level: levelSelectEl.value,
  async generateQuestion({ seed, level }) {
    const spec = selectQuestionSpec(seed, level);
    const { api } = await ensureAppletMounted(spec.ggbSeed);
    return applyQuestionToApplet(api, spec);
  },
  checkAnswer(rawInput, question) {
    return checkNumericAnswer(rawInput, question.answer, {
      tolerance: question.tolerance ?? 1e-4,
      stripDegrees: true,
    });
  },
  onStateChange(snapshot) {
    const { state, question, feedback, hintVisible, solutionVisible, loading } = snapshot;

    scoreValueEl.textContent = `${state.correct}/${state.attempted}`;
    streakValueEl.textContent = String(state.streak);
    bestStreakValueEl.textContent = String(state.bestStreak);
    seedBadgeEl.textContent = state.seed ? `Seed #${state.seed}` : 'Seeding…';

    setControlsDisabled(loading);

    if (question) {
      caseBadgeEl.textContent =
        snapshot.level === 'mixed'
          ? `Question #${state.questionNumber} · Mixed (11 theorems)`
          : `Question #${state.questionNumber} · Case ${question.type}`;

      const questionKey = `${snapshot.level}:${state.seed}:${question.type}:${question.unknownAngle}`;
      if (questionKey !== lastRenderedQuestionKey) {
        lastRenderedQuestionKey = questionKey;
        if (editorHandle) {
          editorHandle.setValue(state.lastInput || '');
        }
      }
    }

    renderFeedbackPanel(feedback);
    renderHintPanel(question, hintVisible).catch(console.error);
    renderSolutionPanel(question, solutionVisible).catch(console.error);
    quickAdvance?.sync(snapshot);
  },
});

function submitCurrentEditorValue() {
  const raw = editorHandle ? editorHandle.getValue() : '';
  controller.submitAnswer(raw);
}

quickAdvance = bindQuickAdvance({
  controller,
  checkBtn,
  nextBtn,
  onSubmit: submitCurrentEditorValue,
  onNext: async () => {
    if (editorHandle) editorHandle.clear();
    await controller.nextQuestion();
    if (editorHandle) editorHandle.focus();
  },
});

hintBtn.addEventListener('click', () => {
  controller.showHint();
});

revealBtn.addEventListener('click', () => {
  controller.revealSolution();
});

keyboardBtn.addEventListener('click', () => {
  if (!editorHandle) return;
  editorHandle.toggleKeyboard();
});

resetBtn.addEventListener('click', async () => {
  if (editorHandle) editorHandle.clear();
  await controller.resetProgress();
});

levelSelectEl.addEventListener('change', async () => {
  const nextLevel = levelSelectEl.value;
  const url = new URL(window.location.href);
  if (nextLevel === 'mixed') {
    url.searchParams.delete('level');
  } else {
    url.searchParams.set('level', nextLevel);
  }
  window.history.replaceState({}, '', url);
  if (editorHandle) editorHandle.clear();
  await controller.setLevel(nextLevel);
});

async function bootstrap() {
  setControlsDisabled(true);
  try {
    // Load static JLM formulas and the JLM formula editor alongside the GeoGebra applet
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
      renderStaticFormulas(),
      controller.init(),
    ]);

    editorHandle = editorCtrl;
    const { state } = controller.getSnapshot();
    if (state.lastInput) {
      editorHandle.setValue(state.lastInput);
    }
  } catch (err) {
    console.error('Failed to initialize Circle Theorems mathlet:', err);
    feedbackBoxEl.hidden = false;
    feedbackBoxEl.className = 'callout callout--incorrect';
    feedbackBoxEl.innerHTML = `
      <p class="callout__title">Unable to load GeoGebra modules</p>
      <p class="callout__body">Please check your internet connection to geogebra.org and reload the page.</p>
    `;
  }
}

bootstrap();
