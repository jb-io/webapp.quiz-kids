import type { SortQuestion } from '../../core/types.ts';
import type { KindProps } from './contract.ts';

// PLACEHOLDER
export default function SortView({ question }: KindProps<SortQuestion>) {
  return <div className="kind">{question.type}</div>;
}
