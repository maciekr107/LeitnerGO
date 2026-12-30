"""Buduje app/data/words.json: 10 000 najczęstszych angielskich słów z polskim tłumaczeniem.

Użycie: python tools/build_words.py <folder-z-danymi> [--review plik.txt]
Źródła i licencje: patrz ZRODLA.md.
"""
import argparse
import json
import re
import sqlite3
from collections import Counter, defaultdict
from pathlib import Path

from wordfreq import iter_wordlist, word_frequency, zipf_frequency

ROOT = Path(__file__).resolve().parent.parent
TARGET = 10_000
CANDIDATES = 90_000
MAX_SENSES = 4
POS = {
    "Noun": "rzeczownik", "Verb": "czasownik", "Adjective": "przymiotnik",
    "Adverb": "przysłówek", "Preposition": "przyimek", "Conjunction": "spójnik",
    "Pronoun": "zaimek", "Determiner": "określnik", "Interjection": "wykrzyknik",
    "Numeral": "liczebnik", "Number": "liczebnik", "Article": "przedimek",
}


def load_curated():
    override, exclude, keep, merge, capitalize = {}, set(), set(), {}, {}
    for line in (ROOT / "tools/curated.txt").read_text("utf8").splitlines():
        line = line.strip()
        if not line or line[0] == "#":
            continue
        if line[0] == "-":
            exclude.add(line[1:])
        elif line[0] == "+":
            keep.add(line[1:])
        elif line[0] == "^":
            capitalize[line[1:].lower()] = line[1:]
        elif ">" in line:
            form, lemma = line.split(">")
            merge[form.strip()] = lemma.strip()
        else:
            word, tr = line.split("=")
            if word.strip() in override:
                raise ValueError(f"powtórzone: {word}")
            override[word.strip()] = [t.strip() for t in tr.split(" / ")]
    return override, exclude, keep, merge, capitalize


def polish_weight(t, word, back):
    """Rzadkie polskie słowa (gędźba) spadają, potwierdzone w drugą stronę rosną."""
    z = min(zipf_frequency(x, "pl") for x in re.findall(r"[^\W\d_]+", t) or [""])
    w = 0.15 if z < 1.5 else 0.4 if z < 2.3 else 0.8 if z < 3 else 1
    return w * (2 if word in back.get(t.lower(), ()) else 1)


def load_back(path):
    out = defaultdict(set)
    for w, tl in sqlite3.connect(path).execute("select written_rep, trans_list from translation"):
        out[w.lower()].update(x.lower() for x in tl.split(" | "))
    return out


def load_ipa(path):
    out = {}
    for line in path.read_text("utf8").splitlines():
        word, _, ipa = line.partition("\t")
        out.setdefault(word.lower(), ipa.split(",")[0].strip().strip("/"))
    return out


def load_lemmas(path):
    out = defaultdict(list)
    for line in path.read_text("utf-8-sig").splitlines():
        lemma, _, form = line.partition("\t")
        if lemma.isalpha() and form.isalpha() and lemma != form:
            out[form.lower()].append(lemma.lower())
    return out


def load_dictionary(path, back):
    """słowo -> część mowy -> {tłumaczenie: waga}, oraz definicja dla pary słowo-tłumaczenie."""
    trans = defaultdict(lambda: defaultdict(Counter))
    gloss, proper = {}, set()
    rows = sqlite3.connect(path).execute(
        "select lexentry, sense, written_rep, trans_list, score from translation"
        " order by score desc")
    for lex, sense, word, tlist, score in rows:
        pos = (lex or "").split("__")[1] if lex else ""
        if pos == "ProperNoun" or (word[:1].isupper() and word != "I"):
            proper.add(word.lower())
            continue
        if not re.fullmatch(r"[a-z]+|I", word):
            continue
        key = word.lower()
        for i, t in enumerate(tlist.split(" | ")):
            t = re.sub(r"\s*\([^)]*\)|\s*\[[^\]]*\]", "", t).strip(" ,;")
            if not t or len(t) > 32 or t.count(" ") > 3 or re.search(r"[^\w\s\-]|\d", t):
                continue
            # kolejne odpowiedniki w tym samym znaczeniu ważą mniej
            trans[key][pos][t] += float(score) / (1 + i) * polish_weight(t, key, back)
            if sense:
                gloss.setdefault((key, t), sense)
    return trans, gloss, proper


