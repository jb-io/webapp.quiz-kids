/**
 * Domain types — the single source of truth, look here first.
 *
 * The players are four to five years old and cannot read: every text is read
 * aloud, every picture has a spoken name.
 *
 * Limits in the comments apply to the catalog; `difficulty.ts` goes beyond them.
 */

/** A picture the children see (`emoji`) and hear (`name`). */
export interface Pic {
  /** Exactly one emoji, Unicode Emoji 12 or older so that older tablets show it. */
  emoji: string;
  /** German noun without article, e.g. "Apfel". Read aloud and used as aria-label. */
  name: string;
}

interface QuestionBase {
  id: string;
  /** Short German sentence, shown and read aloud. At most about 60 characters. */
  prompt: string;
  /** Read aloud instead of `prompt` if the written form sounds wrong. */
  spoken?: string;
  /** 1: easy, about four years. 2: harder, about five years. */
  level: 1 | 2;
  /** Read aloud after the solution: one short, interesting sentence. */
  fact?: string;
}

/* ------------------------------------------------ tap one or more things */

/** Which number fits? `count`: count the pictures. `hear`: only the number is spoken. */
export interface NumberQuestion extends QuestionBase {
  type: 'number';
  mode: 'count' | 'hear';
  /** 1 to 10, also the right answer. */
  count: number;
  /** What to count; ignored by `hear`. */
  pic: Pic;
  /** Three or four different numbers, `count` among them. */
  options: number[];
}

/** a + b, both groups visible to count. The sum is at most 10. */
export interface AddQuestion extends QuestionBase {
  type: 'add';
  a: number;
  b: number;
  pic: Pic;
  /** Three or four different numbers, the sum among them. */
  options: number[];
}

/** Two groups of pictures: tap the one with more or fewer. */
export interface CompareQuestion extends QuestionBase {
  type: 'compare';
  pic: Pic;
  left: number;
  right: number;
  ask: 'more' | 'less';
}

/** Continue the row. */
export interface PatternQuestion extends QuestionBase {
  type: 'pattern';
  /** Four to seven pictures; the next one is wanted. */
  row: Pic[];
  answer: Pic;
  /** Two or three wrong pictures. */
  wrong: Pic[];
}

/** One picture does not belong to the others. */
export interface OddOneQuestion extends QuestionBase {
  type: 'oddone';
  /** Three pictures that belong together. */
  same: Pic[];
  odd: Pic;
}

/** Which picture rhymes with `word`? */
export interface RhymeQuestion extends QuestionBase {
  type: 'rhyme';
  word: Pic;
  answer: Pic;
  /** Two or three. */
  wrong: Pic[];
}

/** Who makes this noise? The noise is spoken. */
export interface NoiseQuestion extends QuestionBase {
  type: 'noise';
  /** Spoken, e.g. "Muh, muh!" */
  noise: string;
  answer: Pic;
  /** Two or three. */
  wrong: Pic[];
}

/** Tap all pictures that fit, e.g. everything that is red. */
export interface FindAllQuestion extends QuestionBase {
  type: 'findall';
  /** Three to five. */
  right: Pic[];
  /** Three to six. */
  wrong: Pic[];
}

/** Is the sentence true? Thumbs up or down. */
export interface YesNoQuestion extends QuestionBase {
  type: 'yesno';
  pic: Pic;
  correct: boolean;
}

/** Turn over cards and find pairs. */
export interface MemoryQuestion extends QuestionBase {
  type: 'memory';
  /** Three to six different pictures; each appears twice. */
  pics: Pic[];
}

/* ------------------------------------------------------------ drag things */

/** Drag the picture to its first letter. */
export interface LettersQuestion extends QuestionBase {
  type: 'letters';
  /** Three or four, all letters different. `letter` is upper case. */
  pairs: { letter: string; pic: Pic }[];
}

/** Drag every picture onto its shadow. */
export interface ShadowQuestion extends QuestionBase {
  type: 'shadow';
  /** Three to five with clearly different outlines. */
  pics: Pic[];
}

/** Sort the things into two or three places. */
export interface SortQuestion extends QuestionBase {
  type: 'sort';
  /** `pic` labels the place; two to four items each. */
  groups: { pic: Pic; items: Pic[] }[];
}

/** Put into order from left to right; stored in the correct order. */
export interface OrderQuestion extends QuestionBase {
  type: 'order';
  /** `size`: one and the same picture, drawn small to large. `story`: a sequence of events. */
  mode: 'size' | 'story';
  /** Three to five. With `size` all entries are equal. */
  items: Pic[];
}

/** Drag the pieces to their places in the picture. */
export interface JigsawQuestion extends QuestionBase {
  type: 'jigsaw';
  picture: PictureId;
  /** 2 or 3. */
  cols: number;
  /** 2 or 3. */
  rows: number;
}

/* ---------------------------------------------- gestures and drawn scenes */

