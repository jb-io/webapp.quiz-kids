/** Name, symbol and tile color of every question type, in the order of the selection page. */
import type { QuestionType } from './types.ts';

export interface TypeLabel {
  /** German, read aloud when the tile is tapped. */
  name: string;
  emoji: string;
  /** Tile color: dark enough for white text. */
  color: string;
}

export const TYPE_LABELS: Record<QuestionType, TypeLabel> = {
  jigsaw: { name: 'Puzzle', emoji: '🧩', color: '#2f7d4f' },
  slide: { name: 'Schiebepuzzle', emoji: '🔀', color: '#1f6f9c' },
  letters: { name: 'Anfangsbuchstaben', emoji: '🔤', color: '#b8433a' },
  clock: { name: 'Uhr stellen', emoji: '⏰', color: '#7a4fb5' },
  add: { name: 'Zusammenzählen', emoji: '➕', color: '#1d7a78' },
  number: { name: 'Zahlen finden', emoji: '🔢', color: '#a8540f' },
  differences: { name: 'Unterschiede suchen', emoji: '🔍', color: '#b03a72' },
  maze: { name: 'Labyrinth', emoji: '🐭', color: '#4a6b1f' },
  tangle: { name: 'Fadensalat', emoji: '🧶', color: '#b8433a' },
  memory: { name: 'Paare finden', emoji: '🃏', color: '#1f6f9c' },
  shadow: { name: 'Schattenbilder', emoji: '👤', color: '#4d5570' },
  sort: { name: 'Einsortieren', emoji: '🧺', color: '#a8540f' },
  order: { name: 'Reihenfolge', emoji: '🐣', color: '#2f7d4f' },
  pattern: { name: 'Muster', emoji: '🔴', color: '#7a4fb5' },
  oddone: { name: 'Was passt nicht?', emoji: '🤔', color: '#1d7a78' },
  findall: { name: 'Alle finden', emoji: '👆', color: '#b03a72' },
  compare: { name: 'Mehr oder weniger', emoji: '🍒', color: '#b8433a' },
  rhyme: { name: 'Reime', emoji: '🎵', color: '#7a4fb5' },
  noise: { name: 'Wer macht das Geräusch?', emoji: '🐮', color: '#4a6b1f' },
  dots: { name: 'Punkte verbinden', emoji: '✨', color: '#1f6f9c' },
  trace: { name: 'Nachspuren', emoji: '✏️', color: '#a8540f' },
  yesno: { name: 'Stimmt das?', emoji: '👍', color: '#2f7d4f' },
};

export const QUESTION_TYPES = Object.keys(TYPE_LABELS) as QuestionType[];
