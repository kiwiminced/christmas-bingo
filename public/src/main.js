import { AUTO_INTERVAL_MS, BINGO_COLUMNS, RECENT_LIMIT, TOTAL_BALLS, getBallInfo } from './config.js';
import { BingoState } from './state.js';
import { PartyAudio } from './audio.js';
import { ConfettiStage } from './confetti.js';
import { BingoScene3D } from './scene3d.js';

const $ = (id) => document.getElementById(id);

const stageCanvas = $('stage-canvas');
const confettiCanvas = $('confetti-canvas');
const drawnCountEl = $('drawn-count');
const overlayCountEl = $('overlay-count');
const progressArc = $('progress-arc');
const recentDock = $('recent-dock');
const recentTray = $('recent-tray');
const controlDock = $('control-dock');
const btnDraw = $('btn-draw');
const btnHistory = $('btn-history');
const btnBingo = $('btn-bingo');
const btnAuto = $('btn-auto');
const autoArc = $('auto-arc');
const btnUndo = $('btn-undo');
const btnSound = $('btn-sound');
const btnFullscreen = $('btn-fullscreen');
const btnReset = $('btn-reset');
const btnResetConfirm = $('btn-reset-confirm');
const btnResetCancel = $('btn-reset-cancel');
const historyOverlay = $('history-overlay');
const btnViewGrid = $('btn-view-grid');
const btnViewOrder = $('btn-view-order');
const btnCloseHistory = $('btn-close-history');
const boardGrid = $('board-grid');
const boardOrder = $('board-order');
const bingoCelebration = $('bingo-celebration');

const RING_CIRC = 106.81;
const AUTO_CIRC = 125.66;

const state = new BingoState();
const audio = new PartyAudio();
const confetti = new ConfettiStage(confettiCanvas);
const scene3d = new BingoScene3D(stageCanvas);

let isDrawing = false;
let autoOn = false;
let autoStartTs = 0;
let autoRafId = 0;
let historyView = 'grid'; // 'grid' | 'order'
let resetTimeout = null;
let idleTimeout = null;
let celebTimeout = null;

// Build subtle festive top-edge fairy lights
function buildFairyLights() {
  const wrap = $('fairy-lights');
  const count = window.innerWidth < 720 ? 12 : 22;
  const colors = ['#FF2A5F', '#FFD166', '#00E68A', '#00B4FF', '#FF6FD8'];
  wrap.innerHTML = '';
  for (let i = 0; i < count; i++) {
    const bulb = document.createElement('span');
    bulb.className = 'fairy-bulb';
    const norm = (i / (count - 1)) * 2 - 1;
    const droop = 10 + (1 - norm * norm) * 14;
    bulb.style.setProperty('--bulb', colors[i % colors.length]);
    bulb.style.setProperty('--d', `${(i * 0.27).toFixed(2)}s`);
    bulb.style.setProperty('--y', `${droop.toFixed(1)}px`);
    wrap.appendChild(bulb);
  }
}

// Create a crisp mini glossy Christmas ornament ball DOM node
function makeOrnamentBall(num, { latest = false, pop = false, size = null } = {}) {
  const info = getBallInfo(num);
  const el = document.createElement('div');
  el.className = 'orn-ball';
  if (latest) el.classList.add('is-latest');
  if (pop) el.classList.add('enter-pop');
  if (size) el.style.setProperty('--size', `${size}px`);
  el.style.setProperty('--c-base', info.base);
  el.style.setProperty('--c-light', info.light);
  el.style.setProperty('--c-deep', info.deep);
  el.style.setProperty('--c-text', info.text);
  el.style.setProperty('--c-glow', info.glow);

  const med = document.createElement('div');
  med.className = 'orn-medallion';

  const letter = document.createElement('span');
  letter.className = 'orn-letter';
  letter.textContent = info.letter;

  const numSpan = document.createElement('span');
  numSpan.className = 'orn-num';
  if (num === 6 || num === 9) numSpan.classList.add('underlined');
  numSpan.textContent = String(num);

  med.append(letter, numSpan);
  el.appendChild(med);
  return el;
}

// Build static 75-number B-I-N-G-O matrix once
const cellMap = new Map();
function buildBoardMatrix() {
  boardGrid.innerHTML = '';
  for (const col of BINGO_COLUMNS) {
    const row = document.createElement('div');
    row.className = 'bingo-row';
    row.style.setProperty('--c-base', col.base);
    row.style.setProperty('--c-light', col.light);
    row.style.setProperty('--c-deep', col.deep);
    row.style.setProperty('--c-glow', col.glow);

    const head = document.createElement('div');
    head.className = 'row-letter';
    head.textContent = col.letter;
    row.appendChild(head);

    for (let n = col.min; n <= col.max; n++) {
      const cell = document.createElement('div');
      cell.className = 'num-cell';
      cell.textContent = String(n);
      row.appendChild(cell);
      cellMap.set(n, cell);
    }
    boardGrid.appendChild(row);
  }
}

