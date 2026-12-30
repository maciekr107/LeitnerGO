import * as L from './leitner.js';
import { load, save, onExternalChange } from './store.js';
import { speak } from './speech.js';

const view = document.getElementById('view');
const toastEl = document.getElementById('toast');
const EVERY = ['', 'codziennie', 'co 2 dni', 'co 4 dni', 'co 8 dni', 'co 14 dni i rzadziej'];
const MODES = {
  'pl-en': 'Piszę po angielsku', listen: 'Piszę ze słuchu', 'en-pl': 'Piszę po polsku',
};

let words = [];
let byEn = new Map();
let state = load();
let session = null;

// --- pomocnicze ---

/** Buduje element; tekst zawsze trafia przez textContent, nigdy jako HTML. */
function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v === false || v == null) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'style') for (const [n, x] of Object.entries(v)) el.style.setProperty(n, x);
    else if (k in el && k !== 'list' && k !== 'role') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat(Infinity).filter((x) => x != null && x !== false));
  return el;
}

const show = (...kids) => { view.replaceChildren(...kids.flat(Infinity).filter(Boolean)); };
const nf = new Intl.NumberFormat('pl-PL');
const num = (n) => nf.format(n);
const plural = (n, one, few, many) => {
  if (n === 1) return one;
  const d = n % 10, t = n % 100;
  return d >= 2 && d <= 4 && (t < 12 || t > 14) ? few : many;
};
const cardsN = (n) => `${num(n)} ${plural(n, 'fiszka', 'fiszki', 'fiszek')}`;
const wordsN = (n) => `${num(n)} ${plural(n, 'słowo', 'słowa', 'słów')}`;
const today = () => L.dayNumber();

let toastTimer;
function toast(text) {
  toastEl.textContent = text;
  toastEl.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('on'), 5000);
}

function persist() {
  if (!save(state)) toast('Przeglądarka nie zapisała postępu. Pobierz kopię w Ustawieniach.');
}

let warned = false;
/** Automatyczne czytanie ostrzega o braku głosu tylko raz, kliknięcie zawsze. */
function say(word, { slow = false, auto = false } = {}) {
  if (speak(word.en, state.settings.accent, slow) || (auto && warned)) return;
  warned = true;
  toast('Ta przeglądarka nie ma angielskiego głosu. Otwórz LeitnerGO w Edge albo Chrome.');
}

const ipa = (w) => (state.settings.accent === 'en-US' && w.ipaUS ? w.ipaUS : w.ipa);

function soundButtons(w) {
  return h('div', { className: 'sound' },
    h('button', { type: 'button', className: 'quiet', onclick: () => say(w) }, 'Posłuchaj'),
    h('button', { type: 'button', className: 'quiet', onclick: () => say(w, { slow: true }) }, 'Wolniej'));
}

function applyEdits() {
  for (const w of words) w.pl = state.edits[w.en] ?? w.base;
}

// --- pudełko ---

function plan() {
  const t = today();
  const due = L.dueWords(words, state, t);
  const fresh = L.unseenWords(words, state).slice(0, L.newLeft(state, t));
  return { t, due, fresh };
}

