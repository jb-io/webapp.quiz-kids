/** One question above, a row of answers below, exactly one is right. */
import { useMemo } from 'react';
import type { ReactNode } from 'react';

import { seedFor } from '../../core/board.ts';
import { createRng, shuffle } from '../../core/random.ts';
import type { Pic } from '../../core/types.ts';
import type { KindProps } from './contract.ts';
import { Emoji, Grid, Tap, cls, useLive, useWobble } from './parts.tsx';

export interface Option {
  id: string;
  /** Read aloud and used as aria-label. */
  name: string;
  face: ReactNode;
  right: boolean;
  /** Pictures get a tinted card, otherwise white ones (milk, candle) vanish. */
  picture?: boolean;
}

type Rules = Pick<KindProps, 'done' | 'onSolved' | 'onMistake' | 'say'>;

/** The rules of "exactly one is right", for any look of the answers. */
export function usePick({ done, onSolved, onMistake, say }: Rules) {
  const { wrong, wobble } = useWobble();
  const { live, set } = useLive(() => false);
  const pick = (id: string, right: boolean, name: string) => {
    if (done || live.current) return;
    if (right) {
      set(true);
      onSolved(); // the page praises, so the name is not read aloud
    } else {
      wobble(id);
      say(name); // before onMistake: speaking interrupts what is being said
      onMistake();
    }
  };
  return { wrong, pick };
}

/** The answers as large cards. */
export function Options({ options, max, ...rules }: { options: Option[]; max?: number; hint: boolean } & Rules) {
  const { wrong, pick } = usePick(rules);
  const { done, hint } = rules;
  return (
    <Grid count={options.length} max={max} className="options">
      {options.map(({ id, name, face, right, picture }) => (
        <Tap
          key={id}
          className={cls('tile', 'option', picture && 'tinted', wrong === id && 'wrong', done && right && 'right', done && !right && 'faded', !done && hint && right && 'hint')}
          aria-label={name}
          disabled={done}
          data-right={right && !done ? '' : undefined}
          onTap={() => pick(id, right, name)}
        >
          {face}
        </Tap>
      ))}
    </Grid>
  );
}

/** Shuffled pictures, one of them right. */
export function usePicOptions(answer: Pic, wrong: Pic[], seed: number, id: string): Option[] {
  return useMemo(() => shuffle([answer, ...wrong], createRng(seedFor(seed, id))).map((pic, i) => ({
    id: `${i}`, name: pic.name, face: <Emoji pic={pic} />, right: pic === answer, picture: true,
  })), [answer, wrong, seed, id]);
}
