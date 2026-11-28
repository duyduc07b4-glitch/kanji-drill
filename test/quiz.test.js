'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  generateQuestions,
  checkAnswer,
  acceptedReadings,
} = require('../src/quiz');
const { find } = require('../src/data');

function simplify(qs) {
  return qs.map((q) => ({
    mode: q.mode,
    char: q.entry.char,
    choices: q.choices || null,
    correctIndex: q.correctIndex ?? null,
  }));
}

test('same seed produces the identical quiz (all modes)', () => {
  for (const mode of ['read', 'meaning', 'write']) {
    const a = generateQuestions({ grade: 1, mode, count: 8, seed: 42 });
    const b = generateQuestions({ grade: 1, mode, count: 8, seed: 42 });
    assert.deepEqual(simplify(a), simplify(b));
  }
});

test('different seeds produce different quizzes', () => {
  const a = generateQuestions({ grade: null, mode: 'meaning', count: 10, seed: 1 });
  const b = generateQuestions({ grade: null, mode: 'meaning', count: 10, seed: 2 });
  assert.notDeepEqual(simplify(a), simplify(b));
});

test('question count is honoured and capped at pool size', () => {
  assert.equal(generateQuestions({ grade: 2, mode: 'read', count: 5, seed: 7 }).length, 5);
  assert.equal(generateQuestions({ grade: 2, mode: 'read', count: 999, seed: 7 }).length, 80);
});

test('multiple choice integrity: 4 unique choices, exactly one correct', () => {
  for (const mode of ['meaning', 'write']) {
    const qs = generateQuestions({ grade: null, mode, count: 40, seed: 99 });
    for (const q of qs) {
      assert.equal(q.choices.length, 4);
      assert.equal(new Set(q.choices).size, 4, `duplicate choices for ${q.entry.char}`);
      const target = mode === 'meaning' ? q.entry.meaning : q.entry.char;
      assert.equal(q.choices[q.correctIndex], target);
      assert.equal(
        q.choices.filter((c) => c === target).length,
        1,
        `exactly one correct choice for ${q.entry.char}`
      );
    }
  }
});

test('multiple choice grading accepts letter, number and exact text', () => {
  const [q] = generateQuestions({ grade: 1, mode: 'meaning', count: 1, seed: 5 });
  const letter = 'ABCD'[q.correctIndex];
  assert.ok(checkAnswer(q, letter));
  assert.ok(checkAnswer(q, letter.toLowerCase()));
  assert.ok(checkAnswer(q, String(q.correctIndex + 1)));
  assert.ok(checkAnswer(q, q.choices[q.correctIndex]));
  const wrongLetter = 'ABCD'[(q.correctIndex + 1) % 4];
  assert.ok(!checkAnswer(q, wrongLetter));
  assert.ok(!checkAnswer(q, 'definitely not the answer'));
  assert.ok(!checkAnswer(q, ''));
});

test('read mode accepts on, kun stem, kun full form, kana and romaji', () => {
  const hiku = { mode: 'read', entry: find('引'), accepted: acceptedReadings(find('引')) };
  assert.ok(checkAnswer(hiku, 'イン')); // on in katakana
  assert.ok(checkAnswer(hiku, 'いん')); // on in hiragana
  assert.ok(checkAnswer(hiku, 'in')); // on in romaji
  assert.ok(checkAnswer(hiku, 'ひ')); // kun stem
  assert.ok(checkAnswer(hiku, 'ひく')); // kun full form (with okurigana)
  assert.ok(checkAnswer(hiku, 'hi')); // kun stem in romaji
  assert.ok(!checkAnswer(hiku, 'かわ'));
  assert.ok(!checkAnswer(hiku, ''));

  const yama = { mode: 'read', entry: find('山'), accepted: acceptedReadings(find('山')) };
  assert.ok(checkAnswer(yama, 'yama'));
  assert.ok(checkAnswer(yama, 'さん'));
  assert.ok(checkAnswer(yama, 'セン'));
  assert.ok(!checkAnswer(yama, 'kawa'));
});

test('unknown mode is rejected', () => {
  assert.throws(() => generateQuestions({ mode: 'bogus' }), /unknown mode/);
});
