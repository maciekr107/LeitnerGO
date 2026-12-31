# LeitnerGO

Nauka angielskich słów metodą Leitnera, na Androida, iOS i do podglądu w przeglądarce. 10 000 najczęstszych słów w 20 pakietach po 500 i pudełko z pięcioma przegródkami, w którym widać, gdzie jest każda fiszka.

*English: a Leitner-box flashcard app that teaches Polish speakers the 10,000 most common English words. Built with Expo and React Native.*

<p>
  <img src="docs/zrzuty/pudelko.jpg" width="250" alt="Pudełko z pięcioma przegródkami i 35 fiszkami na dziś">
  <img src="docs/zrzuty/nauka.jpg" width="250" alt="Fiszka z polskim znaczeniem i polem na angielskie słowo">
  <img src="docs/zrzuty/pakiety.jpg" width="250" alt="Lista pakietów po 500 słów">
</p>

**[Pobierz na Androida (APK)](https://github.com/maciekr107/LeitnerGO/releases/latest)**: wersja testowa dla telefonów 64-bitowych, działa bez internetu i bez konta.

## Jak to działa

| Przegródka | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| Powtórka | codziennie | co 2 dni | co 4 dni | co tydzień | co 2 tygodnie |

Znana fiszka idzie o jedną przegródkę dalej, nieznana wraca do pierwszej. Po dobrej odpowiedzi w piątej słowo jest nauczone.

- **Porcja dopasowana do czasu.** Wybierasz, ile minut dziennie masz, a aplikacja dobiera do tego liczbę nowych słów. Powtórki mają pierwszeństwo.
- **Odpowiedź się wpisuje.** Po angielsku, po polsku albo ze słuchu. Synonim, brytyjska pisownia i brak polskich znaków nie są pomyłką.
- **Wymowa i zapis fonetyczny,** brytyjskie albo amerykańskie, także wolniej.
- **Przeskok pakietów.** Znasz już podstawy? 5 dobrych odpowiedzi na 5 otwiera dalszy pakiet.
- **Widżety na Androida.** Układasz słowo z liter prosto na ekranie głównym, a małe pudełko pokazuje, ile fiszek czeka.
- **Przypomnienia** do 4 razy dziennie, które milkną po skończonej nauce.
- **Postęp zostaje na urządzeniu.** Kopię w pliku zrobisz i wczytasz w Ustawieniach.

Aplikacja jest w fazie testów. W tłumaczeniach zdarzają się błędy; każde można poprawić w aplikacji.

## Technologia

Expo SDK 58, React Native, TypeScript, SQLite. Reguły nauki są w czystych funkcjach z testami (`src/lib`), a grafiki pudełka liczy własny renderer (`tools/pudelko`). Więcej: [specyfikacja](SPEC.md) i [decyzje](docs/DECYZJE.md).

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

Kod: [MIT](LICENSE). Baza słów (`src/data/words.json`): CC BY-SA 4.0, źródła w [ZRODLA.md](ZRODLA.md). Konfiguracja projektu pochodzi z [expo-local-first-starter](https://github.com/maciekr107/expo-local-first-starter) (MIT).