function boxView() {
  const { t, due, fresh } = plan();
  const counts = [0, 0, 0, 0, 0, 0];
  const dueIn = [0, 0, 0, 0, 0, 0];
  for (const c of Object.values(state.cards)) {
    counts[c.box]++;
    if (c.due <= t) dueIn[c.box]++;
  }
  const slot = (n) => {
    // Liczba kartek rośnie logarytmicznie: widać różnicę i przy 5, i przy 5000 fiszek.
    const sheets = counts[n] ? Math.min(12, 1 + Math.round(Math.log2(counts[n]) * 1.1)) : 0;
    return h('li', { className: `slot b${n}` },
      h('div', { className: 'cards', 'aria-hidden': 'true' },
        Array.from({ length: sheets }, (_, i) => h('i', { style: { '--i': i } }))),
      h('div', { className: 'front' },
        h('b', {}, num(counts[n])),
        h('span', {}, `Przegródka ${n}`),
        h('small', {}, EVERY[n]),
        h('small', { className: 'due' }, dueIn[n] ? `${num(dueIn[n])} na dziś` : '')));
  };

  const total = due.length + fresh.length;
  const s = L.packStats(words, state.cards, state.unlocked);
  let head, text;
  if (total) {
    head = `Na dziś ${cardsN(total)}`;
    text = [due.length && `${num(due.length)} do powtórki`, fresh.length && `${num(fresh.length)} ${plural(fresh.length, 'nowa', 'nowe', 'nowych')}`]
      .filter(Boolean).join(' i ');
  } else {
    const next = Math.min(...Object.values(state.cards).map((c) => c.due));
    head = 'Na dziś wszystko';
    text = Number.isFinite(next)
      ? `Najbliższa powtórka ${next - t === 1 ? 'jutro' : `za ${next - t} dni`}.` : 'Zwiększ dzienny limit nowych słów w Ustawieniach.';
  }
  const need = Math.max(0, Math.ceil((s.size * state.settings.passPercent) / 100) - s.boxes[5]);
  const last = state.unlocked * L.PACK_SIZE >= words.length;
  show(
    h('section', { className: 'today' },
      h('div', {}, h('h1', {}, head), h('p', {}, text)),
      total > 0 && h('button', { type: 'button', className: 'main', onclick: startSession }, 'Zacznij naukę')),
    h('ol', { className: 'box', 'aria-label': 'Pudełko z pięcioma przegródkami' }, [1, 2, 3, 4, 5].map(slot)),
    h('section', { className: 'stage' },
      h('h2', {}, `Pakiet ${state.unlocked}`),
      bar(s),
      h('p', {}, last && !need ? 'To ostatni pakiet i jest zaliczony.'
        : `Do zaliczenia pakietu ${plural(need, 'brakuje', 'brakują', 'brakuje')} jeszcze ${wordsN(need)} w przegródce 5.`)));
}

/** Pasek pakietu: ile słów w której przegródce. */
function bar(s) {
  const seen = s.size - s.boxes[0];
  return h('div', { className: 'bar', role: 'img', 'aria-label': `Rozpoczęte ${seen} z ${s.size}, w przegródce 5: ${s.boxes[5]}` },
    [5, 4, 3, 2, 1].filter((n) => s.boxes[n])
      .map((n) => h('i', { className: `b${n}`, style: { width: `${(s.boxes[n] / s.size) * 100}%` } })));
}

// --- nauka ---

function startSession() {
  const { due, fresh } = plan();
  // Nowe słowa wplatamy między powtórki, żeby nie czekały wszystkie na koniec.
  const queue = [];
  const step = fresh.length ? Math.max(1, Math.floor(due.length / fresh.length)) : 0;
  const f = fresh.map((w) => ({ w, kind: 'new' }));
  due.forEach((w, i) => {
    queue.push({ w, kind: 'due' });
    if (step && (i + 1) % step === 0 && f.length) queue.push(f.shift());
  });
  queue.push(...f);
  session = { queue, ok: 0, bad: 0, done: 0 };
  if (location.hash === '#nauka') nextCard(); else location.hash = '#nauka';
}

function nextCard() {
  const item = session.queue.shift();
  if (!item) return summary();
  session.item = item;
  if (item.kind === 'new') return newWord(item);
  ask(item);
}

function frame(item, ...kids) {
  const box = state.cards[item.w.en]?.box;
  const left = session.queue.length + 1;
  show(h('div', { className: 'study' },
    h('div', { className: 'progress' },
      h('span', {}, item.kind === 'new' || item.kind === 'known' ? 'Nowe słowo' : item.kind === 'again' ? 'Jeszcze raz, dla utrwalenia' : `Przegródka ${box}`),
      h('span', {}, `Zostało ${num(left)}`),
      h('button', { type: 'button', className: 'quiet', onclick: () => { location.hash = '#pudelko'; } }, 'Zakończ')),
    h('article', { className: `card b${box ?? 1}` }, kids)));
}

const meaning = (w) => w.pl.join(', ');
const about = (w) => w.pos && h('p', { className: 'pos' }, w.pos);

