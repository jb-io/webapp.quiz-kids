/** Sort things into two or three places. */
import { useMemo } from 'react';

import { seedFor } from '../../core/board.ts';
import { createRng, shuffleAway } from '../../core/random.ts';
import type { SortQuestion } from '../../core/types.ts';
import Board from './Board.tsx';
import type { Zone } from './Board.tsx';
import type { KindProps } from './contract.ts';
import { Emoji, Grid, Stage } from './parts.tsx';

export default function SortView({ question, seed, ...rules }: KindProps<SortQuestion>) {
  const pieces = useMemo(() => {
    const ordered = question.groups.flatMap(({ items }, g) => items.map((pic, i) => ({ id: `p${g}-${i}`, pic, goal: `g${g}` })));
    return shuffleAway(ordered, createRng(seedFor(seed, question.id)), (p) => p.goal);
  }, [question, seed]);
  const zones: Zone[] = question.groups.map(({ pic, items }, g) => ({
    id: `g${g}`,
    name: pic.name,
    spoken: pic.name,
    render: (inside) => (
      <span className="place">
        <span className="sign-post"><Emoji pic={pic} /></span>
        <Grid count={items.length} max={150} gapShare={0.02} className="shelf">
          {items.map((_, i) => inside[i] ?? <span key={i} className="slot" />)}
        </Grid>
      </span>
    ),
  }));
  return (
    <Stage name="sort">
      <Board {...rules} pieces={pieces} zones={zones} layout={(all) => all} />
    </Stage>
  );
}
