'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { KANJI, byGrade, find } = require('../src/data');

test('dataset has exactly 80 grade-1 and 80 grade-2 kanji (160 total)', () => {
  assert.equal(byGrade(1).length, 80);
  assert.equal(byGrade(2).length, 80);
  assert.equal(KANJI.length, 160);
});

test('no duplicate characters', () => {
  const chars = KANJI.map((k) => k.char);
  assert.equal(new Set(chars).size, chars.length);
});

test('every entry has all fields filled in', () => {
  for (const k of KANJI) {
    assert.equal(typeof k.char, 'string');
    assert.equal(k.char.length, 1, `char must be a single character: ${k.char}`);
    assert.ok(k.grade === 1 || k.grade === 2);
    assert.ok(Array.isArray(k.on) && Array.isArray(k.kun));
    assert.ok(
      k.on.length + k.kun.length > 0,
      `${k.char} must have at least one reading`
    );
    for (const r of [...k.on, ...k.kun]) {
      assert.ok(r.trim().length > 0, `${k.char} has an empty reading`);
    }
    assert.ok(k.meaning && k.meaning.trim().length > 0, `${k.char} missing meaning`);
    assert.ok(k.example.word.trim().length > 0, `${k.char} missing example word`);
    assert.ok(k.example.reading.trim().length > 0, `${k.char} missing example reading`);
    assert.ok(
      k.example.word.includes(k.char),
      `${k.char}: example word ${k.example.word} should contain the kanji`
    );
  }
});

test('on readings are katakana, kun readings are hiragana', () => {
  for (const k of KANJI) {
    for (const r of k.on) assert.match(r, /^[ァ-ヶー]+$/, `${k.char} on: ${r}`);
    for (const r of k.kun) assert.match(r, /^[ぁ-ん.]+$/, `${k.char} kun: ${r}`);
  }
});

test('landmark entries are correct', () => {
  const nichi = find('日');
  assert.deepEqual(nichi.on, ['ニチ', 'ジツ']);
  assert.ok(nichi.kun.includes('ひ'));

  const yama = find('山');
  assert.ok(yama.on.includes('サン'));
  assert.ok(yama.on.includes('セン'));
  assert.deepEqual(yama.kun, ['やま']);

  const kawa = find('川');
  assert.deepEqual(kawa.on, ['セン']);
  assert.deepEqual(kawa.kun, ['かわ']);

  const gaku = find('学');
  assert.ok(gaku.on.includes('ガク'));

  const kou = find('校');
  assert.deepEqual(kou.on, ['コウ']);
});

test('grade membership landmarks', () => {
  assert.equal(find('一').grade, 1);
  assert.equal(find('六').grade, 1);
  assert.equal(find('海').grade, 2);
  assert.equal(find('少').grade, 2);
  assert.equal(find('場'), null); // grade 2 #81 — outside the shipped set
});
