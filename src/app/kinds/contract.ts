/**
 * What the game page and the view of a question type agree on
 * (Architecture.md, A4). The view owns its interaction, the page owns
 * everything around it: prompt, voice, sounds, mistakes, praise, next.
 */
import type { ComponentType } from 'react';

import type { Question } from '../../core/types.ts';

export interface KindProps<Q extends Question = Question> {
  question: Q;
  /** Same seed, same arrangement: a reload must not reshuffle. */
  seed: number;
  /** True after `onSolved`: show the solution, ignore input. */
  done: boolean;
  /** True after two mistakes: gently highlight what is right (class `hint`). */
  hint: boolean;
  /** Call exactly once, as soon as the task is solved. */
  onSolved: () => void;
  /** A wrong attempt. The page plays a soft sound and encourages; nothing is lost. */
  onMistake: () => void;
  /** A correct step that does not solve the task yet, e.g. the first pair. Plays a small sound. */
  onStep: () => void;
  /** Read something aloud, e.g. the name of a tapped picture. Interrupts running speech. */
  say: (text: string) => void;
}

export type KindView<Q extends Question = Question> = ComponentType<KindProps<Q>>;
