/** Two meadows: tap the one with more or fewer things. */
import { countWord } from '../../core/board.ts';
import type { CompareQuestion } from '../../core/types.ts';
import type { KindProps } from './contract.ts';
import { Heap } from './Counting.tsx';
import { usePick } from './PickOne.tsx';
import { Stage, Tap, cls } from './parts.tsx';

export default function CompareView({ question, seed, ...rules }: KindProps<CompareQuestion>) {
  const { pic, left, right, ask, id } = question;
  const { done, hint } = rules;
  const { wrong, pick } = usePick(rules);
  const field = (side: string, n: number, other: number) => {
    const fits = ask === 'more' ? n > other : n < other;
    return (
      <Tap
        className={cls('tile', 'meadow', wrong === side && 'wrong', done && fits && 'right', done && !fits && 'faded', !done && hint && fits && 'hint')}
        aria-label={`${countWord(n)} mal ${pic.name}`}
        disabled={done}
        data-right={fits && !done ? '' : undefined}
        onTap={() => pick(side, fits, countWord(n))}
      >
        {/* Same room on both sides: larger things would look like more. */}
        <Heap id={`${id}${side}`} pic={pic} count={n} room={Math.max(n, other)} seed={seed} max={190} />
        {done && <span className="badge">{n}</span>}
      </Tap>
    );
  };
  return <Stage name="compare">{field('left', left, right)}{field('right', right, left)}</Stage>;
}
