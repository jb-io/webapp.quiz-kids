/** Turn over cards and find pairs. Searching is no mistake, so `onMistake` is never called. */
import { useEffect, useMemo, useRef } from 'react';

import { coverMemory, dealMemory, seedFor, turnMemory } from '../../core/board.ts';
import type { MemoryState } from '../../core/board.ts';
import { createRng } from '../../core/random.ts';
import type { MemoryQuestion } from '../../core/types.ts';
import type { KindProps } from './contract.ts';
import { Emoji, Grid, Stage, Tap, cls, useLive } from './parts.tsx';

/** Long enough to look at both wrong cards. */
const LOOK_MS = 1100;

export default function MemoryView({ question, seed, done, onSolved, onStep, say }: KindProps<MemoryQuestion>) {
  const cards = useMemo(() => dealMemory(question.pics, createRng(seedFor(seed, question.id))), [question, seed]);
  const { value: table, live, set } = useLive<MemoryState>(() => ({ open: [], found: [] }));
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const tap = (index: number) => {
    if (done) return;
    const { state, result } = turnMemory(cards, live.current, index);
    if (result === 'ignored') return;
    set(state);
    if (result === 'complete') { onSolved(); return; }
    say(cards[index].pic.name);
    if (result === 'pair') onStep();
    if (result === 'miss') timer.current = setTimeout(() => set(coverMemory(live.current)), LOOK_MS);
  };

  return (
    <Stage name="memory">
      <Grid count={cards.length} max={300}>
        {cards.map(({ pair, pic }, i) => {
          const found = done || table.found.includes(pair);
          const up = found || table.open.includes(i);
          return (
            <Tap
              key={i}
              className={cls('card', up && 'up')}
              aria-label={up ? pic.name : 'Verdeckte Karte'}
              disabled={done}
              data-pair={up ? undefined : pair}
              onTap={() => tap(i)}
            >
              <span className="card-in">
                <span className="tile back" aria-hidden>★</span>
                <span className={cls('tile', 'front', 'tinted', found && 'right')}><Emoji pic={pic} /></span>
              </span>
            </Tap>
          );
        })}
      </Grid>
    </Stage>
  );
}
