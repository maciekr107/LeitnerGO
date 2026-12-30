// Czysta logika metody Leitnera: bez DOM i bez zapisu, żeby dało się ją testować.

export const PACK_SIZE = 500;
/** Co ile dni wraca fiszka z danej przegródki (indeks = numer przegródki). */
export const INTERVALS = [0, 1, 2, 4, 8, 14];
export const MAX_INTERVAL = 180;
/** Ile innych fiszek dzieli pomyłkę od ponownego pytania w tej samej sesji. */
export const REPEAT_GAP = 4;

export const DEFAULT_SETTINGS = {
  newPerDay: 20, mode: 'pl-en', accent: 'en-GB', passPercent: 90, autoplay: true,
};

export function emptyState() {
  return { v: 1, settings: { ...DEFAULT_SETTINGS }, cards: {}, days: {}, unlocked: 1, edits: {} };
}

/** Numer dnia w czasie lokalnym: powtórki przeskakują o północy użytkownika. */
export function dayNumber(date = new Date()) {
  return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 864e5);
}

/** Fiszka: { box, due, ok, bad, run } (run = kolejne zaliczenia w 5. przegródce). */
export function newCard(today) {
  return { box: 1, due: today, ok: 0, bad: 0, run: 0 };
}

export function review(card, correct, today) {
  if (!correct) {
    return { ...card, box: 1, due: today + INTERVALS[1], bad: card.bad + 1, run: 0 };
  }
  const stays = card.box === 5;
  const run = stays ? card.run + 1 : 0;
  const box = stays ? 5 : card.box + 1;
  // W 5. przegródce przerwa się podwaja, inaczej przy tysiącach słów
  // codzienna porcja powtórek rosłaby bez końca.
  const gap = Math.min(INTERVALS[box] * 2 ** run, MAX_INTERVAL);
  return { ...card, box, due: today + gap, ok: card.ok + 1, run };
}

/** Słowo znane przed nauką: trafia od razu do ostatniej przegródki. */
export function knownCard(today) {
  return { box: 5, due: today + INTERVALS[5], ok: 1, bad: 0, run: 0 };
}

export const packOf = (rank) => Math.floor(rank / PACK_SIZE) + 1;

export function packWords(words, pack) {
  return words.slice((pack - 1) * PACK_SIZE, pack * PACK_SIZE);
}

export function packStats(words, cards, pack) {
  const list = packWords(words, pack);
  const boxes = [0, 0, 0, 0, 0, 0];
  for (const w of list) boxes[cards[w.en]?.box ?? 0]++;
  return { size: list.length, boxes, percent: list.length ? (boxes[5] / list.length) * 100 : 0 };
}

/** Odblokowuje kolejne pakiety; raz otwarty pakiet nie zamyka się po pomyłce. */
export function unlockedPack(words, state) {
  const last = Math.ceil(words.length / PACK_SIZE);
  let pack = state.unlocked;
  while (pack < last && packStats(words, state.cards, pack).percent >= state.settings.passPercent) pack++;
  return pack;
}

export function dueWords(words, state, today) {
  return words
    .filter((w) => state.cards[w.en] && state.cards[w.en].due <= today)
    .sort((a, b) => state.cards[a.en].due - state.cards[b.en].due
      || state.cards[a.en].box - state.cards[b.en].box);
}

export function unseenWords(words, state) {
  return words.slice(0, state.unlocked * PACK_SIZE).filter((w) => !state.cards[w.en]);
}

export function newLeft(state, today) {
  return Math.max(0, state.settings.newPerDay - (state.days[today]?.fresh ?? 0));
}

export function requeue(queue, item, gap = REPEAT_GAP) {
  const at = Math.min(gap, queue.length);
  return [...queue.slice(0, at), item, ...queue.slice(at)];
}

export function logDay(days, today, change) {
  const d = { ok: 0, bad: 0, fresh: 0, ...days[today] };
  for (const k of Object.keys(change)) d[k] = Math.max(0, d[k] + change[k]);
  return { ...days, [today]: d };
}

/** Dni nauki z rzędu. Dzisiejszy brak nie przerywa serii, bo dzień jeszcze trwa. */
export function streak(days, today) {
  const active = (d) => days[d] && days[d].ok + days[d].bad > 0;
  let d = active(today) ? today : today - 1;
  let n = 0;
  while (active(d)) { n++; d--; }
  return n;
}

// --- sprawdzanie odpowiedzi ---

