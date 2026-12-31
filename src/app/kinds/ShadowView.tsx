import type { ShadowQuestion } from '../../core/types.ts';
import type { KindProps } from './contract.ts';

// PLACEHOLDER
export default function ShadowView({ question }: KindProps<ShadowQuestion>) {
  return <div className="kind">{question.type}</div>;
}
