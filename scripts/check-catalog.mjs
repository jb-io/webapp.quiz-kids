/**
 * Checks the built-in catalog or other catalog files:
 *
 *   npm run check:catalog
 *   npm run check:catalog -- path/to/catalog.json
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { checkQuestion, normalizeCatalog } from '../src/core/catalog.ts';
import { TYPE_LABELS } from '../src/core/labels.ts';

const BUILT_IN = fileURLToPath(new URL('../src/catalog/katalog.json', import.meta.url));
const files = process.argv.length > 2 ? process.argv.slice(2) : [BUILT_IN];

for (const file of files) {
  const faults = check(file);
  if (faults.length > 0) {
    console.log(faults.map((fault) => `  ✗ ${fault}`).join('\n'));
    process.exitCode = 1;
  }
}

/** Prints the overview and returns all faults of the file. */
function check(file) {
  let raw;
  try {
    raw = JSON.parse(readFileSync(file, 'utf8'));
  } catch (err) {
    console.log(`✗ ${file}`);
    return [err.code === 'ENOENT' ? 'Die Datei gibt es nicht.' : `Die Datei ist nicht lesbar: ${err.message}`];
  }

  const questions = Array.isArray(raw?.questions) ? raw.questions : [];
  const faults = questions.flatMap((q, i) => checkQuestion(q).map((fault) => `${q?.id || `Frage Nr. ${i + 1}`}: ${fault}`));
  if (faults.length === 0) {
    // What concerns the file as a whole: version, title, duplicate ids.
    try { normalizeCatalog(raw); } catch (err) { faults.push(...err.message.split('\n')); }
  }
  console.log(`${faults.length > 0 ? '✗' : '✓'} ${file}: ${questions.length} Fragen`);
  if (questions.length > 0) printTable(questions);
  return faults;
}

function printTable(questions) {
  const count = (type, level) => questions.filter((q) => (!type || q?.type === type) && (!level || q?.level === level)).length;
  const row = (name, ...cells) => console.log(`  ${name.padEnd(26)}${cells.map((c) => String(c).padStart(9)).join('')}`);
  row('Typ', 'Stufe 1', 'Stufe 2', 'Summe');
  for (const [type, { name }] of Object.entries(TYPE_LABELS)) row(name, count(type, 1), count(type, 2), count(type));
  row('Summe', count('', 1), count('', 2), count());
}
