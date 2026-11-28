'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const path = require('node:path');
const { generateQuestions } = require('../src/quiz');

const BIN = path.join(__dirname, '..', 'bin', 'kanji-drill.js');

function run(args, input = '') {
  return execFileSync('node', [BIN, ...args], {
    input,
    encoding: 'utf8',
    timeout: 15000,
  });
}

test('info prints full details for a known kanji', () => {
  const out = run(['info', '日']);
  assert.match(out, /日/);
  assert.match(out, /ニチ・ジツ/);
  assert.match(out, /day, sun/);
  assert.match(out, /日曜日/);
});

test('info fails for a kanji outside the set', () => {
  assert.throws(() => run(['info', '龍']), /Not in the Grade 1-2 set/);
});

test('list shows both grades with 80 rows each', () => {
  const out = run(['list']);
  assert.match(out, /Grade 1 \(80 kanji\)/);
  assert.match(out, /Grade 2 \(80 kanji\)/);
  const rows = out.split('\n').filter((l) => /^. {2}/.test(l));
  assert.equal(rows.length, 160);
});

test('list --grade filters to one grade', () => {
  const out = run(['list', '--grade', '2']);
  assert.match(out, /Grade 2 \(80 kanji\)/);
  assert.ok(!out.includes('Grade 1 ('));
});

test('scripted quiz via stdin: all-correct answers give a perfect score', () => {
  const seed = 42;
  const qs = generateQuestions({ grade: 1, mode: 'meaning', count: 3, seed });
  const answers = qs.map((q) => 'ABCD'[q.correctIndex]).join('\n') + '\n';
  const out = run(
    ['quiz', '--grade', '1', '--mode', 'meaning', '--count', '3', '--seed', String(seed)],
    answers
  );
  assert.match(out, /Score: 3\/3/);
  assert.ok(!out.includes('Review these'));
});

test('scripted quiz via stdin: wrong answers are listed for review', () => {
  const seed = 42;
  const qs = generateQuestions({ grade: 1, mode: 'meaning', count: 3, seed });
  const answers = qs.map((q) => 'ABCD'[(q.correctIndex + 1) % 4]).join('\n') + '\n';
  const out = run(
    ['quiz', '--grade', '1', '--mode', 'meaning', '--count', '3', '--seed', String(seed)],
    answers
  );
  assert.match(out, /Score: 0\/3/);
  assert.match(out, /Review these:/);
  for (const q of qs) assert.ok(out.includes(q.entry.char));
});

test('scripted read-mode quiz accepts romaji answers from stdin', () => {
  const seed = 7;
  const qs = generateQuestions({ grade: 2, mode: 'read', count: 3, seed });
  // Answer each with the hiragana form of the first accepted reading.
  const { katakanaToHiragana } = require('../src/romaji');
  const answers = qs.map((q) => katakanaToHiragana(q.accepted[0])).join('\n') + '\n';
  const out = run(
    ['quiz', '--grade', '2', '--mode', 'read', '--count', '3', '--seed', String(seed)],
    answers
  );
  assert.match(out, /Score: 3\/3/);
});
