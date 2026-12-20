import { ALL_NUMBERS, STORAGE_KEY, TOTAL_BALLS } from './config.js';

function secureRandomInt(maxExclusive) {
  if (maxExclusive <= 1) return 0;
  const arr = new Uint32Array(1);
  const limit = Math.floor(0x100000000 / maxExclusive) * maxExclusive;
  let value;
  do {
    crypto.getRandomValues(arr);
    value = arr[0];
  } while (value >= limit);
  return value % maxExclusive;
}

function loadHistory() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set();
    const clean = [];
    for (const v of parsed) {
      const n = Number(v);
      if (Number.isInteger(n) && n >= 1 && n <= TOTAL_BALLS && !seen.has(n)) {
        seen.add(n);
        clean.push(n);
      }
    }
    return clean;
  } catch {
    return [];
  }
}

function saveHistory(history) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export class BingoState {
  constructor() {
    this.history = loadHistory();
    this.listeners = new Set();
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  emit() {
    const snap = this.snapshot();
    for (const fn of this.listeners) fn(snap);
  }

  snapshot() {
    const drawnSet = new Set(this.history);
    const remaining = ALL_NUMBERS.filter((n) => !drawnSet.has(n));
    return {
      history: [...this.history],
      drawnSet,
      remaining,
      current: this.history.length ? this.history[this.history.length - 1] : null,
      count: this.history.length,
      isComplete: remaining.length === 0,
    };
  }

  pickNext() {
    const drawnSet = new Set(this.history);
    const remaining = ALL_NUMBERS.filter((n) => !drawnSet.has(n));
    if (remaining.length === 0) return null;
    return remaining[secureRandomInt(remaining.length)];
  }

  commitDraw(num) {
    if (!Number.isInteger(num) || num < 1 || num > TOTAL_BALLS) return false;
    if (this.history.includes(num)) return false;
    this.history.push(num);
    saveHistory(this.history);
    this.emit();
    return true;
  }

  undo() {
    if (this.history.length === 0) return null;
    const removed = this.history.pop();
    saveHistory(this.history);
    this.emit();
    return removed;
  }

  reset() {
    this.history = [];
    saveHistory(this.history);
    this.emit();
  }
}
