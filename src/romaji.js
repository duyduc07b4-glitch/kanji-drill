'use strict';

// Minimal romaji -> kana conversion (Hepburn-style), covering the basic
// syllables needed to answer reading questions, plus katakana -> hiragana
// normalisation for answer comparison.

const TABLE = {
  // 3-letter syllables first (matched greedily)
  kya: 'きゃ', kyu: 'きゅ', kyo: 'きょ',
  gya: 'ぎゃ', gyu: 'ぎゅ', gyo: 'ぎょ',
  sha: 'しゃ', shu: 'しゅ', sho: 'しょ',
  ja: 'じゃ', ju: 'じゅ', jo: 'じょ',
  jya: 'じゃ', jyu: 'じゅ', jyo: 'じょ',
  cha: 'ちゃ', chu: 'ちゅ', cho: 'ちょ',
  tya: 'ちゃ', tyu: 'ちゅ', tyo: 'ちょ',
  nya: 'にゃ', nyu: 'にゅ', nyo: 'にょ',
  hya: 'ひゃ', hyu: 'ひゅ', hyo: 'ひょ',
  bya: 'びゃ', byu: 'びゅ', byo: 'びょ',
  pya: 'ぴゃ', pyu: 'ぴゅ', pyo: 'ぴょ',
  mya: 'みゃ', myu: 'みゅ', myo: 'みょ',
  rya: 'りゃ', ryu: 'りゅ', ryo: 'りょ',
  shi: 'し', chi: 'ち', tsu: 'つ',
  // 2-letter syllables
  ka: 'か', ki: 'き', ku: 'く', ke: 'け', ko: 'こ',
  ga: 'が', gi: 'ぎ', gu: 'ぐ', ge: 'げ', go: 'ご',
  sa: 'さ', su: 'す', se: 'せ', so: 'そ',
  za: 'ざ', ji: 'じ', zu: 'ず', ze: 'ぜ', zo: 'ぞ',
  ta: 'た', te: 'て', to: 'と',
  da: 'だ', di: 'ぢ', du: 'づ', de: 'で', do: 'ど',
  na: 'な', ni: 'に', nu: 'ぬ', ne: 'ね', no: 'の',
  ha: 'は', hi: 'ひ', fu: 'ふ', he: 'へ', ho: 'ほ',
  ba: 'ば', bi: 'び', bu: 'ぶ', be: 'べ', bo: 'ぼ',
  pa: 'ぱ', pi: 'ぴ', pu: 'ぷ', pe: 'ぺ', po: 'ぽ',
  ma: 'ま', mi: 'み', mu: 'む', me: 'め', mo: 'も',
  ya: 'や', yu: 'ゆ', yo: 'よ',
  ra: 'ら', ri: 'り', ru: 'る', re: 'れ', ro: 'ろ',
  wa: 'わ', wo: 'を',
  // 1-letter
  a: 'あ', i: 'い', u: 'う', e: 'え', o: 'お',
};

function romajiToKana(input) {
  const s = String(input).toLowerCase().replace(/[\s'\-]/g, '');
  let out = '';
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    // sokuon: doubled consonant (other than n) -> っ
    if (
      i + 1 < s.length &&
      c === s[i + 1] &&
      !'aiueon'.includes(c)
    ) {
      out += 'っ';
      i += 1;
      continue;
    }
    // syllabic n: at end, or before a consonant other than y
    if (c === 'n') {
      const next = s[i + 1];
      if (next === undefined || (!'aiueoy'.includes(next))) {
        out += 'ん';
        i += 1;
        continue;
      }
    }
    let matched = false;
    for (const len of [3, 2, 1]) {
      const chunk = s.substr(i, len);
      if (Object.prototype.hasOwnProperty.call(TABLE, chunk)) {
        out += TABLE[chunk];
        i += len;
        matched = true;
        break;
      }
    }
    if (!matched) {
      out += c; // leave unknown characters untouched
      i += 1;
    }
  }
  return out;
}

// Convert katakana to hiragana so on'yomi (stored as katakana) and
// kun'yomi / user answers (hiragana) can be compared directly.
function katakanaToHiragana(s) {
  return String(s).replace(/[ァ-ヶ]/g, (ch) =>
    String.fromCharCode(ch.charCodeAt(0) - 0x60)
  );
}

// Normalise a reading or an answer for comparison: hiragana only,
// no separators, no whitespace.
function normalizeReading(s) {
  return katakanaToHiragana(String(s))
    .replace(/[・.\s\-]/g, '')
    .trim();
}

module.exports = { romajiToKana, katakanaToHiragana, normalizeReading };
