# LeitnerGO

Expo SDK 58, React Native, TypeScript. Zasady Expo dla agentów: `AGENTS.md`. Metoda i wygląd: `SPEC.md`, decyzje: `docs/DECYZJE.md`.

- Uruchomienie: `npm start`, potem `w` (przeglądarka) albo kod QR (Expo Go).
- Reguły przegródek są tylko w `src/lib/leitner.ts`. Fiszka zmienia przegródkę wyłącznie przez `review()`.
- Nowe pole w `State` dopisz w pięciu miejscach: `emptyState`, `META` w `db.ts`, `parseBackup`, `mergeStates` i test kopii.
- Konta i postęp w sieci (Supabase) są wyłączone: pusty adres w `src/constants/backend.ts`, baza w `supabase/migrations`, włączanie w `docs/KONTA.md`. Inny serwer do testów: `EXPO_PUBLIC_SUPABASE_URL` i `EXPO_PUBLIC_SUPABASE_KEY`.
- `src/data/words.json` jest generowany. Tłumaczenia poprawiaj w `tools/curated.txt` i buduj bazę według `ZRODLA.md`.
- `assets/box`, `src/constants/box-images.ts` i ikony są generowane:
  1. `node tools/pudelko/serwer.mjs <folder>` i otwórz http://localhost:5199 (potrzebna karta graficzna),
  2. w konsoli `wszystko()` (około 10 minut) albo tylko wybrane: `wszystko(0, lista().filter((x) => x[0].startsWith('paczka')))`,
  3. `python tools/pudelko/grafiki.py <folder>`, potem `python tools/pudelko/ikony.py` (Pillow, numpy).
- Kolory przegródek i geometria są w dwóch miejscach: `PAINT` w `theme.ts` i `render.js`; stałe z `box.ts` powtarza `ikony.py`.
- Widżety na Androida: `docs/WIDZETY.md`. Sprawdza się je tylko w APK; na emulator: `tools/apk.ps1 -Procesory x86_64`.
- APK bez komputera: `tools/apk.ps1` (wynik `dist/LeitnerGO.apk`, podpis testowy). Katalog `android/` jest generowany, nie poprawiaj go ręcznie.
- Nowe pakiety: `npx expo install <pakiet>`. Muszą działać w Expo Go.

## Sprawdzanie zmian

- Jeden plik: `node --test src/lib/leitner.test.ts`. Wszystkie testy: `npm test`.
- Przed commitem: `npm test`, `npm run typecheck`, `npm run lint`.
- Po zmianie zależności: `npm run doctor` i `npx expo export --platform android`.
- CI: brak.

## Publikacja

Publiczne repo: https://github.com/maciekr107/LeitnerGO. Commity z adresem noreply GitHuba (ustawiony w lokalnym `git config`). Nowa wersja: podnieś `version` i `android.versionCode` w `app.json`, `tools/apk.ps1`, potem `gh release create vX.Y.Z dist/LeitnerGO.apk`. Przed sklepami jeszcze raz `/security-review`.
