import type { ClockQuestion } from '../../core/types.ts';
import type { KindProps } from './contract.ts';

// PLACEHOLDER
export default function ClockView({ question }: KindProps<ClockQuestion>) {
  return <div className="kind">{question.type}</div>;
}
