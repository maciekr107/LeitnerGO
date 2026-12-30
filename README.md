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

Postęp zapisuje się na urządzeniu, w lokalnej bazie. Po zalogowaniu (nieobowiązkowym) także na koncie, więc wraca na innym telefonie. Kopię w pliku zrobisz i wczytasz w Ustawieniach. Co ustawić, żeby działało logowanie: [docs/KONTA.md](docs/KONTA.md).

## Licencje

Baza słów (`src/data/words.json`): CC BY-SA 4.0, źródła w [ZRODLA.md](ZRODLA.md). Konfiguracja projektu pochodzi z [expo-local-first-starter](https://github.com/maciekr107/expo-local-first-starter) (MIT).
