import type { SQLiteDatabase } from 'expo-sqlite';
import {
  createContext, type PropsWithChildren, use, useCallback, useEffect, useMemo, useRef, useState,
} from 'react';
import { AppState } from 'react-native';

import {
  answer as answerCard, dayNumber, dealNew, dropUnknown, type Settings, type State, unlockedPack,
} from '@/lib/leitner';
import { withEdits, type Word, WORDS } from '@/lib/words';
import { loadState, openDb, saveChanges } from '@/store/db';

type App = {
  state: State;
  today: number;
  words: Word[];
  /** Prawda, gdy ostatni zapis się nie udał. */
  saveFailed: boolean;
  /** Pierwsza dzisiejsza odpowiedź na fiszkę; przenosi ją między przegródkami. */
  answer: (en: string, known: boolean) => void;
  /** Uczeń ma rację: liczy odpowiedź jako dobrą, od stanu sprzed pomyłki. */
  acceptAnyway: (before: State, en: string) => void;
  changeSettings: (patch: Partial<Settings>) => void;
  editWord: (en: string, pl: string[] | null) => void;
  restore: (next: State) => void;
};

const Context = createContext<App | null>(null);

export function useApp(): App {
  const app = use(Context);
  if (!app) throw new Error('useApp działa tylko wewnątrz AppProvider');
  return app;
}

type Props = PropsWithChildren<{ onReady: () => void; failure: (message: string) => React.ReactNode }>;

export function AppProvider({ children, onReady, failure }: Props) {
  const [state, setState] = useState<State | null>(null);
  const [today, setToday] = useState(() => dayNumber());
  const [error, setError] = useState<string | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);
  const db = useRef<SQLiteDatabase | null>(null);
  // Najnowszy stan poza Reactem: szybkie odpowiedzi jedna po drugiej nie nadpisują się nawzajem.
  const latest = useRef<State | null>(null);
  const saving = useRef<Promise<void>>(Promise.resolve());

  const commit = useCallback((change: (s: State) => State) => {
    const prev = latest.current;
    if (!prev) return;
    const next = change(prev);
    if (next === prev) return;
    latest.current = next;
    setState(next);
    saving.current = saving.current
      .then(() => saveChanges(db.current!, prev, next))
      .then(() => setSaveFailed(false), () => setSaveFailed(true));
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        db.current = await openDb();
        const loaded = await loadState(db.current);
        if (!active) return;
        latest.current = loaded;
        setState(loaded);
        commit((s) => dealNew(WORDS, dropUnknown(WORDS, s), dayNumber()));
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : String(e));
      } finally {
        if (active) onReady();
      }
    })();
    return () => {
      active = false;
    };
  }, [commit, onReady]);

  // Nowy dzień: po północy i po powrocie do aplikacji dochodzi świeża porcja.
  useEffect(() => {
    const refresh = () => {
      const now = dayNumber();
      setToday(now);
      commit((s) => dealNew(WORDS, s, now));
    };
    const midnight = new Date();
    midnight.setHours(24, 0, 1, 0);
    const timer = setTimeout(refresh, midnight.getTime() - Date.now());
    const sub = AppState.addEventListener('change', (s) => s === 'active' && refresh());
    return () => {
      clearTimeout(timer);
      sub.remove();
    };
  }, [commit, today]);

  const actions = useMemo(
    () => ({
      answer: (en: string, known: boolean) =>
        commit((s) => answerCard(WORDS, s, en, known, dayNumber())),
      acceptAnyway: (before: State, en: string) =>
        commit((s) => ({ ...answerCard(WORDS, before, en, true, dayNumber()), settings: s.settings })),
      changeSettings: (patch: Partial<Settings>) =>
        commit((s) => {
          const next = { ...s, settings: { ...s.settings, ...patch } };
          return dealNew(WORDS, { ...next, unlocked: unlockedPack(WORDS, next) }, dayNumber());
        }),
      editWord: (en: string, pl: string[] | null) =>
        commit((s) => {
          const edits = { ...s.edits };
          if (pl) edits[en] = pl;
          else delete edits[en];
          return { ...s, edits };
        }),
      restore: (next: State) => commit(() => dealNew(WORDS, dropUnknown(WORDS, next), dayNumber())),
    }),
    [commit],
  );

  const edits = state?.edits;
  const words = useMemo(() => withEdits(edits ?? {}), [edits]);

  if (error) return failure(error);
  if (!state) return null;
  return <Context value={{ state, today, words, saveFailed, ...actions }}>{children}</Context>;
}
