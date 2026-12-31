import type { JigsawQuestion } from '../../core/types.ts';
import type { KindProps } from './contract.ts';

// PLACEHOLDER
export default function JigsawView({ question }: KindProps<JigsawQuestion>) {
  return <div className="kind">{question.type}</div>;
}
