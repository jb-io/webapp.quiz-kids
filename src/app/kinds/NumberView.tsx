/** Which number fits: count the things or listen to the number. */
import { countWord } from '../../core/board.ts';
import type { NumberQuestion } from '../../core/types.ts';
import type { KindProps } from './contract.ts';
import { Heap, numberOptions, useCounting } from './Counting.tsx';
import { Options } from './PickOne.tsx';
import { Stage, Tap } from './parts.tsx';

export default function NumberView({ question, seed, ...rules }: KindProps<NumberQuestion>) {
  const { done, say } = rules;
  const counting = useCounting(done, say);
  return (
    <Stage name="number">
      {question.mode === 'count' ? (
        <div className="panel"><Heap id={question.id} pic={question.pic} count={question.count} seed={seed} fives counting={counting} /></div>
      ) : (
        <div className="center">
          <Tap className="tile big-button tinted" aria-label="Noch einmal hören" disabled={done} onTap={() => say(countWord(question.count))}>
            {done ? <span className="glyph">{question.count}</span> : <span className="emoji" aria-hidden>🔊</span>}
          </Tap>
        </div>
      )}
      <Options options={numberOptions(question.options, question.count)} {...rules} />
    </Stage>
  );
}
