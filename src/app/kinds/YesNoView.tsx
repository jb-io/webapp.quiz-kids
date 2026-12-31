/** Is the sentence true? */
import type { YesNoQuestion } from '../../core/types.ts';
import type { KindProps } from './contract.ts';
import { usePick } from './PickOne.tsx';
import { Emoji, Stage, Tap, cls } from './parts.tsx';

export default function YesNoView({ question, ...rules }: KindProps<YesNoQuestion>) {
  const { pic, correct } = question;
  const { done, hint, say } = rules;
  const { wrong, pick } = usePick(rules);
  const thumb = (yes: boolean) => {
    const id = yes ? 'yes' : 'no';
    const fits = yes === correct;
    const name = yes ? 'Ja' : 'Nein';
    return (
      <Tap
        className={cls('tile', 'thumb', id, wrong === id && 'wrong', done && fits && 'right', done && !fits && 'faded', !done && hint && fits && 'hint')}
        aria-label={name}
        disabled={done}
        data-right={fits && !done ? '' : undefined}
        onTap={() => pick(id, fits, name)}
      >
        <span className="emoji" aria-hidden>{yes ? '👍' : '👎'}</span>
      </Tap>
    );
  };
  return (
    <Stage name="yesno">
      {thumb(true)}
      <Tap className="tile picture tinted" aria-label={pic.name} disabled={done} onTap={() => say(pic.name)}><Emoji pic={pic} /></Tap>
      {thumb(false)}
    </Stage>
  );
}
