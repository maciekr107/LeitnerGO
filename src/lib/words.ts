import type { Entry } from './answers';
import type { Accent } from './leitner';

type Row = [string, string[], string, string, string, string, number];

export type Word = Entry & {
  /** Tłumaczenia z bazy, bez poprawek użytkownika. */
  base: string[];
  pos: string;
  ipa: string;
  ipaUS: string;
  /** Krótkie objaśnienie po angielsku. */
  gloss: string;
  /** Ile razy słowo pada w milionie słów tekstu. */
  freq: number;
  /** Miejsce na liście częstości, od 0. */
  rank: number;
};

// require zamiast import: TypeScript nie musi wtedy wyprowadzać typu z 10 000 wierszy.
const rows: Row[] = require('../data/words.json');

export const WORDS: Word[] = rows.map(([en, pl, pos, ipa, ipaUS, gloss, freq], rank) => ({
  en, pl, base: pl, pos, ipa, ipaUS, gloss, freq, rank,
}));

export function withEdits(edits: Record<string, string[]>): Word[] {
  if (!Object.keys(edits).length) return WORDS;
  return WORDS.map((w) => (edits[w.en] ? { ...w, pl: edits[w.en] } : w));
}

export const ipaOf = (w: Word, accent: Accent) => (accent === 'en-US' && w.ipaUS ? w.ipaUS : w.ipa);
