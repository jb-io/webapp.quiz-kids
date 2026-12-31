import type { SlideQuestion } from '../../core/types.ts';
import type { KindProps } from './contract.ts';

// PLACEHOLDER
export default function SlideView({ question }: KindProps<SlideQuestion>) {
  return <div className="kind">{question.type}</div>;
}