def pick(by_pos):
    """Najmocniejsze tłumaczenia; druga część mowy wchodzi, gdy jest dość ważna."""
    totals = {p: max(c.values()) for p, c in by_pos.items() if c}
    if not totals:
        return None
    named = {p: v for p, v in totals.items() if p in POS} or totals
    order = sorted(named, key=named.get, reverse=True)
    best = named[order[0]]
    out = []
    for n, p in enumerate(order[:3]):
        if n and named[p] < best * 0.45:
            break
        top = by_pos[p].most_common(3 if n == 0 else 2)
        out += [t for t, v in top if v >= top[0][1] * 0.25 and t not in out]
    return order[0], out[:MAX_SENSES]


def tidy(word, tr, back):
    """Zostawia dodatkowe znaczenia tylko wtedy, gdy słownik polsko-angielski je potwierdza."""
    def same(t):  # „trap” to po polsku co innego, ale „problem” to po prostu problem
        return t.lower() == word and zipf_frequency(t, "pl") < 3.8

    sure = [t for t in tr if word in back.get(t.lower(), ()) and not same(t)]
    if not sure:
        return tr[:2]
    rest = [t for t in tr if t not in sure and t.lower() != word and zipf_frequency(t, "pl") >= 3.6]
    return (sure + rest)[:3]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("data", type=Path)
    ap.add_argument("--review", type=Path)
    args = ap.parse_args()
    override, exclude, keep, merge, capitalize = load_curated()
    back = load_back(args.data / "pl-en.sqlite3")
    trans, gloss, proper = load_dictionary(args.data / "en-pl.sqlite3", back)
    lemmas = load_lemmas(args.data / "lemmatization-en.txt")
    us, uk = load_ipa(args.data / "en_US.txt"), load_ipa(args.data / "en_UK.txt")

    def known(w):
        return w in override or w in trans

    def headword(w):
        """Sprowadza odmianę (went, children) do formy słownikowej."""
        if w in merge:
            return merge[w]
        if w in keep or w in override:
            return w
        options = [l for l in lemmas.get(w, []) if known(l) and l not in exclude]
        if options:
            own = max((max(trans[w][p].values()) for p in
                       ("Adjective", "Adverb", "Noun", "Preposition", "Conjunction")
                       if w in trans and trans[w].get(p)), default=0)
            if own < 100 or w.endswith("s"):
                return max(options, key=lambda l: word_frequency(l, "en"))
        return w if known(w) else None

    freq = Counter()
    for n, w in enumerate(iter_wordlist("en")):
        if n >= CANDIDATES:
            break
        if not re.fullmatch(r"[a-z]{2,}|a|i", w):
            continue
        h = headword(w)
        h = merge.get(h, h)
        if h and h not in exclude:
            freq[h] += word_frequency(w, "en")

    words = []
    for w, f in freq.most_common():
        if w in override:
            # część mowy bierzemy tylko wtedy, gdy słownik zna pierwsze tłumaczenie
            tr = override[w]
            by = {p: c[tr[0]] for p, c in trans.get(w, {}).items() if tr[0] in c}
            pos = max(by, key=by.get) if by else None
        else:
            # nazwa własna, która małą literą prawie nie występuje w słowniku
            got = pick(trans[w])
            if not got:
                continue
            pos, tr = got
            tr = tidy(w, tr, back)
            if w in proper and w not in keep and max(trans[w][pos].values()) < 60:
                continue
        words.append({
            "w": capitalize.get(w, w), "t": tr, "p": POS.get(pos, ""),
            "i": uk.get(w) or us.get(w, ""), "u": us.get(w, ""),
            "g": (gloss.get((w, tr[0])) or "")[:110], "f": round(f * 1e6, 2),
        })
        if len(words) == TARGET:
            break
    assert len(words) == TARGET, len(words)
    rows = [[x["w"], x["t"], x["p"], x["i"], x["u"] if x["u"] != x["i"] else "",
             x["g"], x["f"]] for x in words]
    body = ",\n".join(json.dumps(r, ensure_ascii=False, separators=(",", ":")) for r in rows)
    (ROOT / "src/data/words.json").write_text(f"[\n{body}\n]\n", "utf8", newline="\n")
    print(len(rows), "słów; bez wymowy:", sum(not r[3] for r in rows),
          "; ostatnie:", rows[-1][0], rows[-1][6])
    if args.review:
        # Do ręcznego przeglądu: słowa, których pierwszego tłumaczenia nic nie potwierdza.
        doubtful = [r for r in rows if r[0].lower() not in override
                    and not (r[0].lower() in back.get(r[1][0].lower(), ()) and zipf_frequency(r[1][0], "pl") >= 2.6)]
        args.review.write_text("\n".join(f"{r[0]}={'/'.join(r[1])}" for r in doubtful), "utf8")
        print("do przeglądu:", len(doubtful))


if __name__ == "__main__":
    main()
