# LeitnerGO

- Uruchomienie: `npm start`, http://localhost:5180
- Logika: `app/js/leitner.js`. Ekrany: `app/js/app.js`. Wygląd: `app/style.css`.
- `app/data/words.json` jest generowany. Tłumaczenia poprawiaj w `tools/curated.txt` i buduj bazę według `ZRODLA.md`.
- Postęp użytkownika jest kluczowany słowem: usunięcie słowa z bazy kasuje jego fiszkę.
- Nowy plik w `app/` dopisz do `FILES` w `app/sw.js`.

## Sprawdzanie zmian

- Jeden plik i pełny zestaw: `node --test test/leitner.test.js` / `npm test`
- Build: brak. CI: brak.

## Publikacja

Jeszcze nieopublikowane. Wystarczy hosting statyczny folderu `app/`; przed publikacją `/security-review`.
