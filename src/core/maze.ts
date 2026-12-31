/** Mazes built from a seed: exactly one way between any two fields. */
import { createRng, shuffle } from './random.ts';

export interface Maze {
  cols: number;
  rows: number;
  /** Fields that can be reached directly, by field index (`row * cols + col`). */
  open: number[][];
  start: number;
  goal: number;
}

export const isOpen = (maze: Maze, a: number, b: number) => maze.open[a].includes(b);

function around(cols: number, rows: number, field: number): number[] {
  const col = field % cols;
  const row = Math.floor(field / cols);
  return [
    ...(col > 0 ? [field - 1] : []), ...(col < cols - 1 ? [field + 1] : []),
    ...(row > 0 ? [field - cols] : []), ...(row < rows - 1 ? [field + cols] : []),
  ];
}

/** The only way from one field to another, both included. */
export function wayBetween(maze: Maze, from: number, to: number): number[] {
  const before = new Map<number, number>([[from, from]]);
  const queue = [from];
  for (const field of queue) {
    if (field === to) break;
    for (const next of maze.open[field]) {
      if (!before.has(next)) { before.set(next, field); queue.push(next); }
    }
  }
  const way = [to];
  while (way[0] !== from) way.unshift(before.get(way[0])!);
  return way;
}

/** The hero starts on the left, the goal is the field on the right with the longest way. */
export function buildMaze(cols: number, rows: number, seed: number): Maze {
  const rng = createRng(seed);
  const open: number[][] = Array.from({ length: cols * rows }, () => []);
  const start = Math.floor(rng() * rows) * cols;
  const seen = new Set([start]);
  const stack = [start];
  while (stack.length) {
    const field = stack[stack.length - 1];
    const next = shuffle(around(cols, rows, field), rng).find((f) => !seen.has(f));
    if (next === undefined) { stack.pop(); continue; }
    open[field].push(next);
    open[next].push(field);
    seen.add(next);
    stack.push(next);
  }
  const maze: Maze = { cols, rows, open, start, goal: start };
  const right = Array.from({ length: rows }, (_, row) => row * cols + cols - 1);
  const length = (field: number) => wayBetween(maze, start, field).length;
  maze.goal = right.reduce((best, field) => (length(field) > length(best) ? field : best));
  return maze;
}

/**
 * Where the hero goes when the finger is at `finger` (in fields, 0.5 is the
 * center of the first one): step by step through open ways as long as that
 * brings it closer. Walls simply stop it, a far away finger is ignored.
 */
export function follow(maze: Maze, from: number, finger: { x: number; y: number }, reach = 1.8): number {
  const away = (field: number) =>
    Math.hypot((field % maze.cols) + 0.5 - finger.x, Math.floor(field / maze.cols) + 0.5 - finger.y);
  let field = from;
  if (away(field) > reach) return field;
  for (;;) {
    const next = maze.open[field].reduce((best, f) => (away(f) < away(best) ? f : best), field);
    // A little more than half way: no trembling on the border of two fields.
    if (next === field || away(next) > away(field) - 0.08) return field;
    field = next;
  }
}
