/** Lines that a finger follows: letters, tangled lines. All in drawing units. */

export type Point = [x: number, y: number];

export const distance = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Turns an SVG path of absolute M, L and C commands into points. */
export function flatten(d: string): Point[] {
  const out: Point[] = [];
  for (const [, command, rest] of d.matchAll(/([MLC])([^MLC]*)/g)) {
    const v = (rest.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
    if (command !== 'C') {
      for (let i = 0; i < v.length; i += 2) out.push([v[i], v[i + 1]]);
      continue;
    }
    for (let i = 0; i < v.length; i += 6) {
      const [x0, y0] = out[out.length - 1];
      const [x1, y1, x2, y2, x3, y3] = v.slice(i, i + 6);
      for (let s = 1; s <= 24; s += 1) {
        const t = s / 24;
        const u = 1 - t;
        out.push([
          u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3,
          u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3,
        ]);
      }
    }
  }
  return out;
}

/** Same line with points in equal distances of about `step`; both ends stay exact. */
export function resample(points: readonly Point[], step: number): Point[] {
  const lengths = [0];
  for (let i = 1; i < points.length; i += 1) lengths.push(lengths[i - 1] + distance(points[i - 1], points[i]));
  const total = lengths[lengths.length - 1];
  const count = Math.max(1, Math.round(total / step));
  const out: Point[] = [];
  let k = 0;
  for (let i = 0; i <= count; i += 1) {
    const want = (total * i) / count;
    while (k < points.length - 2 && lengths[k + 1] < want) k += 1;
    const part = lengths[k + 1] - lengths[k];
    const t = part === 0 ? 0 : (want - lengths[k]) / part;
    const [a, b] = [points[k], points[k + 1] ?? points[k]];
    out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
  }
  return out;
}

/**
 * Moves the progress on `line` (an index) towards the finger. Only the next
 * `reach` points count, so nobody can jump across: neither from the start of
 * an O to its end nor past the turning point of an M. Never goes backwards.
 * A finger further ahead than that has to come back to where the paint ends.
 */
export function advance(line: readonly Point[], progress: number, finger: Point, tolerance: number, reach: number): number {
  let best = progress;
  let shortest = Infinity;
  for (let i = progress; i <= Math.min(line.length - 1, progress + reach); i += 1) {
    const d = distance(line[i], finger);
    if (d < shortest) { shortest = d; best = i; }
  }
  const ahead = best === progress + reach && best < line.length - 1;
  return shortest <= tolerance && !ahead ? best : progress;
}

const short = (value: number) => Number(value.toFixed(2));

export const toPath = (points: readonly Point[]) => (points.length ? `M${points.map(([x, y]) => `${short(x)} ${short(y)}`).join('L')}` : '');

/** Every `every`-th point and always the last one. */
export const thin = (points: readonly Point[], every: number) => points.filter((_, i) => i % every === 0 || i === points.length - 1);
