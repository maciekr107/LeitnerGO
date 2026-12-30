# LeitnerGO: specyfikacja

## Cel

Nauka angielskich słów metodą Leitnera, od najczęstszych do najrzadszych, na Androidzie i iOS.

## Wymagania

- React Native, jeden kod na Androida i iOS. Przeglądarka służy do podglądu.
- 10 000 słów w 20 pakietach po 500, według częstości. Następny pakiet otwiera się po zaliczeniu poprzedniego.
- Pudełko z pięcioma przegródkami widać tak, jakby stało na stole: ile fiszek jest w której i ile z nich na dziś.
- Odpowiedź się wpisuje. Każde słowo można odsłuchać, także wolniej, i zobaczyć jego zapis fonetyczny.
- Statystyki nauki. Aplikacja ma być naprawdę ładna.

## Metoda

| Przegródka | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| Powtórka | codziennie | co 2 dni | co 4 dni | co tydzień | co 2 tygodnie |

1. Każda nowa fiszka zaczyna w przegródce 1.
2. Znana za pierwszym pokazaniem danego dnia idzie **dokładnie o jedną** przegródkę dalej. Nic jej nie przeskakuje.
3. Nieznana wraca do przegródki 1 z każdej innej. Pytanie wraca w tej samej nauce, aż padnie dobra odpowiedź, ale to nie przesuwa fiszki. Sprawdzian jest jutro.
4. Po dobrej odpowiedzi w przegródce 5 słowo jest nauczone i wychodzi z pudełka.

Źródła: opis podany przez użytkownika, algorytm w niemieckiej Wikipedii ([Lernkartei](https://de.wikipedia.org/wiki/Lernkartei)), instrukcja [wb-web.de](https://wb-web.de/file/download/6bd3bbd4-e32a-7ed1-5b60-cd9710ab15d0/gq_bi_ha_lernkarteilernenohnezuvergessen_final_20151207.pdf). U Leitnera (1972) rytm wyznaczało zapełnienie przegródki, a nie kalendarz.

## Decyzje

1. **Bez skrótu do przegródki 5.** Wersja 0.1 miała przycisk „Znam, sprawdź mnie”, który przenosił słowo od razu do piątej. To było niezgodne z metodą.
2. **Dzienna porcja nowych: 20** (do zmiany 0–100). Nietknięte nowe z poprzednich dni wliczają się do porcji.
3. **Pakiet zaliczony:** 90% słów w przegródce 5 lub nauczonych (do zmiany 70–100%). Otwarty pakiet się nie zamyka.
4. **Nieznane nowe słowo to nie pomyłka** w statystykach.
5. **Nie są pomyłką:** synonim (large zamiast big), słowo o tym samym brzmieniu przy pisaniu ze słuchu, brak „się”, brak polskich znaków, pisownia brytyjska. „Zalicz mimo to” ratuje, gdy w bazie brakuje tłumaczenia.
6. **Baza słów:** odmiany to jedno hasło. Około 2500 tłumaczeń wpisano ręcznie; przejrzano wszystkie, których słownik nie potwierdzał w drugą stronę. Resztę wybiera skrypt i zdarzają się w niej błędy; w aplikacji można je poprawić.
7. **SQLite bez ORM-a:** synchroniczne API, z którego korzysta Drizzle, ma na webie limit 1 MB na wynik zapytania.
8. **Wymowa z głosów systemu:** działa bez sieci i kluczy.

## Wygląd

- Pudełko jest przedmiotem: sklejka brzozowa, lakierowane przegródki, papierowe fiszki, światło z lewej. Reszta ekranu jest spokojna: błękitny blat (w ciemnym motywie granatowy) i jeden kolor akcentu.
- Kolory przegródek idą od ciepłych (często) do chłodnych (rzadko): `PAINT` w `src/constants/theme.ts`. Niebieska kropka to fiszki na dziś.
- Krój: Gabarito; zapis fonetyczny krojem systemowym, bo Gabarito nie ma znaków IPA.
- Ruch: fiszka leci do swojej przegródki, a licznik rośnie, gdy wpadnie. Poza tym tylko reakcja na dotyk.
- Grafiki pudełka liczy własny renderer (`tools/pudelko`), śledzeniem promieni. Aplikacja składa je z tła i pięciu pasów; dla każdej przegródki jest 16 obrazów o różnej liczbie fiszek.

## Architektura

- `src/lib`: czyste reguły z testami: `leitner.ts` (przegródki, pakiety, dzienna porcja), `answers.ts` (sprawdzanie odpowiedzi), `box.ts` (geometria wspólna z rendererem), `backup.ts`.
- `src/store`: stan aplikacji i zapis do SQLite, tylko zmienione wiersze.
- `src/app`: ekrany (Expo Router). `src/components`: pudełko, fiszka, lot fiszki, listy.
- `tools`: budowa bazy słów i renderer grafik.

## Bezpieczeństwo

Dane tylko na urządzeniu, bez kont, sieci i sekretów. Wczytywana kopia jest sprawdzana pole po polu. Zapytania SQL z parametrami. `npm audit`: 3 zgłoszenia o średniej wadze w narzędziach deweloperskich Expo, nie trafiają do aplikacji.

## Otwarte

- Sprawdzenie na prawdziwym telefonie: klawiatura, pasek kart, dźwięk, płynność lotu fiszki.
- Publikacja w sklepach: identyfikatory aplikacji, EAS Build, polityka prywatności, `/security-review`.
