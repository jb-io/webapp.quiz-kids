/** Bring every picture to its first letter. */
import { useMemo } from 'react';

import { seedFor } from '../../core/board.ts';
import { createRng, shuffleAway } from '../../core/random.ts';
import { letterText } from '../../core/spoken.ts';
import type { LettersQuestion } from '../../core/types.ts';
import Board from './Board.tsx';
import type { Zone } from './Board.tsx';
import type { KindProps } from './contract.ts';
import { Stage } from './parts.tsx';

export default function LettersView({ question, seed, ...rules }: KindProps<LettersQuestion>) {
  const pieces = useMemo(() => {
    const ordered = question.pairs.map(({ letter, pic }) => ({ id: `p-${letter}`, pic, goal: letter }));
    return shuffleAway(ordered, createRng(seedFor(seed, question.id)), (p) => p.id);
  }, [question, seed]);
  const zones: Zone[] = question.pairs.map(({ letter }) => ({
    id: letter,
    name: letter,
    spoken: letter,
    render: (inside) => <span className="letter-box"><span className="glyph">{letter}</span><span className="slot">{inside}</span></span>,
  }));
  return (
    <Stage name="letters">
      <Board {...rules} pieces={pieces} zones={zones} layout={(all) => all} placedText={(p) => letterText(p.goal, p.pic.name)} />
    </Stage>
  );
}
