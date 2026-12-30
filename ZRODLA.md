# Źródła bazy słów

| Dane | Źródło | Licencja |
|---|---|---|
| Kolejność i częstość | [wordfreq 3.1.1](https://github.com/rspeer/wordfreq) | dane CC BY-SA 4.0 |
| Tłumaczenia i definicje | [WikDict en-pl i pl-en](https://www.wikdict.com/), z Wikisłownika, wydanie z listopada 2026 | CC BY-SA |
| Wymowa IPA | [ipa-dict](https://github.com/open-dict-data/ipa-dict) | MIT |
| Formy podstawowe | [lemmatization-lists](https://github.com/michmech/lemmatization-lists) | ODbL |
| Krój pisma Familjen Grotesk | [Fontsource](https://fontsource.org/fonts/familjen-grotesk) | OFL (`app/fonts/LICENSE`) |

Zmiany: połączenie odmian w jedno hasło, usunięcie nazw własnych i wulgaryzmów, wybór tłumaczeń, ręczne poprawki z `tools/curated.txt`.

## Odtworzenie bazy

Pobierz do jednego folderu `en-pl.sqlite3` i `pl-en.sqlite3` (https://download.wikdict.com/dictionaries/sqlite/2/), `en_US.txt` i `en_UK.txt` (ipa-dict, `data/`) oraz `lemmatization-en.txt`, potem:

```powershell
pip install -r tools/requirements.txt
python tools/build_words.py <folder-z-danymi> --review przeglad.txt
```
