import type { MemoryQuestion } from '../../core/types.ts';
import type { KindProps } from './contract.ts';

// PLACEHOLDER
export default function MemoryView({ question }: KindProps<MemoryQuestion>) {
  return <div className="kind">{question.type}</div>;
}
