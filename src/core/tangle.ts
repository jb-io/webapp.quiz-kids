/** Tangled lines built from a seed: which hero ends where? */
import type { Point } from './path.ts';
import { createRng, shuffle } from './random.ts';
import type { Pic } from './types.ts';

/** Nobody wants to get there. */
export const DEAD_ENDS: readonly Pic[] = [
  { emoji: '📦', name: 'Kiste' }, { emoji: '🕸️', name: 'Spinnennetz' }, { emoji: '🌵', name: 'Kaktus' }, { emoji: '🌧️', name: 'Regenwolke' },
];

export interface Tangle {
  /** Per line its lane (0 is on top) at every knot, first start, last end. */
  lanes: number[][];
}

/** So many points where lines can change their lane, both ends included. */
const KNOTS = 5;

/** All ways to swap neighbours at the same time, at least one pair. */
function swaps(count: number): number[][] {
  const out: number[][] = [];
  const add = (from: number, chosen: number[]) => {
    if (chosen.length) out.push(chosen);
    for (let i = from; i < count - 1; i += 1) add(i + 2, [...chosen, i]);
  };
  add(0, []);
  return out;
}

/**
 * Only neighbours cross, never in the same way twice in a row: every crossing
 * stays readable. Every pair of neighbouring lanes crosses somewhere, so no part
 * lies apart, and the searched line ends in another lane than it starts.
 */
export function buildTangle(count: number, answer: number, seed: number, knots = KNOTS): Tangle {
  const rng = createRng(seed);
  const ways = swaps(count);
  for (;;) {
    const lanes = Array.from({ length: count }, (_, i) => [i]);
    let last: number[] | null = null;
    const crossed = new Set<number>();
    for (let knot = 1; knot < knots; knot += 1) {
      const swap: number[] = shuffle(ways.filter((w) => w !== last), rng)[0];
      last = swap;
      swap.forEach((lane) => crossed.add(lane));
      for (const line of lanes) {
        const lane = line[knot - 1];
        line.push(swap.includes(lane) ? lane + 1 : swap.includes(lane - 1) ? lane - 1 : lane);
      }
    }
    const mine = lanes[answer];
    if (crossed.size === count - 1 && mine[knots - 1] !== mine[0]) return { lanes };
  }
}

/** The line as points in a box; lanes are spread evenly over the height. */
export function linePoints(lanes: readonly number[], count: number, width: number, height: number): Point[] {
  const y = (lane: number) => ((lane + 0.5) / count) * height;
  const part = width / (lanes.length - 1);
  const out: Point[] = [[0, y(lanes[0])]];
  for (let k = 1; k < lanes.length; k += 1) {
    const [from, to] = [y(lanes[k - 1]), y(lanes[k])];
    for (let s = 1; s <= 30; s += 1) {
      const t = s / 30;
      out.push([(k - 1 + t) * part, from + (to - from) * t * t * (3 - 2 * t)]);
    }
  }
  return out;
}
