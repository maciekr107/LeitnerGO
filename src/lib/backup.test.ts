import assert from 'node:assert/strict';
import test from 'node:test';

import { parseBackup, serialize } from './backup.ts';
import { emptyState } from './leitner.ts';

test('kopia odtwarza cały postęp', () => {
  const s = emptyState();
  s.cards.cat = { box: 3, due: 20, seen: true, ok: 2, bad: 1 };
  s.days[19] = { ok: 5, bad: 1, fresh: 2 };
  s.dealt = { day: 19, count: 20 };
  s.edits.cat = ['kot', 'kocur'];
  s.settings.mode = 'listen';
  s.unlocked = 2;
  assert.deepEqual(parseBackup(serialize(s)), s);
});

test('obcy albo uszkodzony plik jest odrzucany, a złe wpisy pomijane', () => {
  assert.throws(() => parseBackup('nie json'));
  assert.throws(() => parseBackup('{"a":1}'));
  assert.throws(() => parseBackup('[]'));
  const dirty = {
    format: 'leitnergo-2',
    cards: { cat: { box: 9, due: 1, seen: true, ok: 0, bad: 0 }, dog: 'x', cow: null },
    settings: { mode: 'x', newPerDay: -1, passPercent: 5 },
    edits: { a: [5], b: [] },
    days: { x: {}, 5: { ok: 'a' } },
  };
  assert.deepEqual(parseBackup(JSON.stringify(dirty)), emptyState());
});
