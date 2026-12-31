import type { OrderQuestion } from '../../core/types.ts';
import type { KindProps } from './contract.ts';

// PLACEHOLDER
export default function OrderView({ question }: KindProps<OrderQuestion>) {
  return <div className="kind">{question.type}</div>;
}
