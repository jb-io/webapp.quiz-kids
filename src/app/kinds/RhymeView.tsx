/** Which picture rhymes with the one above? */
import type { RhymeQuestion } from '../../core/types.ts';
import type { KindProps } from './contract.ts';
import { Options, usePicOptions } from './PickOne.tsx';
import { Emoji, Stage, Tap } from './parts.tsx';

export default function RhymeView({ question, seed, ...rules }: KindProps<RhymeQuestion>) {
  const { word, answer, wrong, id } = question;
  const { done, say } = rules;
  const options = usePicOptions(answer, wrong, seed, id);
  return (
    <Stage name="rhyme">
      <div className="center">
        <Tap className="tile big-button tinted" aria-label={word.name} disabled={done} onTap={() => say(word.name)}><Emoji pic={word} /></Tap>
        {done && <><span className="emoji link" aria-hidden>🎵</span><span className="tile big-button right pop"><Emoji pic={answer} /></span></>}
      </div>
      <Options options={options} {...rules} />
    </Stage>
  );
}
