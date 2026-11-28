'use strict';

const { byGrade } = require('./data');
const { romajiToKana, normalizeReading } = require('./romaji');

const MODES = ['read', 'meaning', 'write'];

// Deterministic PRNG (mulberry32) so a seed always yields the same quiz.
function createRng(seed) {
  let a = hashSeed(seed);
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashSeed(seed) {
  if (typeof seed === 'number' && Number.isFinite(seed)) return seed >>> 0;
  const s = String(seed);
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function shuffle(arr, rng) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// All readings accepted for "read" mode: every on'yomi in full, and for
// kun'yomi both the stem (part before the dot) and the full form with the
// dot removed (e.g. 引 accepts ひ and ひく).
function acceptedReadings(entry) {
  const set = new Set();
  for (const r of entry.on) set.add(normalizeReading(r));
  for (const r of entry.kun) {
    set.add(normalizeReading(r.split('.')[0]));
    set.add(normalizeReading(r));
  }
  set.delete('');
  return [...set];
}

function pickDistractors(pool, entry, key, rng) {
  const target = key(entry);
  const candidates = shuffle(
    pool.filter((k) => k.char !== entry.char && key(k) !== target),
    rng
  );
  const picked = [];
  const seen = new Set([target]);
  for (const c of candidates) {
    const v = key(c);
    if (seen.has(v)) continue;
    seen.add(v);
    picked.push(c);
    if (picked.length === 3) break;
  }
  return picked;
}

function generateQuestions({ grade = null, mode = 'read', count = 10, seed = 1 } = {}) {
  if (!MODES.includes(mode)) throw new Error(`unknown mode: ${mode}`);
  const rng = createRng(seed);
  const pool = byGrade(grade);
  const order = shuffle(pool, rng);
  const n = Math.max(1, Math.min(count, pool.length));
  const chosen = order.slice(0, n);

  return chosen.map((entry) => {
    if (mode === 'read') {
      return { mode, entry, accepted: acceptedReadings(entry) };
    }
    const key = mode === 'meaning' ? (k) => k.meaning : (k) => k.char;
    const distractors = pickDistractors(pool, entry, key, rng);
    const choices = shuffle([entry, ...distractors], rng);
    return {
      mode,
      entry,
      choices: choices.map(key),
      correctIndex: choices.indexOf(entry),
    };
  });
}

function checkAnswer(question, rawAnswer) {
  const answer = String(rawAnswer == null ? '' : rawAnswer).trim();
  if (question.mode === 'read') {
    if (!answer) return false;
    // Accept kana directly, or romaji converted to kana.
    const asKana = normalizeReading(answer);
    const asRomaji = normalizeReading(romajiToKana(answer));
    return question.accepted.includes(asKana) || question.accepted.includes(asRomaji);
  }
  // Multiple choice: accept a letter (A-D), a number (1-4), or the exact text.
  const letters = 'abcd';
  const lower = answer.toLowerCase();
  if (/^[a-d]$/.test(lower)) return letters.indexOf(lower) === question.correctIndex;
  if (/^[1-4]$/.test(answer)) return Number(answer) - 1 === question.correctIndex;
  return answer === question.choices[question.correctIndex];
}

function correctAnswerText(question) {
  if (question.mode === 'read') {
    const parts = [];
    if (question.entry.on.length) parts.push(question.entry.on.join('・'));
    if (question.entry.kun.length) parts.push(question.entry.kun.join('・'));
    return parts.join(' / ');
  }
  return question.choices[question.correctIndex];
}

module.exports = {
  MODES,
  createRng,
  shuffle,
  acceptedReadings,
  generateQuestions,
  checkAnswer,
  correctAnswerText,
};
