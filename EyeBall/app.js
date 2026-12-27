/**
 * Estimation (EyeBall) interactive mathlet controller (`EyeBall/`).
 */

import { renderNav, renderFooter } from '../lib/nav.js';
import { mountGeoGebraApplet } from '../lib/ggb-applet.js';
import { loadPreference, savePreference } from '../lib/storage.js';
import { EYEBALL_GGB_BASE64 } from './applet-data.js';
import {
  applyEyeBallRoundToApplet,
  EYEBALL_CHALLENGES,
  MAX_SCORE_PER_ROUND,
  revealAndReadEyeBallError,
  scoreEyeBallError,
  TOTAL_ROUNDS,
} from './logic.js';

renderNav({ currentId: 'estimation', currentPath: 'EyeBall/' });
renderFooter();

const BEST_SCORE_KEY = 'eyeball_best_score';
const PROGRESS_KEY = 'eyeball_session';

const appletMountEl = document.getElementById('ggb-applet-mount');
const roundSelectEl = document.getElementById('round-select');
const caseBadgeEl = document.getElementById('case-badge');
const roundValueEl = document.getElementById('stat-round');
const scoreValueEl = document.getElementById('stat-score');
const bestValueEl = document.getElementById('stat-best');

const promptTitleEl = document.getElementById('prompt-title');
const promptBodyEl = document.getElementById('prompt-body');

const checkBtn = document.getElementById('btn-check');
const nextBtn = document.getElementById('btn-next');
const resetBtn = document.getElementById('btn-reset');
const feedbackBoxEl = document.getElementById('feedback-box');

// Populate challenge dropdown (1..11)
roundSelectEl.innerHTML = EYEBALL_CHALLENGES.map(
  (c) => `<option value="${c.id}">${c.id}. ${c.title}</option>`,
).join('');

let appletHandle = null;
let session = loadPreference(PROGRESS_KEY, {
  round: 1,
  score: 0,
  completedRounds: [],
});
if (!session || typeof session.round !== 'number' || session.round < 1 || session.round > TOTAL_ROUNDS) {
  session = { round: 1, score: 0, completedRounds: [] };
}
let bestScore = Number(loadPreference(BEST_SCORE_KEY, 0)) || 0;
let currentRoundChecked = false;

function persist() {
  savePreference(PROGRESS_KEY, session);
  savePreference(BEST_SCORE_KEY, bestScore);
}

function syncCheckButton() {
  checkBtn.textContent = currentRoundChecked ? 'Next Challenge →' : 'Check Estimate';
  checkBtn.classList.toggle('btn--success', currentRoundChecked);
  checkBtn.classList.toggle('btn--primary', !currentRoundChecked);
  checkBtn.dataset.action = currentRoundChecked ? 'next' : 'check';
}

function setControlsDisabled(disabled) {
  checkBtn.disabled = disabled;
  nextBtn.disabled = disabled;
  roundSelectEl.disabled = disabled;
  syncCheckButton();
}

function updateStats() {
  const maxTotal = TOTAL_ROUNDS * MAX_SCORE_PER_ROUND;
  roundValueEl.textContent = `${session.round}/${TOTAL_ROUNDS}`;
  scoreValueEl.textContent = `${session.score}/${maxTotal}`;
  bestValueEl.textContent = `${bestScore}/${maxTotal}`;
  roundSelectEl.value = String(session.round);
}

function showFeedback(variant, heading, body) {
  feedbackBoxEl.hidden = false;
  feedbackBoxEl.className = `callout ${variant}`;
  feedbackBoxEl.innerHTML = `
    <p class="callout__title">${heading}</p>
    <p class="callout__body">${body}</p>
  `;
}

function clearFeedback() {
  feedbackBoxEl.hidden = true;
  feedbackBoxEl.replaceChildren();
}

