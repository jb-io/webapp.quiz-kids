import { useEffect, useMemo, useRef, useState } from 'react';

import { buildMaze, follow, isOpen, wayBetween } from '../../core/maze.ts';
import { toPath } from '../../core/path.ts';
import type { Point } from '../../core/path.ts';
import type { MazeQuestion } from '../../core/types.ts';
import type { KindProps } from './contract.ts';
import { fit, useFinger, useLive, useOnce, useSize } from './finger.ts';

/** Drawing units: a field and the hedge around everything. */
const FIELD = 100;
const EDGE = 16;
/** After so long without getting closer the way appears. */
const STUCK_MS = 40_000;

export default function MazeView({ question, done, hint, onSolved, say }: KindProps<MazeQuestion>) {
  const { cols, rows, hero, goal, seed } = question;
  const [stage, size] = useSize<HTMLDivElement>();
  const area = useRef<SVGSVGElement>(null);
  const maze = useMemo(() => buildMaze(cols, rows, seed), [cols, rows, seed]);
  const [spot, getSpot, setSpot] = useLive(maze.start);
  const [stuck, setStuck] = useState(false);
  const [nudge, setNudge] = useState(0);
  const solved = useOnce(onSolved);

  const at = done ? maze.goal : spot;
  const way = wayBetween(maze, at, maze.goal);
  const [closest, setClosest] = useState(way.length);
  if (way.length < closest) setClosest(way.length);

  useEffect(() => {
    if (done) return undefined;
    const timer = setTimeout(() => setStuck(true), STUCK_MS);
    return () => clearTimeout(timer);
  }, [closest, done]);

  const [width, height] = [cols * FIELD + 2 * EDGE, rows * FIELD + 2 * EDGE];
  const center = (field: number): Point => [
    EDGE + ((field % cols) + 0.5) * FIELD, EDGE + (Math.floor(field / cols) + 0.5) * FIELD,
  ];

  const go = ([x, y]: Point) => {
    const from = getSpot();
    if (from === maze.goal) return;
    const to = follow(maze, from, { x: (x - EDGE) / FIELD, y: (y - EDGE) / FIELD });
    if (to === from) return;
    // Walking over the goal is arriving.
    const arrived = wayBetween(maze, from, to).includes(maze.goal);
    setSpot(arrived ? maze.goal : to);
    if (arrived) solved();
  };
  const { start } = useFinger({
    ref: area, width, height, step: FIELD / 5, enabled: !done, onMove: go,
    onUp: (point, moved) => {
      if (moved) return;
      const before = getSpot();
      go(point);
      if (getSpot() !== before) return;
      const [x, y] = center(maze.goal);
      if (Math.hypot(point[0] - x, point[1] - y) < FIELD / 2) say(goal.name);
      else setNudge((n) => n + 1);
    },
  });

  const walls = useMemo(() => {
    const out: string[] = [];
    for (let field = 0; field < cols * rows; field += 1) {
      const [x, y] = [EDGE + (field % cols) * FIELD, EDGE + Math.floor(field / cols) * FIELD];
      if (field % cols < cols - 1 && !isOpen(maze, field, field + 1)) out.push(`M${x + FIELD} ${y}v${FIELD}`);
      if (field + cols < cols * rows && !isOpen(maze, field, field + cols)) out.push(`M${x} ${y + FIELD}h${FIELD}`);
    }
    return `M${EDGE} ${EDGE}h${cols * FIELD}v${rows * FIELD}h${-cols * FIELD}z${out.join('')}`;
  }, [maze, cols, rows]);

  const [hx, hy] = center(at);
  const [gx, gy] = center(maze.goal);
  const shift = done ? 24 : 0;
  return (
    <div className="kind draw maze" ref={stage} onPointerDown={start}>
      {size.width > 0 && (
        <svg
          ref={area} viewBox={`0 0 ${width} ${height}`} {...fit(size.width, size.height, width / height)}
          className={done ? 'done' : ''} role="img" aria-label="Labyrinth"
          data-strokes={done ? undefined : JSON.stringify([way.map((field) => {
            const [x, y] = center(field);
            return [Number((x / width).toFixed(4)), Number((y / height).toFixed(4))];
          })])}
        >
          <rect className="maze-ground" x={EDGE} y={EDGE} width={cols * FIELD} height={rows * FIELD} />
          {Array.from({ length: cols * rows }, (_, f) => {
            const [x, y] = center(f);
            return <path key={f} className="maze-pebbles" d={`M${x - 26} ${y + 24 - (f % 3) * 20}h.1M${x + 22 - (f % 2) * 14} ${y - 26}h.1M${x + 28} ${y + 20 + (f % 2) * 8}h.1`} />;
          })}
          <path className="maze-trail" d={toPath(wayBetween(maze, maze.start, at).map(center))} />
          {(stuck || hint) && !done && way.slice(0, -1).map((field, i) => {
            const [[x0, y0], [x1, y1]] = [center(field), center(way[i + 1])];
            return [0.5, 1].filter((t) => t < 1 || i < way.length - 2).map((t) => (
              <circle key={`${field}-${t}`} className="maze-help" cx={x0 + (x1 - x0) * t} cy={y0 + (y1 - y0) * t} r="10" style={{ animationDelay: `${(i + t) * 0.12}s` }} />
            ));
          })}
          <path className="maze-hedge-shadow" d={walls} /><path className="maze-hedge" d={walls} /><path className="maze-hedge-light" d={walls} />
          <circle className="maze-goal" cx={gx} cy={gy} r="42" />
          <text className="maze-pic" x={gx + shift} y={gy} dy=".35em" fontSize={done ? 50 : 66}>{goal.emoji}</text>
          <g className="maze-hero" style={{ transform: `translate(${hx - shift}px, ${hy}px)` }}>
            {!done && <circle className="maze-ring" r="42" />}
            <g key={nudge} className={nudge && !done ? 'draw-wobble' : done ? 'draw-hop' : ''}>
              <text className="maze-pic" dy=".35em" fontSize={done ? 56 : 68}>{hero.emoji}</text>
            </g>
          </g>
        </svg>
      )}
    </div>
  );
}
