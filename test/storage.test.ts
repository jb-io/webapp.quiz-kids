import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beforeEach, test } from 'node:test';

import { normalizeCatalog } from '../src/core/catalog.ts';
import { STICKERS } from '../src/core/round.ts';
import {
  CATALOG_KEY, defaultSettings, emptyProgress, loadCatalog, loadProgress, loadRound, loadSettings, PROGRESS_KEY, ROUND_KEY,
  saveCatalog, saveProgress, saveRound, saveSettings, SETTINGS_KEY,
} from '../src/core/storage.ts';
import type { Round, Settings } from '../src/core/types.ts';

const catalog = normalizeCatalog(JSON.parse(readFileSync(new URL('../src/catalog/katalog.json', import.meta.url), 'utf8')));
const { questions } = catalog;
const round: Round = { ids: questions.slice(0, 3).map((q) => q.id), position: 1, seed: 7, only: null };

let store: Map<string, string>;
const put = (key: string, value: unknown) => store.set(key, JSON.stringify(value));

beforeEach(() => {
  store = new Map();
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => { store.set(key, value); },
      removeItem: (key: string) => { store.delete(key); },
    },
  });
});

test('an empty browser yields the defaults', () => {
  assert.deepEqual(loadSettings(), { length: 8, level: 0, typeLevels: {}, sound: true, autoSpeak: true, disabledTypes: [], disabledIds: [] });
  assert.equal(loadRound(questions), null);
  assert.deepEqual(loadProgress(), emptyProgress());
  assert.equal(loadCatalog(), null);
});

test('everything survives saving and loading', () => {
  const settings: Settings = { length: 12, level: 2, typeLevels: { maze: 4, clock: 1 }, sound: false, autoSpeak: false, disabledTypes: ['add', 'maze'], disabledIds: ['x'] };
  const progress = { solved: { a: 2 }, stars: 2, stickers: [STICKERS[0].emoji, STICKERS[0].emoji] };
  assert.ok(saveSettings(settings) && saveRound(round) && saveProgress(progress) && saveCatalog(catalog));
  assert.deepEqual(new Set(loadSettings().disabledTypes), new Set(settings.disabledTypes));
  assert.deepEqual({ ...loadSettings(), disabledTypes: [] }, { ...settings, disabledTypes: [] });
  assert.deepEqual(loadRound(questions), round);
  assert.deepEqual(loadProgress(), progress);
  assert.deepEqual(loadCatalog(), catalog);
  assert.ok([...store.keys()].every((key) => key.startsWith('quizkids-')));
});

test('null removes round and catalog', () => {
  saveRound(round);
  saveCatalog(catalog);
  saveRound(null);
  saveCatalog(null);
  assert.equal(store.size, 0);
});

test('unreadable JSON never throws', () => {
  for (const key of [SETTINGS_KEY, ROUND_KEY, PROGRESS_KEY, CATALOG_KEY]) store.set(key, '{"half');
  assert.deepEqual(loadSettings(), defaultSettings());
  assert.equal(loadRound(questions), null);
  assert.deepEqual(loadProgress(), emptyProgress());
  assert.equal(loadCatalog(), null);
});

test('wrong values fall back one by one', () => {
  put(SETTINGS_KEY, { length: 7, level: 2, typeLevels: { maze: 5, clock: 3, slide: 3, nonsense: 1 }, sound: 'yes', disabledTypes: ['add', 'nonsense'], disabledIds: [1, 'a'] });
  assert.deepEqual(loadSettings(), { ...defaultSettings(), level: 2, typeLevels: { slide: 3 }, disabledTypes: ['add'], disabledIds: ['a'] });
  put(SETTINGS_KEY, { typeLevels: 'maze' });
  assert.deepEqual(loadSettings(), defaultSettings());
  put(PROGRESS_KEY, { solved: { a: 1, b: -1, c: 'x' }, stars: 1.5, stickers: ['🦁', 'nonsense', 3] });
  assert.deepEqual(loadProgress(), { solved: { a: 1 }, stars: 0, stickers: ['🦁'] });
  for (const raw of [[], 5, 'text']) {
    put(SETTINGS_KEY, raw);
    put(PROGRESS_KEY, raw);
    assert.deepEqual(loadSettings(), defaultSettings());
    assert.deepEqual(loadProgress(), emptyProgress());
  }
});

test('a round that no longer fits the catalog is dropped', () => {
  const bad = [
    { ids: [...round.ids, 'unknown'] }, { ids: [] }, { ids: [round.ids[0], round.ids[0]] }, { ids: 'text' },
    { position: 4 }, { position: -1 }, { seed: null },
  ];
  for (const patch of bad) {
    put(ROUND_KEY, { ...round, ...patch });
    assert.equal(loadRound(questions), null, JSON.stringify(patch));
  }
  put(ROUND_KEY, { ...round, position: 3, only: 'nonsense' });
  assert.deepEqual(loadRound(questions), { ...round, position: 3 });
});

test('a damaged catalog of the parents is ignored', (t) => {
  t.mock.method(console, 'warn', () => undefined);
  put(CATALOG_KEY, { version: 1, title: 'x', questions: [{ id: 'a' }] });
  assert.equal(loadCatalog(), null);
});

test('a browser that refuses to store is reported, not fatal', (t) => {
  t.mock.method(console, 'warn', () => undefined);
  Object.assign(globalThis.localStorage, { setItem: () => { throw new Error('quota'); } });
  assert.equal(saveCatalog(catalog), false);
});
