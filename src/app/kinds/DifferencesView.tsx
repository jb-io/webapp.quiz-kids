import type { DifferencesQuestion } from '../../core/types.ts';
import type { KindProps } from './contract.ts';

// PLACEHOLDER
export default function DifferencesView({ question }: KindProps<DifferencesQuestion>) {
  return <div className="kind">{question.type}</div>;
}
