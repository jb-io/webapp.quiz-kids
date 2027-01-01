/** Pure helpers of the tap and drag views: arrangement, sizes, memory rules. */
import { shuffle } from './random.ts';
import type { Rng } from './random.ts';
import type { Pic } from './types.ts';

/**
 * Mixes the question into the seed of the round. Without it, the right answer
 * would sit in the same place in every question of a round.
 */
export function seedFor(seed: number, id: string): number {
  let hash = seed >>> 0;
  for (const char of id) hash = Math.imul(hash ^ char.codePointAt(0)!, 0x01000193) >>> 0;
  return hash;
}

/* ------------------------------------------------------------------ sizes */

export interface FitOptions {
  count: number;
  width: number;
  height: number;
  gap: number;
  /** Largest useful cell. */
  max: number;
  minCols?: number;
  maxCols?: number;
}

export interface Fit { cols: number; rows: number; size: number; }

/** Smallest tappable size, like `--tap` in base.css. */
const MIN_TAP = 72;

/**
 * Largest square cells with which `count` things fill the area. Rows of similar
 * length win over slightly larger cells: a lonely last thing looks special.
 */
export function fitGrid({ count, width, height, gap, max, minCols = 1, maxCols = count }: FitOptions): Fit {
  const n = Math.max(1, count);
  const last = Math.max(1, Math.min(n, maxCols));
  let best: Fit | null = null;
  let bestScore = -1;
  for (let cols = Math.min(minCols, last); cols <= last; cols += 1) {
    const rows = Math.ceil(n / cols);
    const size = Math.max(0, Math.floor(Math.min(max, (width - gap * (cols - 1)) / cols, (height - gap * (rows - 1)) / rows)));
    const score = (size < MIN_TAP ? 0.5 : 1) * size * (1 - (0.25 * (cols * rows - n)) / cols);
    if (score > bestScore || (score === bestScore && rows < best!.rows)) {
      best = { cols, rows, size };
      bestScore = score;
    }
  }
  return best!;
}

/** Shares of the full size, clearly growing from the smallest (index 0) to 1. */
export function sizeShare(index: number, count: number): number {
  if (count <= 1) return 1;
  const smallest = count > 4 ? 0.34 : 0.4;
  return smallest + ((1 - smallest) * index) / (count - 1);
}

/** Small offsets (shares of a cell, at most ±`reach`), so that things to count do not stand in rank and file. */
export function jitter(count: number, rng: Rng, reach = 0.08): { x: number; y: number }[] {
  const one = () => (rng() * 2 - 1) * reach;
  return Array.from({ length: count }, () => ({ x: one(), y: one() }));
}

/* ----------------------------------------------------------------- spoken */

const COUNT_WORDS = ['null', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn',
  'elf', 'zwölf', 'dreizehn', 'vierzehn', 'fünfzehn', 'sechzehn', 'siebzehn', 'achtzehn', 'neunzehn', 'zwanzig'];

/** Written out: voices read single digits less reliably. */
export function countWord(n: number): string {
  return COUNT_WORDS[n] ?? String(n);
}

/* ----------------------------------------------------------------- memory */

export interface MemoryCard { pair: number; pic: Pic; }
/** `open`: face up but not yet a pair, at most two. */
export interface MemoryState { open: number[]; found: number[]; }
export type MemoryResult = 'ignored' | 'opened' | 'miss' | 'pair' | 'complete';

export function dealMemory(pics: readonly Pic[], rng: Rng): MemoryCard[] {
  return shuffle(pics.flatMap((pic, pair) => [{ pair, pic }, { pair, pic }]), rng);
}

/**
 * Turns over one card. While two wrong cards lie open every tap is ignored,
 * so hasty fingers cannot open a third one; `coverMemory` ends that state.
 */
export function turnMemory(cards: readonly MemoryCard[], state: MemoryState, index: number): { state: MemoryState; result: MemoryResult } {
  const card = cards[index];
  if (!card || state.open.length > 1 || state.open.includes(index) || state.found.includes(card.pair)) {
    return { state, result: 'ignored' };
  }
  if (state.open.length === 0) return { state: { ...state, open: [index] }, result: 'opened' };
  if (cards[state.open[0]].pair !== card.pair) return { state: { ...state, open: [...state.open, index] }, result: 'miss' };
  const found = [...state.found, card.pair];
  return { state: { open: [], found }, result: found.length * 2 === cards.length ? 'complete' : 'pair' };
}

/** Covers two wrong cards again. */
export function coverMemory(state: MemoryState): MemoryState {
  return state.open.length > 1 ? { ...state, open: [] } : state;
}