function newWord(item) {
  const { w } = item;
  const known = h('button', { type: 'button', className: 'main', onclick: () => ask({ ...item, kind: 'known' }) }, 'Znam, sprawdź mnie');
  frame(item,
    h('h1', { className: 'word' }, meaning(w)),
    about(w),
    h('p', { className: 'hint' }, 'Znasz to słowo po angielsku? Jeśli wpiszesz je dobrze, trafi od razu do przegródki 5.'),
    h('div', { className: 'actions' }, known,
      h('button', { type: 'button', onclick: () => introduce(item) }, 'Nie znam, pokaż')));
  known.focus();
}

function introduce(item) {
  const { w } = item;
  const t = today();
  if (!state.cards[w.en]) {
    state.cards[w.en] = L.newCard(t);
    state.days = L.logDay(state.days, t, { fresh: 1 });
    persist();
  }
  const go = h('button', { type: 'button', className: 'main', onclick: () => {
    session.queue = L.requeue(session.queue, { w, kind: 'due' });
    nextCard();
  } }, 'Dalej');
  frame(item, h('h1', { className: 'word', lang: 'en' }, w.en), details(w), h('p', { className: 'meaning' }, meaning(w)),
    soundButtons(w), h('p', { className: 'hint' }, 'Za chwilę zapytam o to słowo.'), h('div', { className: 'actions' }, go));
  go.focus();
  if (state.settings.autoplay) say(w, { auto: true });
}

function details(w) {
  return h('p', { className: 'ipa' }, ipa(w) && `/${ipa(w)}/`, w.pos && h('span', {}, w.pos));
}

function ask(item) {
  const { w } = item;
  // „Znam” sprawdzamy zawsze z polskiego na angielski, bo to najtrudniejszy kierunek.
  const mode = item.kind === 'known' ? 'pl-en' : state.settings.mode;
  const toPolish = mode === 'en-pl';
  const note = h('p', { className: 'note', role: 'status' });
  const input = h('input', {
    type: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: false, enterKeyHint: 'done',
    lang: toPolish ? 'pl' : 'en', 'aria-label': toPolish ? 'Tłumaczenie po polsku' : 'Słowo po angielsku', maxLength: 60,
  });
  input.setAttribute('autocorrect', 'off');
  const submit = (e) => {
    e.preventDefault();
    const given = input.value;
    if (!given.trim()) { note.textContent = 'Wpisz odpowiedź albo wybierz „Nie wiem”.'; return; }
    const good = toPolish ? L.checkPolish(given, w) : L.checkEnglish(given, w);
    if (!good && mode === 'pl-en' && L.isSynonym(given, w, words)) {
      note.textContent = `„${given.trim()}” też pasuje, ale ta fiszka ma inne słowo. Zaczyna się na „${w.en[0]}”, ma ${w.en.length} ${plural(w.en.length, 'literę', 'litery', 'liter')}.`;
      input.select();
      return;
    }
    verdict(item, good, given);
  };
  let prompt;
  if (mode === 'listen') prompt = [h('h1', { className: 'word small' }, 'Wpisz słowo, które słyszysz'), soundButtons(w)];
  else if (toPolish) prompt = [h('h1', { className: 'word', lang: 'en' }, w.en), details(w), soundButtons(w)];
  else {
    prompt = [h('h1', { className: 'word' }, meaning(w)), about(w),
      w.gloss && h('details', {}, h('summary', {}, 'Podpowiedź po angielsku'), h('p', { lang: 'en' }, w.gloss))];
  }
  frame(item, prompt,
    h('form', { onsubmit: submit }, input, note,
      h('div', { className: 'actions' },
        h('button', { type: 'submit', className: 'main' }, 'Sprawdź'),
        h('button', { type: 'button', onclick: () => verdict(item, false, '') }, 'Nie wiem'))));
  input.focus();
  if (mode === 'listen' || (toPolish && state.settings.autoplay)) say(w, { auto: mode !== 'listen' });
}

