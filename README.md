# LeitnerGO

Aplikacja na Androida i iOS (React Native, Expo SDK 58) do nauki angielskich słów metodą Leitnera: 10 000 najczęstszych słów w 20 pakietach po 500 i narysowane pudełko z pięcioma przegródkami.

## Uruchomienie

Potrzebny jest Node.js 20 lub nowszy.

```powershell
npm ci
npm start
```

- **Telefon:** zainstaluj Expo Go (ze sklepu, w wersji z obsługą SDK 58) i zeskanuj kod QR z terminala. Telefon i komputer muszą być w tej samej sieci.
- **Komputer:** naciśnij `w` albo kliknij dwukrotnie `Uruchom LeitnerGO.cmd`. Do słuchania słów użyj Edge albo Chrome, bo mają angielskie głosy.

Postęp zapisuje się na urządzeniu, w lokalnej bazie. Kopię w pliku zrobisz i wczytasz w Ustawieniach. Logowanie jest wyłączone; jak je włączyć: [docs/KONTA.md](docs/KONTA.md).

## Aplikacja na telefon bez komputera

```powershell
powershell -ExecutionPolicy Bypass -File tools\apk.ps1
```

Powstaje `dist/LeitnerGO.apk` dla telefonów z Androidem 64-bitowym (arm64). Prześlij plik na telefon, otwórz go i zezwól na instalację. Nową wersję instaluje się na starą, postęp zostaje.

Potrzebne są JDK 17 w `~\Android\jdk-17` oraz w `~\Android\sdk`: platforma 37.0, build-tools 37.0.0, NDK 27.1.12297006 (CMake dociąga się sam). Budowa idzie w kopii projektu `C:\lg`, bo kompilator nie radzi sobie z długimi ścieżkami. Plik jest podpisany kluczem testowym, więc nadaje się do własnego użytku, a nie do sklepu.

## Licencje

Baza słów (`src/data/words.json`): CC BY-SA 4.0, źródła w [ZRODLA.md](ZRODLA.md). Konfiguracja projektu pochodzi z [expo-local-first-starter](https://github.com/maciekr107/expo-local-first-starter) (MIT).
