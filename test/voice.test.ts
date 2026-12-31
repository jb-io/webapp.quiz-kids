import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { normalizeCatalog } from '../src/core/catalog.ts';
import { albumText, spokenTexts, timeWords } from '../src/core/spoken.ts';
import { readPack, writePack } from '../src/core/voicepack.ts';

const file = (path: string) => readFileSync(new URL(path, import.meta.url));
const catalog = normalizeCatalog(JSON.parse(file('../src/catalog/katalog.json').toString()));

test('everything the app says is recorded, and nothing else', () => {
  const pack = readPack(new Uint8Array(file('../src/voice/fips.bin')).buffer);
  const texts = spokenTexts(catalog);
  assert.deepEqual(texts.filter((text) => !pack.clip(text)), [], 'Aufnahmen fehlen: npm run voice');
  assert.deepEqual(pack.texts.filter((text) => !texts.includes(text)), [], 'Aufnahmen überflüssig: npm run voice');
  for (const text of texts) {
    const clip = pack.clip(text)!;
    assert.ok(clip.length > 1000 && clip[0] === 0xff && (clip[1] & 0xe0) === 0xe0, `keine MP3-Daten: ${text}`);
  }
});

test('a pack returns what was put in', () => {
  const pack = readPack(writePack('r1', new Map([['Äpfel', new Uint8Array([1, 2, 3])], ['zwei', new Uint8Array([4])]])).buffer);
  assert.equal(pack.recipe, 'r1');
  assert.deepEqual([...pack.clip('Äpfel')!], [1, 2, 3]);
  assert.deepEqual([...pack.clip('zwei')!], [4]);
  assert.equal(pack.clip('constructor'), null);
});

test('times and the album in words', () => {
  assert.deepEqual([[1, 0], [12, 0], [12, 30], [11, 30], [3, 30]].map(([h, m]) => timeWords(h, m)), ['ein Uhr', 'zwölf Uhr', 'halb eins', 'halb zwölf', 'halb vier']);
  assert.match(albumText(0), /leer/);
  assert.match(albumText(1), /einen Sticker/);
  assert.equal(albumText(500), albumText(501));
});
