/** Put into order: from small to large, or a story from beginning to end. */
import { useMemo } from 'react';

import { countWord, seedFor, sizeShare } from '../../core/board.ts';
import { createRng, shuffleAway } from '../../core/random.ts';
import type { OrderQuestion } from '../../core/types.ts';
import Board from './Board.tsx';
import type { Piece, Zone } from './Board.tsx';
import type { KindProps } from './contract.ts';
import { Grid, Stage, vars } from './parts.tsx';

export default function OrderView({ question, seed, ...rules }: KindProps<OrderQuestion>) {
  const { items, mode, id } = question;
  const bySize = mode === 'size';
  const pieces = useMemo(() => {
    const ordered: Piece[] = items.map((pic, i) => ({ id: `p${i}`, pic, goal: `o${i}`, scale: bySize ? sizeShare(i, items.length) : 1 }));
    return shuffleAway(ordered, createRng(seedFor(seed, id)), (p) => p.id);
  }, [items, bySize, seed, id]);

  const zones: Zone[] = items.map((pic, i) => ({
    id: `o${i}`,
    name: `Platz ${countWord(i + 1)}`,
    spoken: bySize ? undefined : countWord(i + 1),
    render: (inside) => (bySize ? (
      <span className="stair" style={vars({ '--step': i })}>
        {inside.length > 0 ? inside
          : <span className="face" style={vars({ '--scale': sizeShare(i, items.length) })}><span className="emoji shadow" aria-hidden>{pic.emoji}</span></span>}
        <span className="step" />
      </span>
    ) : (
      <>
        {inside}
        <span className={inside.length > 0 ? 'badge' : 'glyph'}>{i + 1}</span>
      </>
    )),
  }));
  return (
    <Stage name={bySize ? 'size' : 'story'}>
      <Board
        {...rules}
        pieces={pieces}
        zones={zones}
        speakPieces={!bySize}
        layout={(all) => (bySize ? all : <Grid count={all.length} minCols={all.length} max={300} gapShare={0.036}>{all}</Grid>)}
      />
    </Stage>
  );
}
