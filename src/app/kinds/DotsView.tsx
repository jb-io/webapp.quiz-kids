import { useRef, useState } from 'react';

import { countWord } from '../../core/board.ts';
import { DOT_RADIUS, FIGURES, FIGURE_HEIGHT, FIGURE_WIDTH } from '../../core/figures.ts';
import { distance, toPath } from '../../core/path.ts';
import type { Point } from '../../core/path.ts';
import type { DotsQuestion } from '../../core/types.ts';
import type { KindProps } from './contract.ts';
import { fit, useFinger, useLive, useOnce, useSize } from './finger.ts';

export default function DotsView({ question, done, hint, onSolved, onMistake, onStep, say }: KindProps<DotsQuestion>) {
  const figure = FIGURES[question.figure];
  const { dots } = figure;
  const [stage, size] = useSize<HTMLDivElement>();
  const area = useRef<SVGSVGElement>(null);
  /** Number of connected dots. */
  const [joined, getJoined, setJoined] = useLive(0);
  /** End of the line that hangs on the finger. */
  const [loose, , setLoose] = useLive<Point | null>(null);
  const [wrong, setWrong] = useState<number | null>(null);
  const solved = useOnce(onSolved);

  const reached = done ? dots.length : joined;
  const hit = (at: Point, i: number, radius: number) => i < dots.length && distance(at, dots[i]) <= radius;

  const join = () => {
    const next = getJoined() + 1;
    setJoined(next);
    setWrong(null);
    if (next === dots.length) { setLoose(null); solved(); return; }
    onStep();
    say(countWord(next));
  };

  const { start } = useFinger({
    ref: area, width: FIGURE_WIDTH, height: FIGURE_HEIGHT, step: 6, enabled: !done,
    onDown: (at) => {
      if (hit(at, getJoined(), DOT_RADIUS * 1.3)) { join(); return; }
      const other = dots.findIndex((_, i) => i > getJoined() && hit(at, i, DOT_RADIUS));
      if (other >= 0) { setWrong(other); onMistake(); }
    },
    onMove: (at) => {
      if (getJoined() === dots.length) return;
      if (hit(at, getJoined(), DOT_RADIUS * 1.15)) join();
      if (getJoined() > 0 && getJoined() < dots.length) setLoose(at);
    },
    onUp: () => setLoose(null),
  });

  const line = dots.slice(0, reached);
  const last = dots[reached - 1];
  const [a, b] = figure.closing;
  return (
    <div className="kind draw dots" ref={stage}>
      {size.width > 0 && (
        <svg
          ref={area} className={done ? 'done' : ''} viewBox={`0 0 ${FIGURE_WIDTH} ${FIGURE_HEIGHT}`} {...fit(size.width - 16, size.height - 26, 4 / 3)}
          role="img" aria-label={done ? figure.name : 'Punkte verbinden'} onPointerDown={start}
        >
          <g dangerouslySetInnerHTML={{ __html: figure.background }} />
          {hint && !done && last && <path className="dots-hint" d={toPath([last, dots[reached]])} />}
          {line.length > 1 && <path className="dots-line" d={toPath(line)} />}
          {done && <path className="dots-line" d={toPath([dots[a], dots[b]])} />}
          {loose && last && !done && <path className="dots-line loose" d={toPath([last, loose])} />}
          {done && <g className="dots-drawing" dangerouslySetInnerHTML={{ __html: figure.drawing }} />}
          {!done && dots.map(([x, y], i) => (
            <g key={i} transform={`translate(${x} ${y})`}>
              <g className={`dots-dot ${i < reached ? 'on' : ''} ${i === reached ? 'next' : ''} ${wrong === i ? 'draw-wobble' : ''}`}>
                {i === reached && <circle className={hint ? 'draw-glow' : 'dots-ring'} r={DOT_RADIUS} />}
                <circle r={DOT_RADIUS} data-right={i === reached ? '' : undefined} />
                <text dy=".36em">{i + 1}</text>
              </g>
            </g>
          ))}
        </svg>
      )}
    </div>
  );
}
