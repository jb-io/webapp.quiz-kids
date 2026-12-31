/**
 * Records everything the app says with Piper and the free voice "Thorsten"
 * (CC0) and packs it into src/voice/fips.bin (Architecture.md, A12). Only new
 * texts are recorded, unused ones disappear.
 *
 *   npm run voice                  record what is missing
 *   npm run voice -- --all         record everything again
 *   npm run voice -- "Apfel"       record these texts again
 *   npm run voice -- --export=dir  only write the recordings as MP3 files
 *
 * Needs Linux (x64), ffmpeg, and once the network for Piper and the voice.
 */
import { execFileSync, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';

import { normalizeCatalog } from '../src/core/catalog.ts';
import { spokenTexts } from '../src/core/spoken.ts';
import { readPack, writePack } from '../src/core/voicepack.ts';

const path = (relative) => fileURLToPath(new URL(relative, import.meta.url));
const PACK = path('../src/voice/fips.bin');
const TOOLS = path('../node_modules/.cache/quizkids-voice');
const VOICE = 'de_DE-thorsten-high';
/** Slower than an adult would talk to adults. */
const SLOWNESS = 1.12;
const RECIPE = `${VOICE} x${SLOWNESS} v2`;
const DOWNLOADS = {
  'piper.tar.gz': ['https://github.com/rhasspy/piper/releases/download/2023.11.14-2/piper_linux_x86_64.tar.gz', 'a50cb45f355b7af1f6d758c1b360717877ba0a398cc8cbe6d2a7a3a26e225992'],
  [`${VOICE}.onnx`]: [`https://huggingface.co/rhasspy/piper-voices/resolve/main/de/de_DE/thorsten/high/${VOICE}.onnx`, '9df1c43c61149ef9b39e618e2b861fbe41e1fcea9390b2dac62e8761573ea4f1'],
  [`${VOICE}.onnx.json`]: [`https://huggingface.co/rhasspy/piper-voices/resolve/main/de/de_DE/thorsten/high/${VOICE}.onnx.json`, '6de734444e4c3f9e33b7ebe2746dbc19b71e85f613e79c65acf623200b99a76a'],
};
/** Speaking takes long, cutting does not: the untouched recordings are kept. */
const RAW = join(TOOLS, `raw-${VOICE}-${SLOWNESS}`);
/**
 * Piper stresses some words wrongly and swallows a short "ur" ("durch"). What
 * it has to read instead, also inside of longer words.
 */
const SOUNDS_LIKE = Object.entries({
  Puzzle: 'Passel', Puzzelt: 'Passelt', Schiebepuzzle: 'Schiebe-Passel', Fips: 'Fipps', Muffin: 'Maffin',
  Rakete: 'Ra-kehte', Zebra: 'Zehbra', Delfin: 'Del-fien', Giraffe: 'Gi-raffe', Koala: 'Koahla', Pinguin: 'Pingguin', Pinguine: 'Pingguine',
  Känguru: 'Kängguru', Flamingo: 'Flaminggo', Hamster: 'Hammster', Fuchs: 'Fux', Faultier: 'Faul-Tier', Tintenfisch: 'Tinten-Fisch',
  Dinosaurier: 'Dino-Sauri-er', Marienkäfer: 'Ma-rien-Käfer', Schnabel: 'Schnahbel',
  Erdbeere: 'Erd-Behre', Erdbeeren: 'Erd-Behren', Bonbon: 'Bongbong', Bonbons: 'Bongbongs', Fadensalat: 'Faden-Salat', Labyrinth: 'Labü-rint',
  Regenbogen: 'Regen-Bogen', Polizeiauto: 'Polizei-Auto', Feuerwehrauto: 'Feuerwehr-Auto', Stickeralbum: 'Sticker-Album',
  Nachspuren: 'Nach-Spuren', nachmalen: 'Nach-malen', Malt: 'Mahlt', Wüste: 'Wühste', wachsen: 'waksen', Erwachsenen: 'Erwaksenen',
  durch: 'duhrch', durcheinander: 'duhrcheinander', Burg: 'Buhrg', Burgen: 'Buhrgen', Kikeriki: 'Kikerikie', Tatü: 'Ta-tü', tata: 'ta-ta',
}).map(([word, sound]) => [new RegExp(`(?<!\\p{L})${word}n?(?!\\p{L})`, 'giu'), sound, word.length]);

const options = process.argv.slice(2);
const exportTo = options.find((o) => o.startsWith('--export='))?.slice('--export='.length);
const again = options.filter((o) => !o.startsWith('--'));

const texts = spokenTexts(normalizeCatalog(JSON.parse(readFileSync(path('../src/catalog/katalog.json'), 'utf8'))));
const unknown = again.filter((text) => !texts.includes(text));
if (unknown.length > 0) {
  console.error(`✗ Das sagt die App nie: ${unknown.join(', ')}`);
  process.exit(1);
}

const file = existsSync(PACK) ? readFileSync(PACK) : null;
const old = file && readPack(file.buffer.slice(file.byteOffset, file.byteOffset + file.length));
if (exportTo) {
  mkdirSync(exportTo, { recursive: true });
  const list = old.texts.map((text, i) => ({ file: `${String(i).padStart(3, '0')}.mp3`, text }));
  for (const { file: name, text } of list) writeFileSync(join(exportTo, name), old.clip(text));
  writeFileSync(join(exportTo, 'texte.json'), JSON.stringify(list, null, 1));
  console.log(`✓ ${list.length} Aufnahmen in ${exportTo}`);
  process.exit(0);
}

const keep = old?.recipe === RECIPE && !options.includes('--all');
const recordings = new Map(texts.map((text) => [text, keep && !again.includes(text) ? old.clip(text) : null]));
const missing = texts.filter((text) => !recordings.get(text));

if (missing.length > 0) {
  await prepareTools();
  mkdirSync(RAW, { recursive: true });
  const rawOf = (text) => join(RAW, `${createHash('sha256').update(script(text)).digest('hex').slice(0, 24)}.wav`);
  again.forEach((text) => rmSync(rawOf(text), { force: true }));
  // What an interrupted run has already spoken stays usable.
  const jobs = missing.map((text) => ({ text, wav: rawOf(text) })).filter(({ wav }) => !existsSync(wav));
  checkSounds(jobs.map(({ text }) => script(text)));
  // Every Piper uses several cores itself.
  const teams = Math.max(1, Math.floor(availableParallelism() / 3));
  await Promise.all(Array.from({ length: teams }, (_, team) => record(jobs.filter((_, i) => i % teams === team))));
  for (const text of missing) recordings.set(text, toMp3(master(readFileSync(rawOf(text)), text)));
}
mkdirSync(path('../src/voice'), { recursive: true });
const pack = writePack(RECIPE, recordings);
writeFileSync(PACK, pack);
console.log(`✓ ${missing.length} neu aufgenommen, ${texts.length} insgesamt, ${(pack.length / 1e6).toFixed(1)} MB`);

async function prepareTools() {
  mkdirSync(TOOLS, { recursive: true });
  await Promise.all(Object.entries(DOWNLOADS).map(async ([name, [url, checksum]]) => {
    const target = join(TOOLS, name);
    if (!existsSync(target)) {
      console.log(`  lade ${name} …`);
      const response = await fetch(url);
      if (!response.ok) throw new Error(`${url}: ${response.status}`);
      writeFileSync(target, Buffer.from(await response.arrayBuffer()));
    }
    const actual = createHash('sha256').update(readFileSync(target)).digest('hex');
    if (actual !== checksum) {
      rmSync(target);
      throw new Error(`${name}: Prüfsumme stimmt nicht, Datei gelöscht`);
    }
  }));
  if (!existsSync(join(TOOLS, 'piper/piper'))) execFileSync('tar', ['-xzf', join(TOOLS, 'piper.tar.gz'), '-C', TOOLS]);
}

/** One Piper for many texts: loading the voice takes longer than speaking. */
function record(jobs) {
  return new Promise((resolve, reject) => {
    const piper = spawn(join(TOOLS, 'piper/piper'), [
      '--quiet', '--json-input', '--model', join(TOOLS, `${VOICE}.onnx`), '--length_scale', String(SLOWNESS), '--sentence_silence', '0.3',
    ], { stdio: ['pipe', 'pipe', 'pipe'] });
    let trouble = '';
    piper.stderr.on('data', (data) => { trouble += data; });
    // Piper reports every finished file: only then it gets its final name.
    createInterface(piper.stdout).on('line', (wav) => renameSync(wav, wav.replace(/\.part$/, '')));
    piper.once('error', reject);
    piper.once('close', (code) => (code === 0 ? resolve() : reject(new Error(`Piper: ${trouble}`))));
    piper.stdin.end(jobs.map(({ text, wav }) => `${JSON.stringify({ text: script(text), output_file: `${wav}.part` })}\n`).join(''));
  });
}

/** Sounds that Piper does not know become a question mark and are not spoken. */
function checkSounds(scripts) {
  if (scripts.length === 0) return;
  const folder = join(TOOLS, 'piper');
  const lines = execFileSync(join(folder, 'piper_phonemize'), [
    '-l', 'de', '--espeak_data', join(folder, 'espeak-ng-data'), '--tashkeel_model', join(folder, 'libtashkeel_model.ort'),
  ], { input: `${scripts.join('\n')}\n`, maxBuffer: 1e8, stdio: ['pipe', 'pipe', 'ignore'], env: { ...process.env, LD_LIBRARY_PATH: folder } });
  const lost = lines.toString().trim().split('\n').map((line) => JSON.parse(line))
    .filter(({ phonemes }) => /\?\p{L}|\?\?/u.test(phonemes.join('')))
    .filter(({ phonemes, text }) => (phonemes.join('').match(/\?/g)?.length ?? 0) > (text.match(/\?/g)?.length ?? 0));
  if (lost.length > 0) throw new Error(`Verschluckte Laute, bitte in SOUNDS_LIKE umschreiben: ${lost.map(({ text }) => text).join(' | ')}`);
}

/** A single word without a full stop sounds as if somebody was interrupted. */
function script(text) {
  const words = SOUNDS_LIKE.reduce((all, [word, sound, length]) => all.replace(word, (found) => sound + found.slice(length)), text);
  return /[.!?]$/.test(words) ? words : `${words}.`;
}

/** Same loudness for all, no silence at the ends, no clicks. */
function master(wav, text) {
  const at = wav.indexOf('data') + 8;
  const rate = wav.readUInt32LE(24);
  const samples = Float32Array.from({ length: (wav.length - at) >> 1 }, (_, i) => wav.readInt16LE(at + i * 2) / 32768);
  const frame = Math.round(rate / 100);
  const levels = Array.from({ length: Math.floor(samples.length / frame) }, (_, i) => Math.sqrt(samples.subarray(i * frame, (i + 1) * frame).reduce((sum, s) => sum + s * s, 0) / frame));
  const loud = Math.max(...levels);
  const spoken = levels.filter((level) => level > loud * 0.1);
  if (!(loud > 0.01) || spoken.length < 8) throw new Error(`Aufnahme ist stumm: ${text}`);
  const audible = (level) => level > loud * 0.006;
  // Generous at the start: K, P and T begin with next to nothing.
  const from = Math.max(0, (levels.findIndex(audible) - 8) * frame);
  const to = Math.min(samples.length, (levels.findLastIndex(audible) + 8) * frame);
  const cut = samples.subarray(from, to);
  const average = Math.sqrt(spoken.reduce((sum, level) => sum + level * level, 0) / spoken.length);
  const peak = cut.reduce((max, s) => Math.max(max, Math.abs(s)), 0);
  const gain = Math.min(0.14 / average, 0.92 / peak);
  const fade = frame / 2;
  const out = Buffer.alloc(cut.length * 2);
  cut.forEach((s, i) => out.writeInt16LE(Math.round(s * gain * Math.min(1, i / fade, (cut.length - i) / fade) * 32767), i * 2));
  return { pcm: out, rate };
}

function toMp3({ pcm, rate }) {
  return execFileSync('ffmpeg', [
    '-loglevel', 'error', '-f', 's16le', '-ar', String(rate), '-ac', '1', '-i', 'pipe:0',
    '-map_metadata', '-1', '-id3v2_version', '0', '-write_xing', '0', '-b:a', '48k', '-f', 'mp3', 'pipe:1',
  ], { input: pcm, maxBuffer: 1e8 });
}