/** Zapisuje wynik od razu, żeby zamknięcie karty nie gubiło odpowiedzi. */
function record(item, good) {
  const { w } = item;
  const t = today();
  if (item.kind === 'again') return;
  const change = good ? { ok: 1 } : { bad: 1 };
  if (item.kind === 'known') {
    state.cards[w.en] = good ? L.knownCard(t) : L.review(L.newCard(t), false, t);
    if (!good) change.fresh = 1;
  } else {
    state.cards[w.en] = L.review(state.cards[w.en], good, t);
  }
  state.days = L.logDay(state.days, t, change);
  session[good ? 'ok' : 'bad']++;
  const pack = L.unlockedPack(words, state);
  if (pack > state.unlocked) {
    state.unlocked = pack;
    session.unlocked = pack;
  }
  persist();
}

function verdict(item, good, given) {
  const { w } = item;
  const before = { card: state.cards[w.en], day: state.days[today()], ok: session.ok, bad: session.bad };
  record(item, good);
  const c = state.cards[w.en];
  const gap = c.due - today();
  const when = gap === 1 ? 'jutro' : `za ${gap} dni`;

  const go = h('button', { type: 'button', className: 'main', onclick: () => {
    if (!good) session.queue = L.requeue(session.queue, { w, kind: 'again' });
    nextCard();
  } }, 'Dalej');
  // Tłumaczeń jest zawsze więcej niż w bazie, więc ostatnie słowo ma uczący się.
  const accept = !good && given && item.kind !== 'again' && h('button', { type: 'button', onclick: () => {
    if (before.card) state.cards[w.en] = before.card; else delete state.cards[w.en];
    if (before.day) state.days[today()] = before.day; else delete state.days[today()];
    session.ok = before.ok; session.bad = before.bad;
    verdict(item, true, given);
  } }, 'Zalicz mimo to');

  frame(item,
    h('p', { className: `verdict ${good ? 'good' : 'wrong'}` }, good ? 'Dobrze' : given ? `Nie tym razem. Twoja odpowiedź: ${given.trim()}` : 'To słowo to:'),
    h('h1', { className: 'word', lang: 'en' }, w.en), details(w),
    h('p', { className: 'meaning' }, meaning(w)), soundButtons(w),
    session.unlocked && !session.told && (session.told = true)
      && h('p', { className: 'verdict good' }, `Pakiet ${session.unlocked - 1} zaliczony. Otwarty pakiet ${session.unlocked}.`),
    item.kind !== 'again' && h('p', { className: 'hint' }, `${good || !before.card ? 'Trafia' : 'Wraca'} do przegródki ${c.box}. Powtórka ${when}.`),
    h('div', { className: 'actions' }, go, accept));
  view.querySelector('.card').classList.add(good ? 'pass' : 'fail');
  go.focus();
  if (state.settings.autoplay) say(w, { auto: true });
}

function summary() {
  const { ok, bad, unlocked } = session;
  const { due, fresh } = plan();
  session = null;
  const back = h('button', { type: 'button', className: 'main', onclick: () => { location.hash = '#pudelko'; } }, 'Wróć do pudełka');
  show(h('div', { className: 'study' }, h('article', { className: 'card b5' },
    h('h1', { className: 'word' }, 'Koniec na dziś'),
    h('p', { className: 'meaning' }, `Dobrze: ${num(ok)}. Do poprawy: ${num(bad)}.`),
    unlocked && h('p', {}, `Otwarty nowy pakiet: ${unlocked}.`),
    bad > 0 && h('p', { className: 'hint' }, 'Fiszki do poprawy czekają w przegródce 1 i wrócą jutro.'),
    h('div', { className: 'actions' }, back,
      due.length + fresh.length > 0 && h('button', { type: 'button', onclick: startSession }, 'Ucz się dalej')))));
  back.focus();
}

// --- pakiety ---

function packsView() {
  const n = Math.ceil(words.length / L.PACK_SIZE);
  show(h('h1', {}, 'Pakiety'),
    h('p', { className: 'lead' }, `Każdy ma 500 słów, od najczęstszych do coraz rzadszych. Kolejny otwiera się, gdy ${state.settings.passPercent}% słów trafi do przegródki 5.`),
    h('ol', { className: 'packs' }, Array.from({ length: n }, (_, i) => {
      const p = i + 1;
      const s = L.packStats(words, state.cards, p);
      const open = p <= state.unlocked;
      const list = L.packWords(words, p);
      return h('li', { className: open ? '' : 'locked' },
        h('a', { href: `#pakiet-${p}` },
          h('b', {}, `Pakiet ${p}`),
          h('span', {}, `${num(i * 500 + 1)}–${num(p * 500)}`),
          h('span', { className: 'sample', lang: 'en' }, `${list[0].en}, ${list[1].en}, ${list[2].en}…`),
          bar(s),
          h('span', {}, open ? `${num(s.boxes[5])} z ${num(s.size)} w przegródce 5` : 'Zamknięty')));
    })));
}

