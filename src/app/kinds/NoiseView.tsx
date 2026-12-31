import type { NoiseQuestion } from '../../core/types.ts';
import type { KindProps } from './contract.ts';

// PLACEHOLDER
export default function NoiseView({ question }: KindProps<NoiseQuestion>) {
  return <div className="kind">{question.type}</div>;
}
