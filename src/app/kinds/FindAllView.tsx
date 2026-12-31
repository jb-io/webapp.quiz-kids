import type { FindAllQuestion } from '../../core/types.ts';
import type { KindProps } from './contract.ts';

// PLACEHOLDER
export default function FindAllView({ question }: KindProps<FindAllQuestion>) {
  return <div className="kind">{question.type}</div>;
}