/** Sliding puzzle with one empty field; tap or push the neighbouring tile. */
export interface SlideQuestion extends QuestionBase {
  type: 'slide';
  picture: PictureId;
  /** 2 or 3. */
  cols: number;
  /** 2 or 3. */
  rows: number;
  /** Number of moves away from the solution: 2 to 8. */
  moves: number;
}

/** Turn the hands to the given time. */
export interface ClockQuestion extends QuestionBase {
  type: 'clock';
  /** 1 to 12. */
  hour: number;
  minute: 0 | 30;
  /** What happens at this time, e.g. a bed. */
  pic: Pic;
}

/** Two almost equal pictures: tap the differences. */
export interface DifferencesQuestion extends QuestionBase {
  type: 'differences';
  scene: SceneId;
  /** How many of the built-in differences are used: 3 to 5. */
  count: number;
}

/** Lead the hero through the maze with a finger. The maze is built from `seed`. */
export interface MazeQuestion extends QuestionBase {
  type: 'maze';
  hero: Pic;
  goal: Pic;
  /** 4 to 8. */
  cols: number;
  /** 3 to 5. */
  rows: number;
  seed: number;
}

/** Tangled lines: which of the heroes reaches the goal? Built from `seed`. */
export interface TangleQuestion extends QuestionBase {
  type: 'tangle';
  /** Three or four. */
  heroes: Pic[];
  goal: Pic;
  /** Index into `heroes`. */
  answer: number;
  seed: number;
  /** Number of crossings plus one; only set by `difficulty.ts`. */
  knots?: number;
}

/** Connect the numbered dots in order. */
export interface DotsQuestion extends QuestionBase {
  type: 'dots';
  figure: FigureId;
}

/** Trace a letter or a digit with the finger. */
export interface TraceQuestion extends QuestionBase {
  type: 'trace';
  glyph: GlyphId;
}

export type Question =
  | NumberQuestion | AddQuestion | CompareQuestion | PatternQuestion | OddOneQuestion | RhymeQuestion
  | NoiseQuestion | FindAllQuestion | YesNoQuestion | MemoryQuestion
  | LettersQuestion | ShadowQuestion | SortQuestion | OrderQuestion | JigsawQuestion
  | SlideQuestion | ClockQuestion | DifferencesQuestion | MazeQuestion | TangleQuestion | DotsQuestion | TraceQuestion;

export type QuestionType = Question['type'];
export type QuestionOf<T extends QuestionType> = Extract<Question, { type: T }>;

/* ------------------------------------------------------- built-in drawings */

/** Drawn in `src/app/kinds/pictures.ts`; used by jigsaw and slide. */
export const PICTURE_IDS = ['farm', 'castle', 'rocket', 'underwater', 'train', 'dino'] as const;
export type PictureId = (typeof PICTURE_IDS)[number];

/** Drawn in `src/core/scenes.ts` together with the hit areas of the differences. */
export const SCENE_IDS = ['garden', 'beach', 'room', 'forest', 'winter', 'street'] as const;
export type SceneId = (typeof SCENE_IDS)[number];

/** Dots of `src/core/figures.ts`, 5 to 10 each. */
export const FIGURE_IDS = ['house', 'star', 'fish', 'boat', 'tree', 'kite'] as const;
export type FigureId = (typeof FIGURE_IDS)[number];

/** Stroke paths in `src/core/glyphs.ts`. */
export const GLYPH_IDS = ['A', 'E', 'I', 'L', 'M', 'O', 'S', 'T', '1', '2', '3', '4', '5', '7'] as const;
export type GlyphId = (typeof GLYPH_IDS)[number];

/* ------------------------------------------------------- catalog and state */

export interface Catalog {
  version: 1;
  title: string;
  questions: Question[];
}

/** 1 and 2: only these questions of the catalog. 3 and 4: all of them, made harder by `difficulty.ts`. */
export type TypeLevel = 1 | 2 | 3 | 4;

export interface Settings {
  /** Questions per round. */
  length: 5 | 8 | 12;
  /** 1: only easy ones, 2: only harder ones, 0: mixed. */
  level: 0 | 1 | 2;
  /** Types with a level of their own; it replaces `level`. */
  typeLevels: Partial<Record<QuestionType, TypeLevel>>;
  sound: boolean;
  /** Reads every prompt aloud without being asked. */
  autoSpeak: boolean;
  /** Types the parents switched off. */
  disabledTypes: QuestionType[];
  /** Single questions the parents switched off. */
  disabledIds: string[];
}

/** A running round; survives a reload. */
export interface Round {
  ids: string[];
  /** Index of the current question; equals `ids.length` when finished. */
  position: number;
  seed: number;
  /** Set if the children chose a single kind of game. */
  only: QuestionType | null;
}

/** What the team has collected on this device. */
export interface Progress {
  /** How often each question was solved: rarely played ones come first. */
  solved: Record<string, number>;
  /** One star per solved question. */
  stars: number;
  /** One sticker (an emoji) per finished round, in order of arrival. */
  stickers: string[];
}
