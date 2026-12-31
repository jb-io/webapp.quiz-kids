/** a + b with things to count across both heaps. */
import type { AddQuestion } from '../../core/types.ts';
import type { KindProps } from './contract.ts';
import { Heap, numberOptions, useCounting } from './Counting.tsx';
import { Options } from './PickOne.tsx';
import { Stage, cls } from './parts.tsx';

export default function AddView({ question, seed, ...rules }: KindProps<AddQuestion>) {
  const { a, b, pic, id } = question;
  const { done, say } = rules;
  const counting = useCounting(done, say);
  // A heap of ten needs more width than one of two.
  const heap = (side: string, n: number) => (
    <div className="addend" style={{ flexGrow: Math.max(2, Math.min(5, n)) }}>
      <div className="panel"><Heap id={`${id}${side}`} pic={pic} count={n} seed={seed} max={170} counting={counting} /></div>
      <span className="glyph">{n}</span>
    </div>
  );
  return (
    <Stage name="add">
      <div className="sum">
        {heap('a', a)}
        <span className="glyph sign">+</span>
        {heap('b', b)}
        <div className="result">
          <span className="glyph sign">=</span>
          <span className={cls('tile', 'glyph', done && 'right')}>{done ? a + b : '?'}</span>
        </div>
      </div>
      <Options options={numberOptions(question.options, a + b)} {...rules} />
    </Stage>
  );
}
