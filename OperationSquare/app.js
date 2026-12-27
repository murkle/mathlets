/**
 * Tables & Operation Squares interactive mathlet controller (`OperationSquare/`).
 *
 * Uses `lib/storage.js` + `lib/random.js` to persist the active grid seed and best
 * completion time per mode, and GeoGebra JLM `formula` for the live cell prompt.
 */

import { renderNav, renderFooter } from '../lib/nav.js';
import { createRng, generateSeed, nextSeed } from '../lib/random.js';
import { createExerciseStore } from '../lib/storage.js';
import { renderFormula } from '../lib/ggb-editor.js';
import {
  OPERATION_MODES,
  formatClock,
  generateOperationGrid,
  getOperationMode,
} from './logic.js';

renderNav({ currentId: 'tables-squares', currentPath: 'OperationSquare/' });
renderFooter();

const modeSelectEl = document.getElementById('mode-select');
const modeBadgeEl = document.getElementById('mode-badge');
const seedBadgeEl = document.getElementById('seed-badge');
const progressValueEl = document.getElementById('stat-progress');
const clockValueEl = document.getElementById('stat-clock');
const bestTimeValueEl = document.getElementById('stat-best-time');

const activePromptFormulaEl = document.getElementById('active-prompt-formula');
const gridTableEl = document.getElementById('op-grid');
const feedbackBoxEl = document.getElementById('feedback-box');

const newGridBtn = document.getElementById('btn-new-grid');
const revealBtn = document.getElementById('btn-reveal');
const restartBtn = document.getElementById('btn-restart');

modeSelectEl.innerHTML = OPERATION_MODES.map(
  (m) => `<option value="${m.id}">${m.label}</option>`,
).join('');

const params = new URLSearchParams(window.location.search);
const initialMode = getOperationMode(params.get('mode') ?? 'mul5').id;
modeSelectEl.value = initialMode;

let activeModeId = initialMode;
let store = createExerciseStore('tables-squares', activeModeId);
let grid = null;
let currentRow = 0;
let currentCol = 0;
let completedCount = 0;
let revealed = false;
let finished = false;

let timerInterval = null;
let startTimestamp = null;
let elapsedSeconds = 0;

function stopTimer() {
  if (timerInterval !== null) {
    window.clearInterval(timerInterval);
    timerInterval = null;
  }
}

function startTimer() {
  if (timerInterval !== null || finished || revealed) return;
  startTimestamp = Date.now() - elapsedSeconds * 1000;
  timerInterval = window.setInterval(() => {
    elapsedSeconds = Math.floor((Date.now() - startTimestamp) / 1000);
    clockValueEl.textContent = formatClock(elapsedSeconds);
  }, 250);
}

function resetTimer() {
  stopTimer();
  startTimestamp = null;
  elapsedSeconds = 0;
  clockValueEl.textContent = '0:00';
}

function updateStatsUI() {
  const state = store.load();
  const bestSec = state.extra?.bestSeconds;
  progressValueEl.textContent = `${completedCount}/${grid ? grid.totalCells : 0}`;
  bestTimeValueEl.textContent =
    typeof bestSec === 'number' && Number.isFinite(bestSec) ? formatClock(bestSec) : '—';
  seedBadgeEl.textContent = state.seed ? `Seed #${state.seed}` : 'Seed';
  modeBadgeEl.textContent = grid ? grid.mode.label : '';
}

function updateActivePrompt() {
  if (!grid) return;
  if (finished) {
    renderFormula(activePromptFormulaEl, '\\text{Grid complete!}', {
      size: 24,
      ariaLabel: 'Grid complete',
    }).catch(console.error);
    return;
  }
  if (revealed) {
    renderFormula(activePromptFormulaEl, '\\text{Answers shown}', {
      size: 24,
      ariaLabel: 'Answers shown',
    }).catch(console.error);
    return;
  }
  const left = grid.leftNos[currentRow];
  const top = grid.topNos[currentCol];
  const leftLatex = left < 0 ? `(${left})` : String(left);
  const topLatex = top < 0 ? `(${top})` : String(top);
  renderFormula(activePromptFormulaEl, `${leftLatex} ${grid.mode.opLatex} ${topLatex} = \\; ?`, {
    size: 28,
    ariaLabel: `${left} ${grid.mode.op} ${top}`,
  }).catch(console.error);
}

