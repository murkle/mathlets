/**
 * Graph Transformations interactive mathlet controller (`GraphTransformations/`).
 */

import { renderNav, renderFooter } from '../lib/nav.js';
import { bindQuickAdvance, createExerciseController } from '../lib/exercise.js';
import { mountGeoGebraApplet } from '../lib/ggb-applet.js';
import { createFormulaEditor, renderFormula } from '../lib/ggb-editor.js';
import { GRAPH_TRANSFORMATIONS_GGB_BASE64 } from './applet-data.js';
import {
  applyGraphTransformToApplet,
  checkGraphTransformAnswer,
  generateGraphTransformQuestion,
  INVERSE_FUNCTION_TOKEN,
  LEVEL_LABELS,
  plotStudentTransformAttempt,
} from './logic.js';

renderNav({ currentId: 'graph-transformations', currentPath: 'GraphTransformations/' });
renderFooter();

const levelSelectEl = document.getElementById('level-select');
const appletMountEl = document.getElementById('ggb-applet-mount');
const caseBadgeEl = document.getElementById('case-badge');
const seedBadgeEl = document.getElementById('seed-badge');
const scoreValueEl = document.getElementById('stat-score');
const streakValueEl = document.getElementById('stat-streak');
const bestStreakValueEl = document.getElementById('stat-best');

const examplesTextEl = document.getElementById('examples-text');
const prefixFormulaEl = document.getElementById('answer-prefix-formula');
const editorMountEl = document.getElementById('answer-editor-mount');

const checkBtn = document.getElementById('btn-check');
const inverseBtn = document.getElementById('btn-inverse');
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
const requestedLevel = params.get('level') ?? '0';
const initialLevel = VALID_LEVELS.has(requestedLevel) ? requestedLevel : '0';
levelSelectEl.value = initialLevel;

let appletHandle = null;
let editorHandle = null;
let lastQuestionKey = '';

function updateLevelUI(level) {
  const isC3 = level === '1';
  inverseBtn.hidden = !isC3;
  examplesTextEl.innerHTML = isC3
    ? 'Examples: <code>f(|x|)</code>, <code>|f(x)|</code>, <code>-f(|x|)</code>, <code>-|f(x)|</code>, or click <strong>Inverse f⁻¹(x)</strong>.'
    : 'Examples: <code>f(-x)</code>, <code>-f(x)</code>, <code>f(x + 3)</code>, <code>f(x) - 2</code>, <code>f(2x)</code>, <code>2f(x)</code>.';
}

updateLevelUI(initialLevel);

async function ensureAppletMounted(initialSeed) {
  if (appletHandle) return appletHandle;
  appletHandle = await mountGeoGebraApplet(appletMountEl, {
    ggbBase64: GRAPH_TRANSFORMATIONS_GGB_BASE64,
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

function setControlsDisabled(disabled) {
  checkBtn.disabled = disabled;
  inverseBtn.disabled = disabled;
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
  mathletId: 'graph-transformations',
  level: initialLevel,
  async generateQuestion({ rng, seed, level }) {
    const q = generateGraphTransformQuestion(rng, level);
    const { api } = await ensureAppletMounted(seed);
    applyGraphTransformToApplet(api, q);
    return q;
  },
  checkAnswer(rawInput, question) {
    const res = checkGraphTransformAnswer(rawInput, question);
    if (!res.correct && res.plotExpr && appletHandle?.api) {
      plotStudentTransformAttempt(appletHandle.api, res.plotExpr);
    }
    return res;
  },
  onStateChange(snapshot) {
    const { state, question, feedback, hintVisible, solutionVisible, loading } = snapshot;

    scoreValueEl.textContent = `${state.correct}/${state.attempted}`;
    streakValueEl.textContent = String(state.streak);
    bestStreakValueEl.textContent = String(state.bestStreak);
    seedBadgeEl.textContent = state.seed ? `Seed #${state.seed}` : 'Seeding…';
    setControlsDisabled(loading);
    updateLevelUI(snapshot.level);

    if (question) {
      caseBadgeEl.textContent = `Question #${state.questionNumber} · ${LEVEL_LABELS[snapshot.level] ?? 'GCSE'}`;
      const qKey = `${snapshot.level}:${state.seed}:${question.caseId}:${question.ggbCmd}`;
      if (qKey !== lastQuestionKey) {
        lastQuestionKey = qKey;
        if (editorHandle) {
          editorHandle.setValue(
            state.lastInput && state.lastInput !== INVERSE_FUNCTION_TOKEN ? state.lastInput : '',
          );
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
inverseBtn.addEventListener('click', () => {
  const res = controller.submitAnswer(INVERSE_FUNCTION_TOKEN);
  if (res?.status === 'correct') checkBtn.focus({ preventScroll: true });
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
  if (nextLevel === '0') url.searchParams.delete('level');
  else url.searchParams.set('level', nextLevel);
  window.history.replaceState({}, '', url);
  if (editorHandle) editorHandle.clear();
  await controller.setLevel(nextLevel);
});

async function bootstrap() {
  setControlsDisabled(true);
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
      renderFormula(prefixFormulaEl, 'y =', { size: 22, ariaLabel: 'y equals' }),
      controller.init(),
    ]);
    editorHandle = editorCtrl;
    const { state } = controller.getSnapshot();
    if (state.lastInput && state.lastInput !== INVERSE_FUNCTION_TOKEN) {
      editorHandle.setValue(state.lastInput);
    }
  } catch (err) {
    console.error('Failed to initialize Graph Transformations mathlet:', err);
  }
}

bootstrap();
