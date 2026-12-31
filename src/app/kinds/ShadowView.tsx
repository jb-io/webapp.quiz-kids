/** Bring every picture to its shadow. */
import { useMemo } from 'react';

import { seedFor } from '../../core/board.ts';
import { createRng, shuffleAway } from '../../core/random.ts';
import type { ShadowQuestion } from '../../core/types.ts';
import Board from './Board.tsx';
import type { Zone } from './Board.tsx';
import type { KindProps } from './contract.ts';
import { Grid, Stage } from './parts.tsx';

export default function ShadowView({ question, seed, ...rules }: KindProps<ShadowQuestion>) {
  const pieces = useMemo(() => {
    const ordered = question.pics.map((pic, i) => ({ id: `p${i}`, pic, goal: `s${i}` }));
    return shuffleAway(ordered, createRng(seedFor(seed, question.id)), (p) => p.id);
  }, [question, seed]);
  const zones: Zone[] = question.pics.map((pic, i) => ({
    id: `s${i}`,
    name: 'Schatten',
    render: (inside) => (inside.length > 0 ? inside : <span className="emoji shadow" aria-hidden>{pic.emoji}</span>),
  }));
  return (
    <Stage name="shadow">
      <Board {...rules} pieces={pieces} zones={zones} layout={(all) => <Grid count={all.length} max={300}>{all}</Grid>} />
    </Stage>
  );
}
