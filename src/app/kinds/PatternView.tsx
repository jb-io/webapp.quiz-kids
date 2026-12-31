import type { PatternQuestion } from '../../core/types.ts';
import type { KindProps } from './contract.ts';

// PLACEHOLDER
export default function PatternView({ question }: KindProps<PatternQuestion>) {
  return <div className="kind">{question.type}</div>;
}