function renderAll(snap, { animateLatest = false } = {}) {
  drawnCountEl.textContent = String(snap.count);
  overlayCountEl.textContent = String(snap.count);
  progressArc.style.strokeDashoffset = String(RING_CIRC * (1 - snap.count / TOTAL_BALLS));

  btnDraw.disabled = isDrawing || snap.isComplete;
  btnUndo.disabled = isDrawing || snap.count === 0;
  btnReset.disabled = isDrawing || snap.count === 0;

  // Always-visible recent balls dock (last 7, newest on right or prominent)
  recentTray.innerHTML = '';
  if (snap.count === 0) {
    recentDock.classList.add('is-empty');
  } else {
    recentDock.classList.remove('is-empty');
    const recent = snap.history.slice(-RECENT_LIMIT);
    recent.forEach((n, idx) => {
      const isLatest = idx === recent.length - 1;
      recentTray.appendChild(makeOrnamentBall(n, { latest: isLatest, pop: animateLatest && isLatest }));
    });
  }

  // Update 75-number matrix
  for (const [n, cell] of cellMap.entries()) {
    const drawn = snap.drawnSet.has(n);
    cell.classList.toggle('is-drawn', drawn);
    cell.classList.toggle('is-latest', drawn && n === snap.current);
  }

  // Update chronological draw order view
  boardOrder.innerHTML = '';
  snap.history.forEach((n, idx) => {
    const item = document.createElement('div');
    item.className = 'order-item';
    const ball = makeOrnamentBall(n, { latest: idx === snap.history.length - 1, size: 62 });
    const badge = document.createElement('span');
    badge.className = 'order-index';
    badge.textContent = `#${idx + 1}`;
    item.append(ball, badge);
    boardOrder.appendChild(item);
  });

  // Sync inner cage ornament balls
  scene3d.syncRemaining(snap.remaining);

  if (snap.isComplete && autoOn) {
    setAutoDraw(false);
  }
}

function updateSoundUI() {
  btnSound.classList.toggle('is-muted', audio.muted);
  btnSound.setAttribute('aria-pressed', String(!audio.muted));
}

function drawNext() {
  if (isDrawing || !historyOverlay.hidden) return;
  const next = state.pickNext();
  if (next === null) return;

  audio.unlock();
  isDrawing = true;
  btnDraw.disabled = true;
  btnUndo.disabled = true;
  btnReset.disabled = true;
  cancelResetConfirm();

  audio.playSleighShake(1.28);
  setTimeout(() => audio.playLaunch(), 1300);

  scene3d.animateDraw(next, (impactNum) => {
    const info = getBallInfo(impactNum);
    state.commitDraw(impactNum);
    isDrawing = false;
    audio.playReveal();
    confetti.fireDrawCannons(info.base);
    renderAll(state.snapshot(), { animateLatest: true });
    if (autoOn) {
      autoStartTs = performance.now();
    }
  });
}

function undoLast() {
  if (isDrawing) return;
  const removed = state.undo();
  if (removed === null) return;
  audio.playTink(520);
  const snap = state.snapshot();
  scene3d.showCurrentBall(snap.current, true);
  renderAll(snap);
}

function triggerBingo() {
  audio.unlock();
  audio.playBingoFanfare();
  confetti.fireBingoCelebration();
  scene3d.triggerCelebration();

  bingoCelebration.hidden = true;
  // Force CSS animation restart
  void bingoCelebration.offsetWidth;
  bingoCelebration.hidden = false;
  clearTimeout(celebTimeout);
  celebTimeout = setTimeout(() => {
    bingoCelebration.hidden = true;
  }, 4300);
}

function openHistory(show) {
  const open = show === undefined ? historyOverlay.hidden : show;
  historyOverlay.hidden = !open;
  if (open) {
    audio.playTink(940, 0.05);
    setHistoryView(historyView);
  }
}

function setHistoryView(view) {
  historyView = view;
  const isGrid = view === 'grid';
  boardGrid.hidden = !isGrid;
  boardOrder.hidden = isGrid;
  btnViewGrid.classList.toggle('active', isGrid);
  btnViewOrder.classList.toggle('active', !isGrid);
}

function autoTick(ts) {
  if (!autoOn) return;
  if (isDrawing || !historyOverlay.hidden) {
    autoStartTs = ts;
    autoArc.style.strokeDashoffset = String(AUTO_CIRC);
    autoRafId = requestAnimationFrame(autoTick);
    return;
  }
  const elapsed = ts - autoStartTs;
  const progress = Math.min(1, elapsed / AUTO_INTERVAL_MS);
  autoArc.style.strokeDashoffset = String(AUTO_CIRC * (1 - progress));
  if (progress >= 1) {
    autoStartTs = ts;
    drawNext();
  }
  autoRafId = requestAnimationFrame(autoTick);
}

