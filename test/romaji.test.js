'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { romajiToKana, katakanaToHiragana, normalizeReading } = require('../src/romaji');

test('basic syllables', () => {
  assert.equal(romajiToKana('yama'), 'やま');
  assert.equal(romajiToKana('kawa'), 'かわ');
  assert.equal(romajiToKana('hi'), 'ひ');
  assert.equal(romajiToKana('gak'), 'がk'); // trailing consonant left untouched
});

test('special syllables shi / chi / tsu / ji / fu', () => {
  assert.equal(romajiToKana('nichi'), 'にち');
  assert.equal(romajiToKana('tsuki'), 'つき');
  assert.equal(romajiToKana('jitsu'), 'じつ');
  assert.equal(romajiToKana('fuji'), 'ふじ');
});

test('sokuon from doubled consonants', () => {
  assert.equal(romajiToKana('gakkou'), 'がっこう');
  assert.equal(romajiToKana('kitte'), 'きって');
  assert.equal(romajiToKana('issho'), 'いっしょ');
});

test('syllabic n', () => {
  assert.equal(romajiToKana('kanji'), 'かんじ');
  assert.equal(romajiToKana('sen'), 'せん');
  assert.equal(romajiToKana('shinbun'), 'しんぶん');
  assert.equal(romajiToKana('nani'), 'なに'); // n before vowel stays な行
});

test('yoon (contracted sounds)', () => {
  assert.equal(romajiToKana('kyou'), 'きょう');
  assert.equal(romajiToKana('ryu'), 'りゅ');
  assert.equal(romajiToKana('shashin'), 'しゃしん');
});

test('katakana to hiragana normalisation', () => {
  assert.equal(katakanaToHiragana('ニチ'), 'にち');
  assert.equal(katakanaToHiragana('ガク'), 'がく');
  assert.equal(normalizeReading('サン・セン'), 'さんせん');
  assert.equal(normalizeReading('ひ.く'), 'ひく');
});
