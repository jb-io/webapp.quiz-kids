/**
 * Persistence in the browser: localStorage only, no server (Architecture.md).
 * Nothing that is read is trusted: whatever does not fit falls back to the
 * defaults, so a damaged entry never keeps the children from playing.
 */
import { normalizeCatalog } from './catalog.ts';
import { maxLevel } from './difficulty.ts';
import { QUESTION_TYPES } from './labels.ts';
import { STICKERS } from './round.ts';
import type { Catalog, Progress, Question, QuestionType, Round, Settings, TypeLevel } from './types.ts';

export const SETTINGS_KEY = 'quizkids-settings';
export const ROUND_KEY = 'quizkids-round';
export const PROGRESS_KEY = 'quizkids-progress';
/** Only present if the parents imported a catalog of their own. */
export const CATALOG_KEY = 'quizkids-catalog';

export const LENGTHS: readonly Settings['length'][] = [5, 8, 12];
export const LEVELS: readonly Settings['level'][] = [0, 1, 2];
export const TYPE_LEVELS: readonly TypeLevel[] = [1, 2, 3, 4];

export function defaultSettings(): Settings {
  return { length: 8, level: 0, typeLevels: {}, sound: true, autoSpeak: true, disabledTypes: [], disabledIds: [] };
}

export function emptyProgress(): Progress {
  return { solved: {}, stars: 0, stickers: [] };
}

function normalizeSettings(raw: unknown): Settings {
  const from = asObject(raw);
  const defaults = defaultSettings();
  return {
    length: LENGTHS.find((n) => n === from.length) ?? defaults.length,
    level: LEVELS.find((n) => n === from.level) ?? defaults.level,
    typeLevels: normalizeTypeLevels(from.typeLevels),
    sound: typeof from.sound === 'boolean' ? from.sound : defaults.sound,
    autoSpeak: typeof from.autoSpeak === 'boolean' ? from.autoSpeak : defaults.autoSpeak,
    disabledTypes: QUESTION_TYPES.filter((type) => Array.isArray(from.disabledTypes) && from.disabledTypes.includes(type)),
    disabledIds: strings(from.disabledIds),
  };
}

function normalizeTypeLevels(raw: unknown): Settings['typeLevels'] {
  const from = asObject(raw);
  return Object.fromEntries(QUESTION_TYPES.flatMap((type) => {
    const level = TYPE_LEVELS.find((n) => n === from[type] && n <= maxLevel(type));
    return level ? [[type, level]] : [];
  }));
}

/** null if there is no round or it refers to questions that no longer exist. */
function normalizeRound(raw: unknown, questions: readonly Question[]): Round | null {
  const { ids, position, seed, only } = asObject(raw);
  const known = new Set(questions.map((q) => q.id));
  if (!Array.isArray(ids) || ids.length === 0 || new Set(ids).size !== ids.length || !ids.every((id) => known.has(id))) return null;
  if (!isCount(position) || position > ids.length || !isCount(seed)) return null;
  return { ids, position, seed, only: QUESTION_TYPES.find((type: QuestionType) => type === only) ?? null };
}

function normalizeProgress(raw: unknown): Progress {
  const from = asObject(raw);
  return {
    solved: Object.fromEntries(Object.entries(asObject(from.solved)).filter((entry): entry is [string, number] => isCount(entry[1]))),
    stars: isCount(from.stars) ? from.stars : 0,
    stickers: strings(from.stickers).filter((emoji) => STICKERS.some((s) => s.emoji === emoji)),
  };
}

export const loadSettings = (): Settings => normalizeSettings(read(SETTINGS_KEY));
export const loadRound = (questions: readonly Question[]): Round | null => normalizeRound(read(ROUND_KEY), questions);
export const loadProgress = (): Progress => normalizeProgress(read(PROGRESS_KEY));

/** null: the built-in catalog is in use. */
export function loadCatalog(): Catalog | null {
  const raw = read(CATALOG_KEY);
  if (raw === null) return null;
  try {
    return normalizeCatalog(raw);
  } catch (err) {
    console.warn('Stored catalog is unreadable, using the built-in one:', err);
    return null;
  }
}

/** All of them return false if the browser refuses, e.g. because the quota is used up. */
export const saveSettings = (settings: Settings): boolean => write(SETTINGS_KEY, settings);
export const saveRound = (round: Round | null): boolean => write(ROUND_KEY, round);
export const saveProgress = (progress: Progress): boolean => write(PROGRESS_KEY, progress);
export const saveCatalog = (catalog: Catalog | null): boolean => write(CATALOG_KEY, catalog);

function asObject(raw: unknown): Record<string, unknown> {
  return typeof raw === 'object' && raw !== null && !Array.isArray(raw) ? raw as Record<string, unknown> : {};
}

function strings(raw: unknown): string[] {
  return Array.isArray(raw) ? raw.filter((entry): entry is string => typeof entry === 'string') : [];
}

function isCount(raw: unknown): raw is number {
  return Number.isSafeInteger(raw) && (raw as number) >= 0;
}

function read(key: string): unknown {
  try {
    return JSON.parse(globalThis.localStorage?.getItem(key) ?? 'null');
  } catch {
    return null;
  }
}

/** null removes the entry. */
function write(key: string, value: unknown): boolean {
  try {
    if (value === null) globalThis.localStorage?.removeItem(key);
    else globalThis.localStorage?.setItem(key, JSON.stringify(value));
    return true;
  } catch (err) {
    console.warn('Saving failed:', err);
    return false;
  }
}
