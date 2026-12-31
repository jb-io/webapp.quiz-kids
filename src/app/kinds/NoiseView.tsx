/** Who makes this noise? */
import type { NoiseQuestion } from '../../core/types.ts';
import type { KindProps } from './contract.ts';
import { Options, usePicOptions } from './PickOne.tsx';
import { Emoji, Stage, Tap } from './parts.tsx';

export default function NoiseView({ question, seed, ...rules }: KindProps<NoiseQuestion>) {
  const { noise, answer, wrong, id } = question;
  const { done, say } = rules;
  const options = usePicOptions(answer, wrong, seed, id);
  return (
    <Stage name="noise">
      <div className="center">
        {done && <span className="tile big-button right pop"><Emoji pic={answer} /></span>}
        <Tap className="tile big-button tinted" aria-label="Geräusch anhören" disabled={done} onTap={() => say(noise)}>
          <span className="emoji" aria-hidden>🔊</span>
        </Tap>
      </div>
      <Options options={options} {...rules} />
    </Stage>
  );
}
