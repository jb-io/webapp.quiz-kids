import type { NumberQuestion } from '../../core/types.ts';
import type { KindProps } from './contract.ts';

// PLACEHOLDER
export default function NumberView({ question }: KindProps<NumberQuestion>) {
  return <div className="kind">{question.type}</div>;
}
