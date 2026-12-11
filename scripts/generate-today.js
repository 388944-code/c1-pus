#!/usr/bin/env node
/**
 * C1 Navigator — Generate Today's Learning Push
 * 
 * Usage: node generate-today.js [--date YYYY-MM-DD] [--day N]
 * 
 * Calculates today's unit from startDate + elapsed days.
 * Generates a formatted push message for Bark / WeChat / etc.
 */

const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', 'data');
const UNITS = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'units.json'), 'utf8'));

// --- Parse args ---
const args = process.argv.slice(2);
let overrideDate = null;
let overrideDay = null;
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--date') overrideDate = args[i + 1];
  if (args[i] === '--day') overrideDay = parseInt(args[i + 1], 10);
}

// --- Load progress ---
const PROGRESS_PATH = path.join(__dirname, '..', 'progress.json');
const progress = JSON.parse(fs.readFileSync(PROGRESS_PATH, 'utf8'));

// --- Calculate current day ---
let today = overrideDate || new Date().toISOString().slice(0, 10);
let currentDay = overrideDay;

if (!currentDay) {
  const start = new Date(progress.startDate);
  const now = new Date(today);
  const diffMs = now - start;
  const diffDays = Math.floor(diffMs / 86400000);
  currentDay = diffDays + 1;
}

if (currentDay < 1) currentDay = 1;
if (currentDay > UNITS.length * 2) {
  console.log(`⚠️ Day ${currentDay} exceeds plan (${UNITS.length * 2} days). Wrapping.`);
  currentDay = ((currentDay - 1) % (UNITS.length * 2)) + 1;
}

// --- Find unit and day-in-unit ---
const cycleDay = ((currentDay - 1) % (UNITS.length * 2)) + 1;
const unitIndex = Math.floor((cycleDay - 1) / 2);
const isDay2 = (cycleDay - 1) % 2 === 1;
const unit = UNITS[unitIndex];
const dayKey = isDay2 ? 'day2' : 'day1';
const dayData = unit[dayKey];

// --- Generate message ---
function formatPush() {
  const d = dayData;
  const dayNum = isDay2 ? 'Day 2 (Deep Dive)' : 'Day 1 (Foundation)';
  
  let msg = `📚 *C1 Navigator · Day ${currentDay}*\n`;
  msg += `${unit.emoji} *${unit.title}* · ${unit.category}\n`;
  msg += `━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n`;

  // Vocabulary
  if (d.vocab && d.vocab.length) {
    msg += `📝 *Vocabulary (${d.vocab.length} words)*\n`;
    d.vocab.slice(0, 10).forEach((v, i) => {
      msg += `${i + 1}. **${v.w}** ${v.p} — ${v.m}\n`;
    });
    msg += `\n`;
  }

  // Grammar
  if (d.grammar) {
    msg += `📖 *Grammar: ${d.grammar.title}*\n`;
    if (d.grammar.structure) msg += `Structure: \`${d.grammar.structure}\`\n`;
    if (d.grammar.tip) msg += `💡 ${d.grammar.tip}\n`;
    msg += `\n`;
  }

  // Reading
  if (d.reading) {
    msg += `🔗 *Reading: ${d.reading.title}*\n\n`;
  }

  // Expressions
  if (d.expressions && d.expressions.length) {
    msg += `💬 *Key Expressions*\n`;
    d.expressions.slice(0, 5).forEach(e => {
      msg += `• **${e.expr}** — ${e.meaning}\n`;
    });
    msg += `\n`;
  }

  msg += `━━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
  msg += `🗓 Today: ${today} · ${dayNum}\n`;
  msg += `📊 Unit ${unitIndex + 1}/${UNITS.length} · Day ${cycleDay}/${UNITS.length * 2}\n`;

  return msg;
}

function formatPlainText() {
  const d = dayData;
  const dayNum = isDay2 ? 'Day 2 (Deep Dive)' : 'Day 1 (Foundation)';
  
  let msg = `📚 C1 Navigator · Day ${currentDay}\n`;
  msg += `${unit.emoji} ${unit.title} · ${unit.category}\n`;
  msg += '━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n';

  if (d.vocab && d.vocab.length) {
    msg += `📝 Vocabulary (${d.vocab.length} words)\n`;
    d.vocab.slice(0, 10).forEach((v, i) => {
      msg += `  ${i + 1}. ${v.w} ${v.p} — ${v.m}\n`;
    });
    msg += '\n';
  }

  if (d.grammar) {
    msg += `📖 Grammar: ${d.grammar.title}\n`;
    if (d.grammar.structure) msg += `  ${d.grammar.structure}\n`;
    if (d.grammar.tip) msg += `  💡 ${d.grammar.tip}\n`;
    msg += '\n';
  }

  if (d.reading) msg += `🔗 Reading: ${d.reading.title}\n\n`;

  if (d.expressions && d.expressions.length) {
    msg += '💬 Key Expressions\n';
    d.expressions.slice(0, 5).forEach(e => {
      msg += `  • ${e.expr} — ${e.meaning}\n`;
    });
    msg += '\n';
  }

  msg += '━━━━━━━━━━━━━━━━━━━━━━━━━━\n';
  msg += `🗓 ${today} · ${dayNum}\n`;
  msg += `📊 Unit ${unitIndex + 1}/${UNITS.length} · Day ${cycleDay}/${UNITS.length * 2}`;

  return msg;
}

// Output
const message = formatPush();
const plain = formatPlainText();

console.log('========== PUSH MESSAGE (Markdown) ==========');
console.log(message);
console.log('========== PLAIN TEXT ==========');
console.log(plain);

// JSON output for pipe
const output = {
  date: today,
  currentDay,
  cycleDay,
  unitIndex,
  unitId: unit.id,
  unitTitle: unit.title,
  unitEmoji: unit.emoji,
  isDay2,
  markdown: message,
  plainText: plain,
  totalUnits: UNITS.length,
  totalDays: UNITS.length * 2
};

// Write JSON to stdout for piping
console.log('\n========== JSON ==========');
console.log(JSON.stringify(output, null, 2));

// Also write to output file
fs.writeFileSync(path.join(__dirname, '..', 'output.json'), JSON.stringify(output, null, 2));
console.log('\n✅ Written to output.json');
