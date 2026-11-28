'use strict';

const readline = require('node:readline');
const { KANJI, byGrade, find } = require('./data');
const { MODES, generateQuestions, checkAnswer, correctAnswerText } = require('./quiz');

const USAGE = `kanji-drill — terminal kanji trainer (MEXT Grade 1 & 2)

Usage:
  kanji-drill quiz [--grade 1|2] [--mode read|meaning|write] [--count n] [--seed s]
  kanji-drill list [--grade 1|2]
  kanji-drill info <kanji>
  kanji-drill help

Quiz modes:
  read     see a kanji, type a reading (kana or romaji)
  meaning  see a kanji, pick its meaning (A-D)
  write    see readings + meaning, pick the kanji (A-D)

Answers are read one per line from stdin, so quizzes can be piped or scripted.`;

function parseFlags(args) {
  const flags = {};
  const positional = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a.startsWith('--')) {
      flags[a.slice(2)] = args[i + 1];
      i++;
    } else {
      positional.push(a);
    }
  }
  return { flags, positional };
}

function parseGrade(flags) {
  if (flags.grade == null) return null;
  const g = Number(flags.grade);
  if (g !== 1 && g !== 2) throw new Error('--grade must be 1 or 2');
  return g;
}

function formatReadings(entry) {
  const parts = [];
  if (entry.on.length) parts.push(entry.on.join('・'));
  if (entry.kun.length) parts.push(entry.kun.join('・'));
  return parts.join(' / ');
}

function cmdList(flags) {
  const grade = parseGrade(flags);
  const grades = grade == null ? [1, 2] : [grade];
  for (const g of grades) {
    const rows = byGrade(g);
    console.log(`Grade ${g} (${rows.length} kanji)`);
    for (const k of rows) {
      console.log(
        `${k.char}  ${formatReadings(k)}  — ${k.meaning}  (e.g. ${k.example.word} ${k.example.reading})`
      );
    }
    console.log('');
  }
}

function cmdInfo(positional) {
  const char = positional[0];
  if (!char) {
    console.error('Usage: kanji-drill info <kanji>');
    process.exitCode = 2;
    return;
  }
  const entry = find(char);
  if (!entry) {
    console.error(`Not in the Grade 1-2 set: ${char}`);
    process.exitCode = 1;
    return;
  }
  console.log(entry.char);
  console.log(`  Grade:   ${entry.grade}`);
  console.log(`  On'yomi: ${entry.on.length ? entry.on.join('・') : '(none common)'}`);
  console.log(`  Kun'yomi: ${entry.kun.length ? entry.kun.join('・') : '(none common)'}`);
  console.log(`  Meaning: ${entry.meaning}`);
  console.log(`  Example: ${entry.example.word} (${entry.example.reading})`);
}

async function cmdQuiz(flags) {
  const grade = parseGrade(flags);
  const mode = flags.mode || 'read';
  if (!MODES.includes(mode)) throw new Error(`--mode must be one of: ${MODES.join(', ')}`);
  const count = flags.count == null ? 10 : Number(flags.count);
  if (!Number.isInteger(count) || count < 1) throw new Error('--count must be a positive integer');
  const rawSeed = flags.seed;
  const seed =
    rawSeed == null
      ? Math.floor(Math.random() * 1e9)
      : /^-?\d+$/.test(rawSeed)
        ? Number(rawSeed)
        : rawSeed;

  const questions = generateQuestions({ grade, mode, count, seed });
  console.log(
    `Kanji quiz — mode: ${mode}, ${grade == null ? 'grades 1+2' : `grade ${grade}`}, ` +
      `${questions.length} questions, seed: ${seed}`
  );
  console.log('');

  const rl = readline.createInterface({ input: process.stdin, terminal: false });
  const lines = rl[Symbol.asyncIterator]();

  let asked = 0;
  let score = 0;
  const wrong = [];

  for (let i = 0; i < questions.length; i++) {
    const q = questions[i];
    if (q.mode === 'read') {
      console.log(`Q${i + 1}. ${q.entry.char} — type a reading (kana or romaji):`);
    } else if (q.mode === 'meaning') {
      console.log(`Q${i + 1}. What does ${q.entry.char} mean?`);
      q.choices.forEach((c, idx) => console.log(`  ${'ABCD'[idx]}. ${c}`));
    } else {
      console.log(
        `Q${i + 1}. Which kanji means "${q.entry.meaning}" (${formatReadings(q.entry)})?`
      );
      q.choices.forEach((c, idx) => console.log(`  ${'ABCD'[idx]}. ${c}`));
    }

    const { value, done } = await lines.next();
    if (done) {
      console.log('(input ended)');
      break;
    }
    asked++;
    if (checkAnswer(q, value)) {
      score++;
      console.log('  ✓ Correct!');
    } else {
      wrong.push(q.entry);
      console.log(`  ✗ Wrong — correct answer: ${correctAnswerText(q)}`);
    }
    console.log('');
  }
  rl.close();

  console.log(`Score: ${score}/${asked}`);
  if (wrong.length) {
    console.log('Review these:');
    for (const e of wrong) {
      console.log(`  - ${e.char} (${formatReadings(e)}) — ${e.meaning}`);
    }
  }
}

async function main(argv) {
  const [command, ...rest] = argv;
  const { flags, positional } = parseFlags(rest);
  try {
    switch (command) {
      case 'quiz':
        await cmdQuiz(flags);
        break;
      case 'list':
        cmdList(flags);
        break;
      case 'info':
        cmdInfo(positional);
        break;
      case 'help':
      case '--help':
      case '-h':
      case undefined:
        console.log(USAGE);
        break;
      default:
        console.error(`Unknown command: ${command}\n`);
        console.error(USAGE);
        process.exitCode = 2;
    }
  } catch (err) {
    console.error(`Error: ${err.message}`);
    process.exitCode = 2;
  }
}

module.exports = { main, USAGE };

if (require.main === module) {
  main(process.argv.slice(2));
}