function loadRound(roundNumber) {
  session.round = Math.min(TOTAL_ROUNDS, Math.max(1, roundNumber));
  currentRoundChecked = false;
  const challenge = EYEBALL_CHALLENGES[session.round - 1];

  caseBadgeEl.textContent = `Challenge ${challenge.id} of ${TOTAL_ROUNDS} · ${challenge.title}`;
  promptTitleEl.textContent = challenge.title;
  promptBodyEl.textContent = challenge.instruction;
  clearFeedback();
  updateStats();
  persist();

  if (appletHandle?.api) {
    applyEyeBallRoundToApplet(appletHandle.api, session.round);
  }
  setControlsDisabled(false);
}

function advanceRound() {
  if (session.round >= TOTAL_ROUNDS) {
    const finalScore = session.score;
    const maxTotal = TOTAL_ROUNDS * MAX_SCORE_PER_ROUND;
    session = { round: 1, score: 0, completedRounds: [] };
    loadRound(1);
    showFeedback(
      'callout--neutral',
      `Challenge Complete: ${finalScore} / ${maxTotal}`,
      'Starting a fresh run from Challenge 1 — see if you can beat your best score!',
    );
    return;
  }
  loadRound(session.round + 1);
}

function checkOrAdvance() {
  if (!appletHandle?.api) return;
  if (currentRoundChecked) {
    advanceRound();
    return;
  }
  const err = revealAndReadEyeBallError(appletHandle.api);
  const result = scoreEyeBallError(err);
  currentRoundChecked = true;

  if (!session.completedRounds.includes(session.round)) {
    session.score += result.points;
    session.completedRounds.push(session.round);
  }
  if (session.score > bestScore) {
    bestScore = session.score;
  }

  persist();
  updateStats();
  setControlsDisabled(false);

  const errText = Number.isFinite(result.error) && result.error < 100
    ? ` (Error: ${result.error.toFixed(4)})`
    : '';
  const variant = result.points >= 5 ? 'callout--correct' : result.points > 0 ? 'callout--hint' : 'callout--incorrect';
  const heading = result.points > 0 ? `+${result.points} points${errText}` : `0 points${errText}`;
  showFeedback(variant, heading, `${result.message} The exact target is now shown on the diagram.`);
}

checkBtn.addEventListener('click', checkOrAdvance);
nextBtn.addEventListener('click', advanceRound);

document.addEventListener(
  'keydown',
  (evt) => {
    if (evt.key !== 'Enter' || evt.repeat || evt.altKey || evt.ctrlKey || evt.metaKey || evt.shiftKey) return;
    if (evt.target?.closest?.('button, a, select, summary, [role="button"], [role="link"]')) return;
    if (checkBtn.disabled) return;
    evt.preventDefault();
    checkOrAdvance();
  },
  true,
);

roundSelectEl.addEventListener('change', () => {
  const chosen = Number.parseInt(roundSelectEl.value, 10) || 1;
  loadRound(chosen);
});

resetBtn.addEventListener('click', () => {
  session = { round: 1, score: 0, completedRounds: [] };
  loadRound(1);
});

async function bootstrap() {
  setControlsDisabled(true);
  updateStats();
  try {
    appletHandle = await mountGeoGebraApplet(appletMountEl, {
      ggbBase64: EYEBALL_GGB_BASE64,
      width: 620,
      height: 440,
      borderColor: '#ffffff',
      showToolBar: false,
      showAlgebraInput: false,
      showMenuBar: false,
      showResetIcon: false,
      enableShiftDragZoom: false,
      showZoomButtons: false,
      preventFocus: true,
    });
    if (typeof appletHandle.api.hideCursorWhenDragging === 'function') {
      appletHandle.api.hideCursorWhenDragging(true);
    }
    loadRound(session.round);
  } catch (err) {
    console.error('Failed to initialize EyeBall Estimation mathlet:', err);
    showFeedback(
      'callout--incorrect',
      'Unable to load GeoGebra diagram',
      'Please check your internet connection to geogebra.org and reload the page.',
    );
  }
}

bootstrap();
