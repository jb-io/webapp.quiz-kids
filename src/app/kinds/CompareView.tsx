import type { CompareQuestion } from '../../core/types.ts';
import type { KindProps } from './contract.ts';

// PLACEHOLDER
export default function CompareView({ question }: KindProps<CompareQuestion>) {
  return <div className="kind">{question.type}</div>;
}
