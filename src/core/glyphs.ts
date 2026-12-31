/**
 * Stroke paths of the letters and digits, 100 units high, in the order and
 * direction children learn at German primary schools (printed letters):
 * downstrokes first, crossbars last, round letters counter-clockwise.
 */
import { flatten, resample } from './path.ts';
import type { Point } from './path.ts';
import type { GlyphId } from './types.ts';

interface Glyph { width: number; strokes: string[]; }

export const GLYPH_HEIGHT = 100;

export const GLYPHS: Record<GlyphId, Glyph> = {
  A: { width: 76, strokes: ['M38 0L0 100', 'M38 0L76 100', 'M14 66L62 66'] },
  E: { width: 58, strokes: ['M0 0L0 100', 'M0 0L58 0', 'M0 50L50 50', 'M0 100L58 100'] },
  I: { width: 0, strokes: ['M0 0L0 100'] },
  L: { width: 58, strokes: ['M0 0L0 100L58 100'] },
  M: { width: 88, strokes: ['M0 0L0 100', 'M0 0L44 62L88 0L88 100'] },
  O: { width: 80, strokes: ['M40 0C18 0 0 22 0 50C0 78 18 100 40 100C62 100 80 78 80 50C80 22 62 0 40 0'] },
  S: { width: 70, strokes: ['M66 17C60 5 49 0 36 0C16 0 4 11 4 26C4 42 18 47 36 50C56 53 70 59 70 75C70 91 54 100 36 100C18 100 6 94 0 82'] },
  T: { width: 70, strokes: ['M35 0L35 100', 'M0 0L70 0'] },
  1: { width: 36, strokes: ['M0 32L36 0L36 100'] },
  2: { width: 66, strokes: ['M2 26C2 10 16 0 33 0C52 0 64 11 64 28C64 50 38 68 0 100L66 100'] },
  3: { width: 66, strokes: ['M3 13C9 4 20 0 32 0C50 0 60 10 60 23C60 37 48 47 26 47C52 47 66 57 66 73C66 90 52 100 32 100C18 100 6 95 0 84'] },
  4: { width: 74, strokes: ['M42 0L0 66L74 66', 'M52 34L52 100'] },
  5: { width: 66, strokes: ['M12 0L8 46C16 40 24 38 34 38C54 38 66 50 66 68C66 87 52 100 32 100C18 100 8 96 0 87', 'M12 0L62 0'] },
  7: { width: 66, strokes: ['M0 0L66 0L22 100', 'M20 52L66 52'] },
};

/** The strokes as points in distances of one unit. */
export const glyphStrokes = (id: GlyphId): Point[][] => GLYPHS[id].strokes.map((d) => resample(flatten(d), 1));
