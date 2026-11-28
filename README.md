# kanji-drill

An offline terminal trainer for Japanese elementary-school kanji — the
companion upgrade to kana-drill. Drill the MEXT Grade 1 and Grade 2 kanji by
**reading**, **meaning**, and **writing** (recognising the character), with
seeded, scriptable quiz sessions. Zero dependencies, runs anywhere Node.js
runs, no network needed.

## Installation

Requires Node.js 18 or newer. No packages to install:

```sh
git clone https://github.com/duyduc07b4-glitch/kanji-drill.git
cd kanji-drill
node bin/kanji-drill.js help
# or link it onto your PATH:
npm link
kanji-drill help
```

## Usage

### Quiz

```sh
kanji-drill quiz [--grade 1|2] [--mode read|meaning|write] [--count n] [--seed s]
```

| Mode      | You see…                        | You answer…                                  |
|-----------|---------------------------------|----------------------------------------------|
| `read`    | a kanji （海）                    | a reading, in kana or romaji (`うみ`, `umi`, `カイ`, `kai`) |
| `meaning` | a kanji （海）                    | its meaning, multiple choice A–D             |
| `write`   | readings + meaning ("sea")      | the kanji itself, multiple choice A–D        |

Omit `--grade` to drill Grades 1+2 together. `--seed` makes a session fully
reproducible: the same seed always deals the same questions in the same
order. Answers are read **one per line from stdin**, so a session works
interactively in a terminal and can also be piped or scripted:

```sh
printf 'umi\nkai\n' | kanji-drill quiz --grade 2 --mode read --count 2 --seed 7
```

At the end you get your score plus a review list of every kanji you missed,
with its readings and meaning.

Reading answers are forgiving: for kun'yomi both the stem （引 → ひ） and the
full form with okurigana （ひく） are accepted, and on'yomi may be typed in
katakana, hiragana, or romaji.

### Browse the data

```sh
kanji-drill list [--grade 1|2]   # table of characters, readings, meanings
kanji-drill info 海              # full details for one character
```

```
$ kanji-drill info 海
海
  Grade:   2
  On'yomi: カイ
  Kun'yomi: うみ
  Meaning: sea
  Example: 海 (うみ)
```

## Data

The character selection follows the official MEXT **学年別漢字配当表**
(grade-by-grade kanji assignment table from the Course of Study for
elementary schools, Ministry of Education, Culture, Sports, Science and
Technology — Japan):

- **Grade 1:** all 80 characters of the official Grade 1 list.
- **Grade 2:** 80 characters, taken in order from the official Grade 2 list
  (the full official Grade 2 list contains 160 characters; the remaining 80
  are planned for a later release).

Each character carries its principal on'yomi and kun'yomi, a short English
meaning, and one example word. The readings and meanings are a **summary
reference for study**, not an exhaustive dictionary entry: many kanji have
additional readings and senses not shown here.

## Tests

```sh
npm test
```

The suite verifies the dataset (80 + 80 characters, no duplicates, every
field filled, landmark entries such as 日 = ニチ・ジツ / ひ）, the
romaji→kana converter, seeded quiz determinism, multiple-choice integrity
(four unique options, exactly one correct), and full scripted quiz sessions
driven through stdin.

## Limitations

- Grades 1–2 only (160 characters); Grades 3–6 are not included yet, and
  Grade 2 is partial (80 of its 160 official characters).
- No stroke order or handwriting practice.
- No spaced repetition or saved progress — sessions are stateless; use
  `--seed` if you want to repeat a set.
- Romaji input accepts basic Hepburn-style syllables; it is an answer-entry
  convenience, not a full IME.

## License

MIT © Nguyen Duy Duc