function renderGrid() {
  if (!grid) return;
  const opSym =
    grid.mode.op === '*' ? '×' : grid.mode.op === '-' ? '−' : grid.mode.op === '/' ? '÷' : '+';

  let html = '<thead><tr>';
  html += `<th class="op-corner" scope="col">${opSym}</th>`;
  for (let c = 0; c < grid.cols; c += 1) {
    const hl = !finished && !revealed && c === currentCol ? ' is-highlight' : '';
    html += `<th class="op-header${hl}" scope="col">${grid.topNos[c]}</th>`;
  }
  html += '</tr></thead><tbody>';

  for (let r = 0; r < grid.rows; r += 1) {
    const rowHl = !finished && !revealed && r === currentRow ? ' is-highlight' : '';
    html += `<tr><th class="op-header${rowHl}" scope="row">${grid.leftNos[r]}</th>`;

    for (let c = 0; c < grid.cols; c += 1) {
      const idx = r * grid.cols + c;
      const ans = grid.answers[r][c];
      if (revealed) {
        html += `<td class="op-cell is-revealed">${ans}</td>`;
      } else if (idx < completedCount) {
        html += `<td class="op-cell is-done">${ans}</td>`;
      } else if (!finished && r === currentRow && c === currentCol) {
        html += `<td class="op-cell is-active"><input id="active-cell-input" class="op-cell-input" type="text" inputmode="text" autocomplete="off" aria-label="${grid.leftNos[r]} ${opSym} ${grid.topNos[c]}" /></td>`;
      } else {
        html += '<td class="op-cell">&nbsp;</td>';
      }
    }
    html += '</tr>';
  }
  html += '</tbody>';

  gridTableEl.innerHTML = html;
  updateStatsUI();
  updateActivePrompt();

  const input = document.getElementById('active-cell-input');
  if (input) {
    input.addEventListener('input', handleCellInput);
    input.addEventListener('keydown', (evt) => {
      if (evt.key === 'Enter') evt.preventDefault();
    });
    input.focus();
  }
}

function handleCellInput(evt) {
  if (finished || revealed || !grid) return;
  const raw = evt.target.value.trim();
  if (!raw) return;

  startTimer();

  const expected = grid.answers[currentRow][currentCol];
  if (raw === String(expected)) {
    completedCount += 1;
    currentCol += 1;
    if (currentCol >= grid.cols) {
      currentCol = 0;
      currentRow += 1;
    }

    if (completedCount >= grid.totalCells) {
      finished = true;
      stopTimer();
      const prevState = store.load();
      const prevBest = prevState.extra?.bestSeconds;
      const isNewBest = typeof prevBest !== 'number' || elapsedSeconds < prevBest;
      store.update((s) => ({
        ...s,
        attempted: s.attempted + 1,
        correct: s.correct + 1,
        streak: s.streak + 1,
        bestStreak: Math.max(s.bestStreak, s.streak + 1),
        extra: {
          ...s.extra,
          bestSeconds: isNewBest ? elapsedSeconds : prevBest,
        },
      }));

      feedbackBoxEl.hidden = false;
      feedbackBoxEl.className = 'callout callout--correct';
      feedbackBoxEl.innerHTML = `
        <p class="callout__title">Grid Complete!</p>
        <p class="callout__body">Finished all ${grid.totalCells} cells in <strong>${formatClock(elapsedSeconds)}</strong>${isNewBest ? ' — new personal best!' : '.'}</p>
      `;
    }

    renderGrid();
  }
}

function loadGridForCurrentMode() {
  store = createExerciseStore('tables-squares', activeModeId);
  const state = store.ensureSeed(generateSeed);
  grid = generateOperationGrid(createRng(state.seed), activeModeId);
  currentRow = 0;
  currentCol = 0;
  completedCount = 0;
  revealed = false;
  finished = false;
  revealBtn.textContent = 'Show Answers';
  feedbackBoxEl.hidden = true;
  feedbackBoxEl.replaceChildren();
  resetTimer();
  renderGrid();
}

function startNewGrid() {
  const cur = store.ensureSeed(generateSeed);
  store.update({ seed: nextSeed(cur.seed), questionNumber: cur.questionNumber + 1 });
  loadGridForCurrentMode();
}

newGridBtn.addEventListener('click', startNewGrid);

document.addEventListener(
  'keydown',
  (evt) => {
    if (!finished) return;
    if (evt.key !== 'Enter' || evt.repeat || evt.altKey || evt.ctrlKey || evt.metaKey || evt.shiftKey) return;
    if (evt.target?.closest?.('button, a, select, summary, [role="button"], [role="link"]')) return;
    evt.preventDefault();
    startNewGrid();
  },
  true,
);

restartBtn.addEventListener('click', () => {
  loadGridForCurrentMode();
});

revealBtn.addEventListener('click', () => {
  revealed = !revealed;
  if (revealed) {
    stopTimer();
    revealBtn.textContent = 'Hide Answers';
  } else {
    revealBtn.textContent = 'Show Answers';
    currentRow = 0;
    currentCol = 0;
    completedCount = 0;
    finished = false;
    resetTimer();
  }
  renderGrid();
});

modeSelectEl.addEventListener('change', () => {
  activeModeId = modeSelectEl.value;
  const url = new URL(window.location.href);
  if (activeModeId === 'mul5') url.searchParams.delete('mode');
  else url.searchParams.set('mode', activeModeId);
  window.history.replaceState({}, '', url);
  loadGridForCurrentMode();
});

loadGridForCurrentMode();
