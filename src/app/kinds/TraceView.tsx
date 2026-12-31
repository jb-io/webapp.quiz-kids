import type { TraceQuestion } from '../../core/types.ts';
import type { KindProps } from './contract.ts';

// PLACEHOLDER
export default function TraceView({ question }: KindProps<TraceQuestion>) {
  return <div className="kind">{question.type}</div>;
}
