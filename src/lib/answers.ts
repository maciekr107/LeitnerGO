// Sprawdzanie wpisanej odpowiedzi. Czyste funkcje, bez ekranu.

export type Entry = { en: string; pl: string[]; ipa?: string };

const clean = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFC')
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[^\p{L}\p{N}' -]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/** Kilka odpowiedzi naraz („duży, wielki”) dzielimy i sprawdzamy każdą. */
const parts = (s: string) =>
  s
    .replace(/\([^)]*\)/g, ' ')
    .split(/[,;/]/)
    .map(clean)
    .filter(Boolean);

// --- angielski ---

const PAIRS =
  'center centre|theater theatre|meter metre|liter litre|fiber fibre|caliber calibre|somber sombre|' +
  'specter spectre|kilometer kilometre|defense defence|offense offence|license licence|pretense pretence|' +
  'practice practise|catalog catalogue|dialog dialogue|analog analogue|gray grey|tire tyre|mom mum|plow plough|' +
  'check cheque|program programme|pajamas pyjamas|skeptical sceptical|ok okay|airplane aeroplane|' +
  'aluminum aluminium|mold mould|draft draught|curb kerb|judgment judgement|aging ageing|artifact artefact|' +
  'toward towards|among amongst|while whilst|donut doughnut|ax axe|pediatric paediatric|cozy cosy|' +
  'whiskey whisky|disc disk|inquiry enquiry|math maths|jewelry jewellery|skillful skilful|fulfill fulfil|' +
  'enroll enrol|enrollment enrolment|traveler traveller|marvelous marvellous|counselor counsellor|woolen woollen|' +
  'fetus foetus|sulfur sulphur|encyclopedia encyclopaedia|a an|goodbye bye|television tv|advertisement advert|' +
  'photograph photo|fridge refrigerator|phone telephone|percent per-cent';

const ALSO = new Map<string, string[]>();
for (const pair of PAIRS.split('|')) {
  const [x, y] = pair.split(' ').map((w) => w.replace('-', ' '));
  ALSO.set(x, [...(ALSO.get(x) ?? []), y]);
  ALSO.set(y, [...(ALSO.get(y) ?? []), x]);
}
/** Te słowa mają zawsze „z”, więc wersja z „s” to błąd, a nie pisownia brytyjska. */
const ONLY_Z = /^(size|sized|sizing|resize|prize|seize|seized|capsize|downsize|oversized?)$/;
const OUR =
  /^(col|discol|fav|disfav|hon|dishon|lab|neighb|behavi|misbehavi|harb|hum|rum|flav|vap|od|arm|vig|sav|savi|endeav|parl|splend|ranc|tum)or(s|ed|ing|ful|less|able|ably|ite|ites|hood|hoods|ly|y|er|al)?$/;

/** Wszystkie poprawne zapisy słowa: baza trzyma pisownię amerykańską, uczeń może znać brytyjską. */
export function spellings(en: string): string[] {
  const word = clean(en);
  const out = [word, ...(ALSO.get(word) ?? [])];
  if (OUR.test(word)) out.push(word.replace(OUR, '$1our$2'));
  if (!ONLY_Z.test(word)) {
    const s = word.replace(/iz(e|ed|es|er|ing|ation|ations)$/, 'is$1').replace(/yz(e|ed|es|er|ing)$/, 'ys$1');
    if (s !== word) out.push(s);
  }
  return out;
}

/** „to make” i „a dog” to wciąż dobre odpowiedzi, ale samo „to” też jest słowem z bazy. */
const bare = (s: string) => s.replace(/^(to|the|a|an) (?=.)/, '');

export function checkEnglish(input: string, word: Entry): boolean {
  const ok = spellings(word.en);
  return parts(input).some((p) => ok.includes(p) || ok.includes(bare(p)));
}

// --- polski ---

/** Brak polskich znaków to nie błąd: na telefonie często się je pomija. */
const plain = (s: string) => clean(s).replace(/ł/g, 'l').normalize('NFD').replace(/\p{M}/gu, '');

export function checkPolish(input: string, word: Entry): boolean {
  const ok = word.pl.map(plain);
  return parts(input).some((p) => ok.includes(plain(p)));
}

// --- odpowiedzi, które nie są pomyłką, ale nie o to słowo chodzi ---

export type Nudge =
  | { kind: 'synonym'; typed: string }
  | { kind: 'homophone'; typed: string }
  | { kind: 'reflexive'; add: boolean };

const sound = (ipa = '') => ipa.replace(/[ˈˌ.\s]/g, '');

const indexes = new WeakMap<readonly Entry[], Map<string, Entry>>();
/** Słownik po zapisie. Powstaje przy pierwszej pomyłce i zostaje, bo baza ma 10 000 haseł. */
export function indexByEnglish(words: readonly Entry[]): Map<string, Entry> {
  let map = indexes.get(words);
  if (!map) {
    map = new Map();
    for (const w of words) for (const s of spellings(w.en)) if (!map.has(s)) map.set(s, w);
    indexes.set(words, map);
  }
  return map;
}

/** Zwraca podpowiedź zamiast pomyłki albo null, gdy odpowiedź jest po prostu zła. */
export function nudge(
  input: string,
  word: Entry,
  index: ReadonlyMap<string, Entry>,
  mode: 'pl-en' | 'listen' | 'en-pl',
): Nudge | null {
  if (mode === 'en-pl') {
    const ok = word.pl.map(plain);
    for (const p of parts(input).map(plain)) {
      if (ok.includes(`${p} sie`)) return { kind: 'reflexive', add: true };
      if (p.endsWith(' sie') && ok.includes(p.slice(0, -4))) return { kind: 'reflexive', add: false };
    }
    return null;
  }
  for (const p of parts(input)) {
    const other = index.get(p) ?? index.get(bare(p));
    if (!other || other.en === word.en) continue;
    if (mode === 'listen') {
      if (sound(word.ipa) && sound(other.ipa) === sound(word.ipa)) return { kind: 'homophone', typed: p };
    } else {
      const mine = new Set(word.pl.map(plain));
      if (other.pl.some((t) => mine.has(plain(t)))) return { kind: 'synonym', typed: p };
    }
  }
  return null;
}