function setAutoDraw(enabled) {
  autoOn = enabled && !state.snapshot().isComplete;
  btnAuto.classList.toggle('is-active', autoOn);
  btnAuto.setAttribute('aria-pressed', String(autoOn));
  cancelAnimationFrame(autoRafId);
  if (autoOn) {
    autoStartTs = performance.now();
    autoRafId = requestAnimationFrame(autoTick);
    audio.playTink(1120, 0.05);
  } else {
    autoArc.style.strokeDashoffset = String(AUTO_CIRC);
  }
}

function startResetConfirm() {
  if (state.snapshot().count === 0) return;
  btnReset.hidden = true;
  btnResetConfirm.hidden = false;
  btnResetCancel.hidden = false;
  clearTimeout(resetTimeout);
  resetTimeout = setTimeout(cancelResetConfirm, 4000);
}

function cancelResetConfirm() {
  clearTimeout(resetTimeout);
  btnReset.hidden = false;
  btnResetConfirm.hidden = true;
  btnResetCancel.hidden = true;
}

function confirmReset() {
  cancelResetConfirm();
  setAutoDraw(false);
  state.reset();
  scene3d.clearHero();
  audio.playTink(420);
  renderAll(state.snapshot());
}

function toggleFullscreen() {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen?.().catch(() => {});
  } else {
    document.exitFullscreen?.().catch(() => {});
  }
}

function wakeDock() {
  controlDock.classList.remove('is-idle');
  clearTimeout(idleTimeout);
  idleTimeout = setTimeout(() => {
    if (historyOverlay.hidden && btnResetConfirm.hidden) {
      controlDock.classList.add('is-idle');
    }
  }, 4000);
}

// Event Wiring
btnDraw.addEventListener('click', (e) => { e.stopPropagation(); drawNext(); });
stageCanvas.addEventListener('click', () => drawNext());
recentDock.addEventListener('click', () => openHistory(true));
btnHistory.addEventListener('click', () => openHistory());
btnCloseHistory.addEventListener('click', () => openHistory(false));
historyOverlay.addEventListener('click', (e) => {
  if (e.target === historyOverlay) openHistory(false);
});
btnViewGrid.addEventListener('click', () => setHistoryView('grid'));
btnViewOrder.addEventListener('click', () => setHistoryView('order'));
btnBingo.addEventListener('click', () => triggerBingo());
btnAuto.addEventListener('click', () => setAutoDraw(!autoOn));
btnUndo.addEventListener('click', () => undoLast());
btnSound.addEventListener('click', () => { audio.toggleMute(); updateSoundUI(); });
btnFullscreen.addEventListener('click', () => toggleFullscreen());
btnReset.addEventListener('click', () => startResetConfirm());
btnResetCancel.addEventListener('click', () => cancelResetConfirm());
btnResetConfirm.addEventListener('click', () => confirmReset());

document.addEventListener('fullscreenchange', () => {
  btnFullscreen.classList.toggle('is-fs', Boolean(document.fullscreenElement));
});

window.addEventListener('pointermove', wakeDock, { passive: true });
window.addEventListener('pointerdown', wakeDock, { passive: true });
window.addEventListener('resize', () => {
  scene3d.resize();
  confetti.resize();
  buildFairyLights();
});

window.addEventListener('keydown', (e) => {
  wakeDock();
  if (e.repeat) return;
  const k = e.key.toLowerCase();
  if (e.code === 'Space' || e.key === 'Enter') {
    if (!historyOverlay.hidden) return;
    e.preventDefault();
    drawNext();
  } else if (k === 'b') {
    e.preventDefault();
    openHistory();
  } else if (k === 'escape') {
    if (!historyOverlay.hidden) openHistory(false);
    cancelResetConfirm();
  } else if (k === 'c') {
    triggerBingo();
  } else if (k === 'a') {
    setAutoDraw(!autoOn);
  } else if (k === 'z') {
    undoLast();
  } else if (k === 'm') {
    audio.toggleMute();
    updateSoundUI();
  } else if (k === 'f') {
    toggleFullscreen();
  }
});

// Boot
buildFairyLights();
buildBoardMatrix();
updateSoundUI();
const initialSnap = state.snapshot();
if (initialSnap.current !== null) {
  scene3d.showCurrentBall(initialSnap.current, true);
}
renderAll(initialSnap);
wakeDock();

// Re-bake hero ball texture once Google Fonts finish loading so Fredoka/Outfit are crisp
document.fonts?.ready.then(() => {
  scene3d.refreshHeroFonts();
});

// Offline resilience for event venues
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}
