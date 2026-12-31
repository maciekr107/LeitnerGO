# Widżety na Androida

Wybrane pomysły, jeszcze niezrobione. Widżet działa tylko w aplikacji z APK, w Expo Go go nie będzie.

## 1. Wystająca fiszka (duży)

Z pudełka na ekranie głównym wystaje fiszka z polskim znaczeniem. Angielskie słowo układa się z liter, bo Android nie pozwala pisać w widżecie.

- Na fiszce są litery słowa i dwie zmyłki. Litery stuka się po kolei.
- Dobrze ułożona fiszka idzie do następnej przegródki. Po błędzie widać poprawne słowo, a fiszka wraca do przegródki 1. Potem wysuwa się następna.
- Pod fiszką są przegródki z liczbami, takie same jak w aplikacji.
- Propozycja: tylko fiszki z przegródek 1–3 i słowa do 7 liter (około 75% z pierwszych 3000). Wyższe przegródki sprawdza pisanie w aplikacji.
- Ryzyko: opóźnienie po stuknięciu litery. `react-native-android-widget` uruchamia przy każdym dotknięciu zadanie w tle. Najpierw próba na telefonie, w razie czego ta część natywnie w Kotlinie.

## 2. Żywe pudełko (mały)

Samo pudełko i napis „Czeka 12 fiszek” z prawdziwą liczbą na dziś. Przycisk „Zrób teraz” otwiera od razu naukę.

- Fiszek w pudełku ubywa w miarę nauki. Po skończonej porcji wieczko jest zamknięte, a napis brzmi „Zrobione na dziś”; przycisk znika.
- Do zrobienia: grafika zamkniętego pudełka, odświeżanie po nauce i o północy.
