import type { CSSProperties } from 'react';

import Chest from './Chest.tsx';
import Fox from './Fox.tsx';
import Star from './Star.tsx';

interface Props {
  /** Number of questions in the round. */
  total: number;
  /** Stars collected so far; Fips stands on the field behind them. */
  solved: number;
  /** The last star has just been earned: it flies to its place. */
  fresh: boolean;
}

/** The way to the treasure, one field per question. */
export default function Trail({ total, solved, fresh }: Props) {
  return (
    <div className="trail" style={{ '--fields': total + 1 } as CSSProperties} role="img" aria-label={`${solved} von ${total} Sternen gesammelt`}>
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={`field ${fresh && i === solved - 1 ? 'fresh' : ''}`}><Star filled={i < solved} /></span>
      ))}
      <span className="field"><Chest /></span>
      <span className="walker" style={{ left: `${((Math.min(solved, total) + 0.5) / (total + 1)) * 100}%` }}><Fox mood={fresh ? 'happy' : 'calm'} /></span>
    </div>
  );
}
