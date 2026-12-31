import type { RhymeQuestion } from '../../core/types.ts';
import type { KindProps } from './contract.ts';

// PLACEHOLDER
export default function RhymeView({ question }: KindProps<RhymeQuestion>) {
  return <div className="kind">{question.type}</div>;
}
