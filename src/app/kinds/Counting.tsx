/** Things to count: every tapped one gets the next number, spoken and written. */
import { useMemo } from 'react';

import { countWord, jitter, seedFor } from '../../core/board.ts';
import { createRng } from '../../core/random.ts';
import type { Pic } from '../../core/types.ts';
import { Emoji, Grid, Tap, cls, useLive, vars } from './parts.tsx';

/** Shared by all heaps of a question, so that counting runs on from one to the next. */
export function useCounting(done: boolean, say: (text: string) => void) {
  const { value: counted, live, set } = useLive<string[]>(() => []);
  const count = (id: string) => {
    if (done) return;
    if (!live.current.includes(id)) set([...live.current, id]);
    say(countWord(live.current.indexOf(id) + 1));
  };
  return { counted, count };
}

interface HeapProps {
  /** Distinguishes several heaps. */
  id: string;
  pic: Pic;
  count: number;
  /** Makes room for this many, so that two heaps get things of equal size. */
  room?: number;
  seed: number;
  max?: number;
  /** Full rows of five, if there is enough width: easier to count. */
  fives?: boolean;
  /** Without it the things are only a picture. */
  counting?: ReturnType<typeof useCounting>;
}

/** Loosely spread, in rows of at most five, twice as many for large heaps. */
export function Heap({ id, pic, count, room = count, seed, max = 230, fives, counting }: HeapProps) {
  const offsets = useMemo(() => jitter(count, createRng(seedFor(seed, id))), [count, seed, id]);
  return (
    <Grid count={room} max={max} minCols={fives ? 5 : undefined} maxCols={room > 10 ? 10 : 5} gapShare={0.008} className="heap">
      {offsets.map(({ x, y }, i) => {
        const key = `${id}${i}`;
        const place = vars({ '--dx': x, '--dy': y });
        if (!counting) return <span key={key} className="thing" style={place}><Emoji pic={pic} /></span>;
        const number = counting.counted.indexOf(key) + 1;
        return (
          <Tap key={key} className={cls('thing', number > 0 && 'counted')} style={place} aria-label={pic.name} onTap={() => counting.count(key)}>
            <Emoji pic={pic} />
            {number > 0 && <span className="badge">{number}</span>}
          </Tap>
        );
      })}
    </Grid>
  );
}

/** Answers for "how many": ascending, like on a number line. */
export function numberOptions(options: number[], right: number) {
  return [...options].sort((a, b) => a - b).map((n) => ({
    id: `${n}`, name: countWord(n), face: <span className="glyph">{n}</span>, right: n === right,
  }));
}
