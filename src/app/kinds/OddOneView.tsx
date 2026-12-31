/** One picture does not belong to the others. */
import type { OddOneQuestion } from '../../core/types.ts';
import type { KindProps } from './contract.ts';
import { Options, usePicOptions } from './PickOne.tsx';
import { Stage } from './parts.tsx';

export default function OddOneView({ question, seed, ...rules }: KindProps<OddOneQuestion>) {
  const options = usePicOptions(question.odd, question.same, seed, question.id);
  return <Stage name="oddone"><Options options={options} max={400} {...rules} /></Stage>;
}
