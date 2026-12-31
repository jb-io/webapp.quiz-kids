/** Continue the row. */
import type { PatternQuestion } from '../../core/types.ts';
import type { KindProps } from './contract.ts';
import { Options, usePicOptions } from './PickOne.tsx';
import { Emoji, Grid, Stage, Tap, cls } from './parts.tsx';

export default function PatternView({ question, seed, ...rules }: KindProps<PatternQuestion>) {
  const { row, answer, wrong, id } = question;
  const { done, say } = rules;
  const options = usePicOptions(answer, wrong, seed, id);
  const cells = row.length + 1;
  return (
    <Stage name="pattern">
      <div className="panel">
        <Grid count={cells} minCols={cells} max={200} gapShare={0.008}>
          {row.map((pic, i) => (
            <Tap key={i} className="thing" aria-label={pic.name} disabled={done} onTap={() => say(pic.name)}><Emoji pic={pic} /></Tap>
          ))}
          <span className={cls('slot', done && 'tile right')}>{done ? <Emoji pic={answer} /> : <span className="glyph">?</span>}</span>
        </Grid>
      </div>
      <Options options={options} {...rules} />
    </Stage>
  );
}
