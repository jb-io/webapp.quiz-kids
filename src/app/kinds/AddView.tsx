import type { AddQuestion } from '../../core/types.ts';
import type { KindProps } from './contract.ts';

// PLACEHOLDER
export default function AddView({ question }: KindProps<AddQuestion>) {
  return <div className="kind">{question.type}</div>;
}
