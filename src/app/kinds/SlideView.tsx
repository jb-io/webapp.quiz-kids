import { useMemo, useRef, useState } from 'react';

import { gapOf, isSolved, movable, nextMove, push, shuffled } from '../../core/slide.ts';
import type { Board } from '../../core/slide.ts';
import type { SlideQuestion } from '../../core/types.ts';
import type { KindProps } from './contract.ts';
import { fit, useFinger, useLive, useOnce, useSize } from './finger.ts';
import { pictureName, pictureUrl } from './pictures.ts';

const GAP = 28;
/** So many moves more than necessary are fine; then the page may help. */
const PATIENCE = 12;
const PATIENCE_LATER = 6;

export default function SlideView({ question, seed, done, hint, onSolved, onMistake }: KindProps<SlideQuestion>) {
  const { cols, rows, moves, picture } = question;
  const [stage, size] = useSize<HTMLDivElement>();
  const area = useRef<HTMLDivElement>(null);
  const first = useMemo(() => shuffled(cols, rows, moves, seed), [cols, rows, moves, seed]);
  const [board, getBoard, setBoard] = useLive<Board>(first);
  /** The tile under the finger, `by` in fields towards the gap. */
  const [pull, getPull, setPull] = useLive<{ field: number; from: [number, number]; by: number } | null>(null);
  const [tapped, setTapped] = useState<number | null>(null);
  const count = useRef(0);
  const solved = useOnce(onSolved);

  const shown = done ? first.map((_, i) => i) : board;
  const gap = shown.indexOf(gapOf(shown));
  const free = done ? [] : movable(shown, cols);
  const next = done ? null : nextMove(shown, cols);
  const beside = size.width > size.height * 1.15;
  const box = beside ? fit(size.width * 0.66, size.height - 20, 4 / 3) : fit(size.width - 20, size.height * 0.66, 4 / 3);
  const model = beside
    ? fit(size.width - box.width - GAP - 40, size.height * 0.5, 4 / 3)
    : fit(size.width * 0.6, size.height - box.height - GAP - 40, 4 / 3);
  const url = `url("${pictureUrl(picture)}")`;

  const move = (field: number) => {
    const now = getBoard();
    if (done || !movable(now, cols).includes(field)) return;
    const after = push(now, field);
    setBoard(after);
    count.current += 1;
    if (isSolved(after)) { solved(); return; }
    const over = count.current - moves - PATIENCE;
    if (over >= 0 && over % PATIENCE_LATER === 0) onMistake();
  };

  /** Direction from a field to the gap. */
  const towards = (field: number, target: number): [number, number] =>
    [(target % cols) - (field % cols), Math.floor(target / cols) - Math.floor(field / cols)];

  const { start, wasMoved } = useFinger({
    ref: area, width: cols, height: rows, step: 1, enabled: !done,
    onDown: ([x, y]) => {
      const field = Math.floor(y) * cols + Math.floor(x);
      if (movable(getBoard(), cols).includes(field)) setPull({ field, from: [x, y], by: 0 });
    },
    onMove: ([x, y]) => {
      const now = getPull();
      if (!now) return;
      const [dx, dy] = towards(now.field, getBoard().indexOf(gapOf(getBoard())));
      setPull({ ...now, by: Math.min(1, Math.max(0, (x - now.from[0]) * dx + (y - now.from[1]) * dy)) });
    },
    onUp: () => {
      const now = getPull();
      setPull(null);
      if (now && now.by > 0.3) move(now.field);
    },
  });

  return (
    <div className={`kind draw slide ${beside ? 'beside' : 'below'}`} ref={stage}>
      {size.width > 0 && (
        <>
          <div className={`slide-board ${done ? 'done' : ''}`} ref={area} style={box} onPointerDown={start}>
            <div className="slide-ground" style={{ backgroundImage: url }} />
            {shown.map((tile, field) => {
              if (tile === gapOf(shown) && !done) return null;
              const [dx, dy] = towards(field, gap);
              const by = pull?.field === field ? pull.by : 0;
              const canMove = free.includes(field);
              return (
                <button
                  key={tile} type="button" aria-label={`Teil ${tile + 1}`}
                  className={`slide-tile ${canMove ? 'free' : ''} ${pull?.field === field && pull.by > 0 ? 'pulled' : ''} ${tapped === tile && !canMove ? 'draw-wobble' : ''} ${tile === gapOf(shown) ? 'last' : ''} ${hint && field === next ? 'glow' : ''}`}
                  data-right={field === next ? '' : undefined}
                  style={{
                    width: `${100 / cols}%`, height: `${100 / rows}%`,
                    left: `${(((field % cols) + dx * by) / cols) * 100}%`,
                    top: `${((Math.floor(field / cols) + dy * by) / rows) * 100}%`,
                  }}
                  onClick={() => { if (!wasMoved()) { setTapped(canMove ? null : tile); move(field); } }}
                  onAnimationEnd={() => setTapped(null)}
                >
                  <span
                    className="slide-picture"
                    style={{
                      backgroundImage: url, backgroundSize: `${cols * 100}% ${rows * 100}%`,
                      backgroundPosition: `${((tile % cols) / (cols - 1)) * 100}% ${(Math.floor(tile / cols) / (rows - 1)) * 100}%`,
                    }}
                  />
                  {canMove && (
                    <svg className="slide-arrow" viewBox="-20 -20 40 40" aria-hidden
                      style={{ left: `${50 + dx * 34}%`, top: `${50 + dy * 32}%`, transform: `translate(-50%, -50%) rotate(${dx ? (dx > 0 ? 0 : 180) : dy * 90}deg)` }}
                    >
                      <circle r="19" /><path d="M-9 0H8M1-8l8 8-8 8" />
                    </svg>
                  )}
                </button>
              );
            })}
          </div>
          <div className="slide-model" style={model}>
            <img src={pictureUrl(picture)} alt={pictureName(picture)} draggable={false} />
          </div>
        </>
      )}
    </div>
  );
}
