/** Tap all pictures that fit. The dots show how many there are and how many are still missing. */
import { useMemo } from 'react';

import { seedFor } from '../../core/board.ts';
import { createRng, shuffle } from '../../core/random.ts';
import type { FindAllQuestion } from '../../core/types.ts';
import type { KindProps } from './contract.ts';
import { Emoji, Grid, Stage, Tap, cls, useLive, useWobble } from './parts.tsx';

export default function FindAllView({ question, seed, done, hint, onSolved, onMistake, onStep, say }: KindProps<FindAllQuestion>) {
  const { right, wrong, id } = question;
  const cards = useMemo(
    () => shuffle([...right.map((pic) => ({ pic, fits: true })), ...wrong.map((pic) => ({ pic, fits: false }))], createRng(seedFor(seed, id))),
    [right, wrong, seed, id],
  );
  const { value: found, live, set } = useLive<number[]>(() => []);
  const { wrong: shaking, wobble } = useWobble();

  const tap = (index: number) => {
    const { pic, fits } = cards[index];
    if (done || live.current.length === right.length) return;
    if (!fits) { wobble(`${index}`); say(pic.name); onMistake(); return; }
    if (live.current.includes(index)) { say(pic.name); return; }
    set([...live.current, index]);
    if (live.current.length === right.length) onSolved();
    else { say(pic.name); onStep(); }
  };

  const missing = done ? 0 : right.length - found.length;
  return (
    <Stage name="findall">
      <div className="tally" role="img" aria-label={`Noch ${missing}`}>
        {right.map((_, i) => <span key={i} className={cls('dot', i < right.length - missing && 'full')} />)}
      </div>
      <Grid count={cards.length} max={300}>
        {cards.map(({ pic, fits }, i) => {
          const got = fits && (done || found.includes(i));
          return (
            <Tap
              key={i}
              className={cls('tile', 'option', 'tinted', got && 'right', shaking === `${i}` && 'wrong', done && !fits && 'faded', fits && !got && hint && 'hint')}
              aria-label={pic.name}
              aria-pressed={got}
              disabled={done}
              data-right={fits && !got ? '' : undefined}
              onTap={() => tap(i)}
            >
              <Emoji pic={pic} />
            </Tap>
          );
        })}
      </Grid>
    </Stage>
  );
}
