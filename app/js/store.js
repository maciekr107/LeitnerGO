import { emptyState, parseState } from './leitner.js';

const KEY = 'leitnergo';

export function load() {
  let raw = null;
  try {
    raw = localStorage.getItem(KEY);
    return raw ? parseState(raw) : emptyState();
  } catch {
    // Nie nadpisujemy uszkodzonego zapisu: odkładamy go, żeby dało się go odzyskać.
    try { if (raw) localStorage.setItem(`${KEY}-uszkodzony`, raw); } catch { /* brak miejsca */ }
    return emptyState();
  }
}

/** Zwraca false, gdy przeglądarka nie pozwoliła zapisać. */
export function save(state) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

/** Druga karta przeglądarki z tą samą aplikacją: przejmij jej zapis. */
export function onExternalChange(fn) {
  addEventListener('storage', (e) => { if (e.key === KEY) fn(); });
}
