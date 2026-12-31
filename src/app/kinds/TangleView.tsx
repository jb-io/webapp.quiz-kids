import type { TangleQuestion } from '../../core/types.ts';
import type { KindProps } from './contract.ts';

// PLACEHOLDER
export default function TangleView({ question }: KindProps<TangleQuestion>) {
  return <div className="kind">{question.type}</div>;
}