function packView(p) {
  const list = L.packWords(words, p);
  if (!list.length) return packsView();
  const body = h('ul', { className: 'words' });
  const count = h('p', { className: 'lead', role: 'status' });
  const draw = (q = '') => {
    const k = q.trim().toLowerCase();
    // Szukanie obejmuje całą bazę, przeglądanie tylko ten pakiet.
    const hits = k ? words.filter((w) => w.en.toLowerCase().startsWith(k) || w.pl.some((t) => t.toLowerCase().startsWith(k))).slice(0, 100) : list;
    count.textContent = k ? `Znalezione w całej bazie: ${hits.length === 100 ? 'pierwsze 100' : hits.length}` : `Słowa ${num((p - 1) * 500 + 1)}–${num(p * 500)}`;
    body.replaceChildren(...hits.map(row));
  };
  const row = (w) => {
    const c = state.cards[w.en];
    const li = h('li', {},
      h('button', { type: 'button', className: 'play', 'aria-label': `Posłuchaj: ${w.en}`, onclick: () => say(w) }, '▶'),
      h('div', {}, h('b', { lang: 'en' }, w.en), ' ', h('span', { className: 'ipa' }, ipa(w) && `/${ipa(w)}/`), h('p', {}, meaning(w))),
      h('span', { className: `chip b${c?.box ?? 0}` }, c ? `Przegródka ${c.box}` : 'Nowe'),
      h('button', { type: 'button', className: 'quiet', 'aria-label': `Popraw tłumaczenie: ${w.en}`, onclick: () => edit(w, li) }, 'Popraw'));
    return li;
  };
  const edit = (w, li) => {
    const input = h('input', { type: 'text', value: w.pl.join(', '), maxLength: 300, 'aria-label': `Tłumaczenia słowa ${w.en}, po przecinku` });
    const done = () => { const r = row(w); li.replaceWith(r); r.querySelector('.quiet').focus(); };
    li.replaceChildren(h('form', { className: 'edit', onsubmit: (e) => {
      e.preventDefault();
      const t = input.value.split(',').map((x) => x.trim().slice(0, 80)).filter(Boolean).slice(0, 10);
      if (t.length) state.edits[w.en] = t; else delete state.edits[w.en];
      applyEdits(); persist(); done();
    } },
    h('b', { lang: 'en' }, w.en), input,
    h('button', { type: 'submit', className: 'main' }, 'Zapisz'),
    w.pl !== w.base && h('button', { type: 'button', onclick: () => { delete state.edits[w.en]; applyEdits(); persist(); done(); } }, 'Przywróć'),
    h('button', { type: 'button', onclick: done }, 'Anuluj')));
    input.focus();
  };
  show(h('p', {}, h('a', { href: '#pakiety' }, 'Wszystkie pakiety')), h('h1', {}, `Pakiet ${p}`),
    h('input', { type: 'search', className: 'search', placeholder: 'Szukaj po angielsku lub polsku', 'aria-label': 'Szukaj słowa', oninput: (e) => draw(e.target.value) }),
    count, body);
  draw();
}

// --- statystyki ---