const clean = (s) => s.toLowerCase().normalize('NFC')
  .replace(/\([^)]*\)/g, ' ').replace(/[^\p{L}\p{N}' -]/gu, ' ').replace(/\s+/g, ' ').trim();

/** Sprowadza pisownię brytyjską do amerykańskiej, bo baza trzyma jedną wersję. */
const SPELLING = {
  centre: 'center', theatre: 'theater', metre: 'meter', litre: 'liter', fibre: 'fiber',
  defence: 'defense', offence: 'offense', licence: 'license', programme: 'program',
  grey: 'gray', tyre: 'tire', mum: 'mom', plough: 'plow', towards: 'toward', cheque: 'check',
  jewellery: 'jewelry', pyjamas: 'pajamas', sceptical: 'skeptical', okay: 'ok', aeroplane: 'airplane',
};
function spelling(word) {
  if (SPELLING[word]) return SPELLING[word];
  return word.replace(/(col|fav|hon|lab|neighb|behavi|harb|hum|rum|flav|vap|od|arm|vig|sav|glam|parl|ard|end?eav)our/, '$1or')
    .replace(/is(e|ed|es|ing|ation)$/, 'iz$1').replace(/ys(e|ed|es|ing)$/, 'yz$1');
}

export function normalizeEnglish(s) {
  return spelling(clean(s).replace(/^(to|the|a|an) (?=.)/, ''));
}

const plain = (s) => clean(s).replace(/ł/g, 'l').normalize('NFD').replace(/\p{M}/gu, '');

export function checkEnglish(input, word) {
  return normalizeEnglish(input) === normalizeEnglish(word.en);
}

/** Po polsku wystarczy jedno z tłumaczeń; brak ogonków nie jest błędem. */
export function checkPolish(input, word) {
  const strip = (s) => plain(s).replace(/ (sie|sobie)$/, '');
  const given = strip(input);
  return given !== '' && word.pl.some((t) => strip(t) === given);
}

/** Inne słowo z bazy o tym samym znaczeniu: to nie pomyłka, tylko nie ta fiszka. */
export function isSynonym(input, word, words) {
  const given = normalizeEnglish(input);
  if (!given || given === normalizeEnglish(word.en)) return false;
  const other = words.find((w) => normalizeEnglish(w.en) === given);
  if (!other) return false;
  const mine = new Set(word.pl.map(plain));
  return other.pl.some((t) => mine.has(plain(t)));
}

// --- kopia zapasowa ---

const isInt = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;

/** Zwraca bezpieczny stan z wczytanego pliku albo rzuca błąd. */
export function parseState(raw) {
  const data = typeof raw === 'string' ? JSON.parse(raw) : raw;
  if (!data || data.v !== 1 || typeof data.cards !== 'object' || !data.cards) {
    throw new Error('To nie jest kopia z LeitnerGO.');
  }
  const out = emptyState();
  const s = data.settings ?? {};
  if (isInt(s.newPerDay, 0, 200)) out.settings.newPerDay = s.newPerDay;
  if (['pl-en', 'listen', 'en-pl'].includes(s.mode)) out.settings.mode = s.mode;
  if (['en-GB', 'en-US'].includes(s.accent)) out.settings.accent = s.accent;
  if (isInt(s.passPercent, 50, 100)) out.settings.passPercent = s.passPercent;
  if (typeof s.autoplay === 'boolean') out.settings.autoplay = s.autoplay;
  if (isInt(data.unlocked, 1, 1000)) out.unlocked = data.unlocked;
  const okKey = (k) => k.length <= 40 && k !== '__proto__';
  for (const [k, c] of Object.entries(data.cards)) {
    if (okKey(k) && c && isInt(c.box, 1, 5) && isInt(c.due, 0, 1e6)
      && isInt(c.ok, 0, 1e6) && isInt(c.bad, 0, 1e6) && isInt(c.run, 0, 1e6)) {
      out.cards[k] = { box: c.box, due: c.due, ok: c.ok, bad: c.bad, run: c.run };
    }
  }
  for (const [k, d] of Object.entries(data.days ?? {})) {
    if (/^\d{1,6}$/.test(k) && d && ['ok', 'bad', 'fresh'].every((f) => isInt(d[f], 0, 1e6))) {
      out.days[k] = { ok: d.ok, bad: d.bad, fresh: d.fresh };
    }
  }
  for (const [k, t] of Object.entries(data.edits ?? {})) {
    if (okKey(k) && Array.isArray(t) && t.length && t.length <= 10
      && t.every((x) => typeof x === 'string' && x && x.length <= 80)) out.edits[k] = [...t];
  }
  return out;
}
