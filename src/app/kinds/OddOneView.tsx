import type { OddOneQuestion } from '../../core/types.ts';
import type { KindProps } from './contract.ts';

// PLACEHOLDER
export default function OddOneView({ question }: KindProps<OddOneQuestion>) {
  return <div className="kind">{question.type}</div>;
}
