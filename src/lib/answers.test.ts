import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import { checkEnglish, checkPolish, type Entry, indexByEnglish, nudge } from './answers.ts';

const w = (en: string, pl: string[] = [], ipa = ''): Entry => ({ en, pl, ipa });

test('angielski: wielkość liter, spacje, „to” i przedimek', () => {
  assert.ok(checkEnglish(' To Make ', w('make')));
  assert.ok(checkEnglish('a dog', w('dog')));
  assert.ok(checkEnglish('to', w('to')));
  assert.ok(checkEnglish('the', w('the')));
  assert.ok(checkEnglish('an', w('a')));
  assert.ok(checkEnglish('monday', w('Monday')));
  assert.ok(!checkEnglish('mak', w('make')));
  assert.ok(!checkEnglish('  ', w('make')));
});

test('angielski: pisownia brytyjska i amerykańska', () => {
  for (const [typed, en] of [['colour', 'color'], ['colourful', 'colorful'], ['favourite', 'favorite'],
    ['organise', 'organize'], ['realising', 'realizing'], ['analyse', 'analyze'], ['centre', 'center'],
    ['dialog', 'dialogue'], ['cheque', 'check'], ['neighbourhood', 'neighborhood']]) {
    assert.ok(checkEnglish(typed, w(en)), `${typed} = ${en}`);
  }
});

test('angielski: literówka z „z” nie przechodzi jako inna pisownia', () => {
  for (const [typed, en] of [['wize', 'wise'], ['exercize', 'exercise'], ['surprize', 'surprise'],
    ['sise', 'size'], ['prise', 'prize'], ['labouratory', 'laboratory'], ['honourary', 'honorary']]) {
    assert.ok(!checkEnglish(typed, w(en)), `${typed} ≠ ${en}`);
  }
});

test('kilka odpowiedzi po przecinku: wystarczy jedna dobra', () => {
  assert.ok(checkEnglish('large, big', w('big')));
  assert.ok(checkPolish('duży, wielki', w('big', ['duży', 'wielki'])));
  assert.ok(checkPolish('ogromny / wielki', w('big', ['duży', 'wielki'])));
});

test('polski: bez ogonków i bez dopisku w nawiasie', () => {
  const become = w('become', ['stać się', 'zostać (kimś)']);
  assert.ok(checkPolish('stac sie', become));
  assert.ok(checkPolish('zostać', become));
  assert.ok(!checkPolish('być', become));
  assert.ok(!checkPolish('', become));
});

test('polski: „uczyć” to nie „uczyć się”, ale to podpowiedź, a nie pomyłka', () => {
  const learn = w('learn', ['uczyć się']);
  assert.ok(!checkPolish('uczyć', learn));
  assert.deepEqual(nudge('uczyć', learn, new Map(), 'en-pl'), { kind: 'reflexive', add: true });
  assert.deepEqual(nudge('uczyć się', w('teach', ['uczyć']), new Map(), 'en-pl'), { kind: 'reflexive', add: false });
  assert.equal(nudge('biegać', learn, new Map(), 'en-pl'), null);
});

test('synonim i słowo o tym samym brzmieniu nie są pomyłką', () => {
  const words = [w('big', ['duży', 'wielki']), w('large', ['duży']), w('cat', ['kot']),
    w('sea', ['morze'], 'sˈiː'), w('see', ['widzieć'], 'ˈsiː')];
  const index = indexByEnglish(words);
  assert.deepEqual(nudge('large', words[0], index, 'pl-en'), { kind: 'synonym', typed: 'large' });
  assert.equal(nudge('cat', words[0], index, 'pl-en'), null);
  assert.deepEqual(nudge('see', words[3], index, 'listen'), { kind: 'homophone', typed: 'see' });
  assert.equal(nudge('cat', words[3], index, 'listen'), null);
});

test('baza: 10 000 różnych słów od najczęstszych, każde da się zaliczyć', () => {
  type Row = [string, string[], string, string, string, string, number];
  const rows: Row[] = JSON.parse(readFileSync(new URL('../data/words.json', import.meta.url), 'utf8'));
  assert.equal(rows.length, 10000);
  assert.equal(new Set(rows.map((r) => r[0].toLowerCase())).size, 10000);
  assert.ok(rows.every((r, i) => !i || rows[i - 1][6] >= r[6]));
  for (const [en, pl] of rows) {
    const e = w(en, pl);
    assert.ok(pl.length > 0 && pl.every((t) => t.trim()), en);
    assert.ok(checkEnglish(en, e), en);
    for (const t of pl) assert.ok(checkPolish(t, e), `${en}: ${t}`);
  }
});
