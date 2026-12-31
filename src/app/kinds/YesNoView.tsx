import type { YesNoQuestion } from '../../core/types.ts';
import type { KindProps } from './contract.ts';

// PLACEHOLDER
export default function YesNoView({ question }: KindProps<YesNoQuestion>) {
  return <div className="kind">{question.type}</div>;
}
