import type { MazeQuestion } from '../../core/types.ts';
import type { KindProps } from './contract.ts';

// PLACEHOLDER
export default function MazeView({ question }: KindProps<MazeQuestion>) {
  return <div className="kind">{question.type}</div>;
}
