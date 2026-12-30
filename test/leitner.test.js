import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as L from '../app/js/leitner.js';

const word = (en, ...pl) => ({ en, pl });
const many = (n) => Array.from({ length: n }, (_, i) => word(`w${i}`, `s${i}`));

test('poprawne odpowiedzi prowadzą przez przegródki co 2, 4, 8 i 14 dni', () => {
  let c = L.newCard(100);
  assert.deepEqual([c.box, c.due], [1, 100]);
  const seen = [];
  for (let i = 0; i < 4; i++) { const day = c.due; c = L.review(c, true, day); seen.push([c.box, c.due - day]); }
  assert.deepEqual(seen, [[2, 2], [3, 4], [4, 8], [5, 14]]);
});

test('pomyłka z każdej przegródki cofa do pierwszej, na jutro', () => {
  for (let box = 1; box <= 5; box++) {
    const c = L.review({ box, due: 50, ok: 3, bad: 0, run: 2 }, false, 50);
    assert.deepEqual([c.box, c.due, c.bad, c.run], [1, 51, 1, 0]);
  }
});

test('w piątej przegródce przerwa się podwaja, najwyżej do 180 dni', () => {
  let c = { box: 5, due: 0, ok: 4, bad: 0, run: 0 };
  const gaps = [];
  for (let i = 0; i < 5; i++) { c = L.review(c, true, 0); gaps.push(c.due); }
  assert.deepEqual(gaps, [28, 56, 112, 180, 180]);
  assert.equal(c.box, 5);
});

test('kolejny pakiet otwiera się po progu i nie zamyka po pomyłce', () => {
  const words = many(1000);
  const s = L.emptyState();
  for (let i = 0; i < 449; i++) s.cards[`w${i}`] = L.knownCard(0);
  assert.equal(L.unlockedPack(words, s), 1);
  s.cards.w449 = L.knownCard(0);
  s.unlocked = L.unlockedPack(words, s);
  assert.equal(s.unlocked, 2);
  s.cards.w0 = L.review(s.cards.w0, false, 1);
  assert.equal(L.unlockedPack(words, s), 2);
});

test('nowe słowa pochodzą tylko z otwartych pakietów, w kolejności częstości', () => {
  const s = L.emptyState();
  s.cards.w0 = L.newCard(1);
  const u = L.unseenWords(many(1000), s);
  assert.equal(u.length, 499);
  assert.equal(u[0].en, 'w1');
});

test('powtórki: tylko te na dziś, najpierw najbardziej zaległe', () => {
  const s = L.emptyState();
  s.cards = { w0: { box: 2, due: 10 }, w1: { box: 3, due: 8 }, w2: { box: 1, due: 11 } };
  assert.deepEqual(L.dueWords(many(3), s, 10).map((w) => w.en), ['w1', 'w0']);
});

test('dzienny limit nowych słów', () => {
  const s = L.emptyState();
  s.days = L.logDay(s.days, 5, { fresh: 1 });
  assert.equal(L.newLeft(s, 5), 19);
  assert.equal(L.newLeft(s, 6), 20);
});

test('pomyłka wraca w tej samej sesji po kilku fiszkach', () => {
  assert.deepEqual(L.requeue([1, 2, 3, 4, 5], 'x'), [1, 2, 3, 4, 'x', 5]);
  assert.deepEqual(L.requeue([1], 'x'), [1, 'x']);
});

test('seria dni: dziś jeszcze bez nauki nie zeruje', () => {
  const d = { 8: { ok: 1, bad: 0 }, 9: { ok: 0, bad: 2 } };
  assert.equal(L.streak(d, 10), 2);
  assert.equal(L.streak(d, 11), 0);
  assert.equal(L.streak({ ...d, 10: { ok: 1, bad: 0 } }, 10), 3);
});

test('numer dnia zmienia się o lokalnej północy', () => {
  const a = L.dayNumber(new Date(2026, 9, 25, 0, 0, 1));
  assert.equal(L.dayNumber(new Date(2026, 9, 25, 23, 59)), a);
  assert.equal(L.dayNumber(new Date(2026, 9, 26, 0, 0, 1)), a + 1);
});

test('odpowiedź po angielsku: wielkość liter, "to", pisownia brytyjska', () => {
  assert.ok(L.checkEnglish(' To Make ', word('make')));
  assert.ok(L.checkEnglish('to', word('to')));
  assert.ok(L.checkEnglish('the', word('the')));
  assert.ok(L.checkEnglish('colour', word('color')));
  assert.ok(L.checkEnglish('organise', word('organize')));
  assert.ok(L.checkEnglish('monday', word('Monday')));
  assert.ok(!L.checkEnglish('mak', word('make')));
  assert.ok(!L.checkEnglish('', word('make')));
});

test('odpowiedź po polsku: jedno z tłumaczeń, bez ogonków, bez nawiasu', () => {
  const w = word('become', 'stać się', 'zostać (kimś)');
  assert.ok(L.checkPolish('stac sie', w));
  assert.ok(L.checkPolish('zostać', w));
  assert.ok(!L.checkPolish('być', w));
  assert.ok(!L.checkPolish('  ', w));
});

test('synonim nie jest liczony jako pomyłka', () => {
  const ws = [word('big', 'duży', 'wielki'), word('large', 'duży'), word('cat', 'kot')];
  assert.ok(L.isSynonym('large', ws[0], ws));
  assert.ok(!L.isSynonym('cat', ws[0], ws));
  assert.ok(!L.isSynonym('big', ws[0], ws));
});

test('kopia zapasowa: odtwarza stan i odrzuca śmieci', () => {
  const s = L.emptyState();
  s.cards.cat = L.newCard(5);
  s.edits.cat = ['kocur'];
  s.days = L.logDay({}, 5, { ok: 2 });
  assert.deepEqual(L.parseState(JSON.stringify(s)), s);
  assert.throws(() => L.parseState('{"a":1}'));
  const dirty = L.parseState({ v: 1, cards: { cat: { box: 9 } }, settings: { mode: 'x' }, edits: { a: [5] } });
  assert.deepEqual(dirty, L.emptyState());
});

test('baza: 10 000 unikalnych słów, od najczęstszych, każde z tłumaczeniem', () => {
  const rows = JSON.parse(readFileSync(new URL('../app/data/words.json', import.meta.url), 'utf8'));
  assert.equal(rows.length, 10000);
  assert.equal(new Set(rows.map((r) => r[0].toLowerCase())).size, 10000);
  assert.ok(rows.every((r) => r[1].length > 0 && r[1].every((t) => t.trim())));
  assert.ok(rows.every((r, i) => !i || rows[i - 1][6] >= r[6]));
  // każdą fiszkę da się zaliczyć, wpisując jej własne słowo
  assert.ok(rows.every((r) => L.checkEnglish(r[0], word(r[0])) && L.checkPolish(r[1][0], word(r[0], ...r[1]))));
});