function statsView() {
  const t = today();
  const counts = [0, 0, 0, 0, 0, 0];
  let share = 0;
  for (const w of words) {
    const c = state.cards[w.en];
    if (!c) continue;
    counts[c.box]++;
    if (c.box >= 4) share += w.freq;
  }
  const seen = counts.reduce((a, b) => a + b, 0);
  const all = Object.values(state.days).reduce((a, d) => ({ ok: a.ok + d.ok, bad: a.bad + d.bad }), { ok: 0, bad: 0 });
  const answers = all.ok + all.bad;
  const run = L.streak(state.days, t);
  const days = Array.from({ length: 30 }, (_, i) => t - 29 + i);
  const top = Math.max(10, ...days.map((d) => (state.days[d] ? state.days[d].ok + state.days[d].bad : 0)));
  const label = (d) => new Date(d * 864e5).toLocaleDateString('pl-PL', { day: 'numeric', month: 'short', timeZone: 'UTC' });
  const hardest = words.filter((w) => state.cards[w.en]?.bad > 1)
    .sort((a, b) => state.cards[b.en].bad - state.cards[a.en].bad).slice(0, 10);
  const maxBox = Math.max(1, ...counts);

  show(h('h1', {}, 'Statystyki'),
    h('p', { className: 'big' }, `Słowa z przegródek 4 i 5 to około ${Math.round(share / 1e4)}% wyrazów w przeciętnym angielskim tekście.`),
    h('dl', { className: 'facts' },
      [['Poznane słowa', `${num(seen)} z ${num(words.length)}`],
        ['Trafność', answers ? `${Math.round((all.ok / answers) * 100)}%` : 'brak odpowiedzi'],
        ['Nauka z rzędu', `${num(run)} ${plural(run, 'dzień', 'dni', 'dni')}`],
        ['Wszystkie odpowiedzi', num(answers)]].map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, v)))),
    h('h2', {}, 'Gdzie są twoje słowa'),
    h('ul', { className: 'hbars' }, [1, 2, 3, 4, 5].map((n) => h('li', { className: `b${n}` },
      h('span', {}, `Przegródka ${n}`), h('i', { style: { '--w': `${(counts[n] / maxBox) * 100}%` } }), h('b', {}, num(counts[n]))))),
    h('h2', {}, 'Ostatnie 30 dni'),
    h('p', { className: 'legend' }, h('span', { className: 'ok' }, 'dobrze'), h('span', { className: 'bad' }, 'do poprawy')),
    h('div', { className: 'chart', role: 'img', 'aria-label': `Odpowiedzi z ostatnich 30 dni, najwięcej jednego dnia: ${top}` },
      days.map((d) => {
        const x = state.days[d] ?? { ok: 0, bad: 0 };
        return h('div', { title: `${label(d)}: dobrze ${x.ok}, do poprawy ${x.bad}` },
          h('i', { className: 'bad', style: { height: `${(x.bad / top) * 100}%` } }),
          h('i', { className: 'ok', style: { height: `${(x.ok / top) * 100}%` } }));
      })),
    h('p', { className: 'axis' }, h('span', {}, label(days[0])), h('span', {}, 'dziś')),
    hardest.length > 0 && [h('h2', {}, 'Najtrudniejsze słowa'),
      h('ul', { className: 'hard' }, hardest.map((w) => h('li', {}, h('b', { lang: 'en' }, w.en), ` ${meaning(w)} `,
        h('span', {}, `${state.cards[w.en].bad} ${plural(state.cards[w.en].bad, 'pomyłka', 'pomyłki', 'pomyłek')}`))))]);
}

// --- ustawienia ---

