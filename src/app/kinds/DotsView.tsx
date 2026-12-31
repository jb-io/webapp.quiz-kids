import type { DotsQuestion } from '../../core/types.ts';
import type { KindProps } from './contract.ts';

// PLACEHOLDER
export default function DotsView({ question }: KindProps<DotsQuestion>) {
  return <div className="kind">{question.type}</div>;
}
