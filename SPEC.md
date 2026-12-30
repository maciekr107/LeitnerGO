# LeitnerGO: specyfikacja

## Cel

Nauka angielskich słów metodą Leitnera, od najczęstszych do najrzadszych.

## Wymagania

- 10 000 słów w 20 pakietach po 500, według częstości. Kolejny pakiet otwiera się po zaliczeniu poprzedniego.
- Pięć przegródek. Dobra odpowiedź przenosi fiszkę dalej, pomyłka zawsze cofa ją do 1.
- Odpowiedź się wpisuje. Każde słowo można odsłuchać, także wolniej, i zobaczyć jego zapis fonetyczny.
- Statystyki nauki.

## Decyzje

1. **Przerwy: 1, 2, 4, 8, 14 dni.** W przegródce 5 przerwa się podwaja (28, 56… do 180), bo przy stałych 14 dniach 10 000 słów dawałoby ponad 700 powtórek dziennie.
2. **Nowe słowa dziennie: domyślnie 20.** Metoda wrzuca wszystkie nowe do przegródki 1, ale 500 naraz to 500 pytań dziennie.
3. **Zaliczenie pakietu: 90% słów w przegródce 5** (do zmiany 70–100%). Przy 100% jedno trudne słowo blokowałoby resztę. Otwarty pakiet się nie zamyka.
4. **„Znam, sprawdź mnie”.** Znane słowo wpisane dobrze za pierwszym razem idzie od razu do przegródki 5 i nie zużywa limitu.
5. **Pomyłka wraca w tej samej sesji** po 4 fiszkach, dla utrwalenia. Nie zmienia to przegródki.
6. **Synonim nie jest pomyłką** (large zamiast big): aplikacja podaje pierwszą literę i pyta dalej. „Zalicz mimo to” działa, gdy brakuje tłumaczenia w bazie.
7. **Odmiany to jedno hasło** (went, going → go), a ich częstości się sumują.
8. **Tłumaczenia:** około 750 słów, głównie z pierwszych 4000 miejsc, poprawiono ręcznie. Reszta jest wybrana automatycznie ze słownika i może mieć błędy; w aplikacji można je poprawić.
9. **Bez bibliotek, konta i serwera.** Statyczna strona, dane w `localStorage`, kopia w pliku JSON. Wymowa z głosów systemowych.

## Architektura

- `app/js/leitner.js`: reguły, sprawdzanie odpowiedzi, walidacja kopii (czyste funkcje, testy).
- `app/js/store.js` zapis, `speech.js` wymowa, `app.js` ekrany, `app/sw.js` praca bez sieci.
- `tools/build_words.py` buduje `app/data/words.json`; `tools/serve.js` serwuje `app/` tylko na 127.0.0.1.

## Bezpieczeństwo

CSP bez zewnętrznych adresów, teksty wstawiane przez `textContent`, wczytywana kopia jest walidowana, brak sekretów.