function settingsView() {
  const s = state.settings;
  const set = (k, v) => {
    s[k] = v;
    if (k === 'passPercent') state.unlocked = L.unlockedPack(words, state);
    persist();
  };
  const select = (k, options, map = (x) => x) => h('select', { id: k, onchange: (e) => set(k, map(e.target.value)) },
    options.map(([v, t]) => h('option', { value: v, selected: s[k] === v }, t)));
  const field = (id, label, help, control) => h('div', { className: 'field' }, h('label', { htmlFor: id }, label), control, help && h('p', {}, help));

  const file = h('input', { type: 'file', id: 'restore', accept: 'application/json,.json', onchange: async () => {
    const f = file.files[0];
    if (!f) return;
    try {
      if (f.size > 5e6) throw new Error('Plik jest za duży na kopię z LeitnerGO.');
      const next = L.parseState(await f.text());
      if (confirm(`Wczytać kopię (${wordsN(Object.keys(next.cards).length)})? Zastąpi obecny postęp.`)) {
        state = next; session = null; applyEdits(); persist(); settingsView(); toast('Kopia wczytana.');
      }
    } catch (e) {
      toast(e instanceof SyntaxError ? 'Tego pliku nie da się odczytać. Wybierz kopię pobraną z LeitnerGO.' : e.message);
    }
    file.value = '';
  } });

  show(h('h1', {}, 'Ustawienia'),
    h('div', { className: 'settings' },
      field('mode', 'Sposób odpowiadania', null, select('mode', Object.entries(MODES))),
      field('newPerDay', 'Nowe słowa dziennie', 'Słowa, które już znasz, nie liczą się do limitu.',
        select('newPerDay', [0, 5, 10, 20, 30, 50, 100].map((n) => [n, n ? String(n) : 'tylko powtórki']), Number)),
      field('passPercent', 'Próg zaliczenia pakietu', 'Tyle słów z pakietu musi być w przegródce 5.',
        select('passPercent', [70, 80, 90, 95, 100].map((n) => [n, `${n}%`]), Number)),
      field('accent', 'Wymowa', null, select('accent', [['en-GB', 'brytyjska'], ['en-US', 'amerykańska']])),
      field('autoplay', 'Czytaj słowo po odpowiedzi', null,
        h('input', { type: 'checkbox', id: 'autoplay', checked: s.autoplay, onchange: (e) => set('autoplay', e.target.checked) }))),
    h('h2', {}, 'Kopia postępu'),
    h('p', {}, 'Postęp jest zapisany tylko w tej przeglądarce. Wyczyszczenie jej danych go usunie, więc co jakiś czas pobierz kopię.'),
    h('div', { className: 'actions' },
      h('button', { type: 'button', className: 'main', onclick: () => {
        const url = URL.createObjectURL(new Blob([JSON.stringify(state)], { type: 'application/json' }));
        h('a', { href: url, download: `leitnergo-${new Date().toLocaleDateString('sv')}.json` }).click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      } }, 'Pobierz kopię'),
      h('label', { className: 'button', htmlFor: 'restore' }, 'Wczytaj kopię'), file),
    h('h2', {}, 'Skąd są słowa'),
    h('p', {}, 'Kolejność: wordfreq. Tłumaczenia: WikDict na podstawie Wikisłownika, z ręcznymi poprawkami. Wymowa: ipa-dict. Baza słów na licencji CC BY-SA 4.0.'));
}

// --- start ---

function route() {
  const at = location.hash.slice(1) || 'pudelko';
  if (at !== 'nauka') session = null;
  for (const a of document.querySelectorAll('nav a')) {
    const on = a.hash === `#${at}` || (a.hash === '#pakiety' && at.startsWith('pakiet-'));
    if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  }
  document.body.classList.toggle('studying', at === 'nauka');
  scrollTo(0, 0);
  const pack = at.match(/^pakiet-(\d+)$/);
  if (at === 'nauka') return session ? nextCard() : location.replace('#pudelko');
  if (pack) return packView(Number(pack[1]));
  ({ pakiety: packsView, statystyki: statsView, ustawienia: settingsView }[at] ?? boxView)();
}

async function start() {
  try {
    const res = await fetch('data/words.json');
    if (!res.ok) throw new Error(res.status);
    words = (await res.json()).map(([en, pl, pos, ip, us, gloss, freq], rank) => ({ en, pl, base: pl, pos, ipa: ip, ipaUS: us, gloss, freq, rank }));
  } catch {
    show(h('p', {}, 'Nie udało się wczytać bazy słów. Uruchom aplikację plikiem „Uruchom LeitnerGO.cmd” i odśwież stronę.'));
    return;
  }
  byEn = new Map(words.map((w) => [w.en, w]));
  // Po przebudowie bazy słowo mogło z niej wypaść; jego fiszka nie może blokować powtórek.
  for (const k of Object.keys(state.cards)) if (!byEn.has(k)) delete state.cards[k];
  applyEdits();
  addEventListener('hashchange', route);
  onExternalChange(() => { state = load(); applyEdits(); if (!session) route(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !session && !document.querySelector('.edit')) route(); });
  route();
  navigator.storage?.persist?.();
  navigator.serviceWorker?.register('sw.js').catch(() => {});
}

start();
