/**
 * Sliding puzzle. A board lists the tile on every field; tile `n` belongs on
 * field `n`, the last one is missing (`gap`). All distances to the solution
 * are known, so the way out can be shown wherever the children have got to.
 */
import { createRng } from './random.ts';

export type Board = readonly number[];

export const gapOf = (board: Board) => board.length - 1;
export const isSolved = (board: Board) => board.every((tile, field) => tile === field);

/** Fields next to the gap, i.e. whose tile can move. */
export function movable(board: Board, cols: number): number[] {
  const gap = board.indexOf(gapOf(board));
  const rows = board.length / cols;
  const col = gap % cols;
  const row = Math.floor(gap / cols);
  return [
    ...(col > 0 ? [gap - 1] : []), ...(col < cols - 1 ? [gap + 1] : []),
    ...(row > 0 ? [gap - cols] : []), ...(row < rows - 1 ? [gap + cols] : []),
  ];
}

/** Pushes the tile on `field` into the gap. */
export function push(board: Board, field: number): Board {
  const next = [...board];
  const gap = board.indexOf(gapOf(board));
  [next[gap], next[field]] = [next[field], next[gap]];
  return next;
}

/** Number of set bits of 0 to 511. */
const BITS = Uint8Array.from({ length: 512 }, (_, value) => value.toString(2).replaceAll('0', '').length);

/** Position of an arrangement among all of them, a dense array index. */
function rank(board: ArrayLike<number>, from = 0, count = board.length): number {
  let out = 0;
  let used = 0;
  for (let i = 0; i < count; i += 1) {
    const tile = board[from + i];
    const bit = 1 << tile;
    // How many smaller tiles are still to come.
    out = out * (count - i) + tile - BITS[used & (bit - 1)];
    used |= bit;
  }
  return out;
}

const tables = new Map<string, Uint8Array>();

/** Moves to the solution plus one for every board; 0 marks unsolvable ones. */
function distances(cols: number, rows: number): Uint8Array {
  const key = `${cols}x${rows}`;
  const known = tables.get(key);
  if (known) return known;
  const count = cols * rows;
  let size = 1;
  for (let i = 2; i <= count; i += 1) size *= i;
  const table = new Uint8Array(size);
  // All boards one after the other in a single array: 3x3 has 181440 of them.
  const queue = new Uint8Array((size / 2) * count);
  for (let i = 0; i < count; i += 1) queue[i] = i;
  table[rank(queue, 0, count)] = 1;
  const steps = Array.from({ length: count }, (_, gap) => movable(Array.from({ length: count }, (__, i) => (i === gap ? count - 1 : 0)), cols));
  let end = count;
  for (let at = 0; at < end; at += count) {
    const reached = table[rank(queue, at, count)];
    let gap = 0;
    while (queue[at + gap] !== count - 1) gap += 1;
    for (const field of steps[gap]) {
      // Written behind the end first, kept only if the board is new.
      if (end === queue.length) break;
      for (let i = 0; i < count; i += 1) queue[end + i] = queue[at + i];
      queue[end + gap] = queue[at + field];
      queue[end + field] = count - 1;
      const other = rank(queue, end, count);
      if (!table[other]) { table[other] = reached + 1; end += count; }
    }
  }
  tables.set(key, table);
  return table;
}

/** Length of the shortest solution. */
export const movesLeft = (board: Board, cols: number) => distances(cols, board.length / cols)[rank(board)] - 1;

/** The field whose tile to push next on a shortest way; null if solved. */
export function nextMove(board: Board, cols: number): number | null {
  const left = movesLeft(board, cols);
  if (left <= 0) return null;
  return movable(board, cols).find((field) => movesLeft(push(board, field), cols) === left - 1) ?? null;
}

/** Walks can end in a corner from where every move leads back; then another one is tried. */
const WALKS = 30;

/** A board `moves` away from the solution, or less if the puzzle has none that far. */
export function shuffled(cols: number, rows: number, moves: number, seed: number): Board {
  const rng = createRng(seed);
  let farthest: Board = [];
  let reached = 0;
  for (let walk = 0; walk < WALKS && reached < moves; walk += 1) {
    let board: Board = Array.from({ length: cols * rows }, (_, i) => i);
    let steps = 0;
    while (steps < moves) {
      const away = movable(board, cols).map((field) => push(board, field)).filter((b) => movesLeft(b, cols) === steps + 1);
      if (!away.length) break;
      board = away[Math.floor(rng() * away.length)];
      steps += 1;
    }
    if (steps > reached) { farthest = board; reached = steps; }
  }
  return farthest;
}
