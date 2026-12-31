import type { LettersQuestion } from '../../core/types.ts';
import type { KindProps } from './contract.ts';

// PLACEHOLDER
export default function LettersView({ question }: KindProps<LettersQuestion>) {
  return <div className="kind">{question.type}</div>;
}
