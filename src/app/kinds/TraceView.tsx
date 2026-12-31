import { useMemo, useRef } from 'react';

import { GLYPHS, GLYPH_HEIGHT, glyphStrokes } from '../../core/glyphs.ts';
import { advance, thin, toPath } from '../../core/path.ts';
import type { Point } from '../../core/path.ts';
import type { TraceQuestion } from '../../core/types.ts';
import type { KindProps } from './contract.ts';
import { fit, useFinger, useLive, useOnce, useSize } from './finger.ts';

/** Width of the lane in glyph units: more than 90px on a stage 500px high. */
const LANE = 25;
const PAD = LANE / 2 + 5;
/** The finger may leave the lane by this much and still paints. */
const TOLERANCE = LANE * 0.85;
/** How far ahead of the paint the finger may be; more would cut off corners. */
const REACH = 22;
/** Close enough to the end of a stroke. */
const END = 5;
const COLORS = ['#e5404f', '#2a7de1', '#2f9e5b', '#f08a1d'];

/** Direction arrows on the part that is still empty. */
function arrows(line: readonly Point[], from: number) {
  const out: { x: number; y: number; turn: number }[] = [];
  for (let i = from + 17; i < line.length - 12; i += 15) {
    const [[x0, y0], [x1, y1]] = [line[i - 2], line[i + 2]];
    out.push({ x: line[i][0], y: line[i][1], turn: (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI });
  }
  return out;
}

export default function TraceView({ question, done, onSolved, onStep }: KindProps<TraceQuestion>) {
  const strokes = useMemo(() => glyphStrokes(question.glyph), [question.glyph]);
  const [stage, size] = useSize<HTMLDivElement>();
  const area = useRef<SVGSVGElement>(null);
  /** Current stroke and how far it is painted, as index of its points. */
  const [state, get, set] = useLive({ stroke: 0, progress: 0 });
  const solved = useOnce(onSolved);

  const width = GLYPHS[question.glyph].width + 2 * PAD;
  const height = GLYPH_HEIGHT + 2 * PAD;

  const paint = ([x, y]: Point) => {
    const { stroke, progress } = get();
    const line = strokes[stroke];
    if (!line) return;
    const next = advance(line, progress, [x - PAD, y - PAD], TOLERANCE, REACH);
    if (next < line.length - 1 - END) {
      if (next !== progress) set({ stroke, progress: next });
      return;
    }
    set({ stroke: stroke + 1, progress: 0 });
    if (stroke + 1 === strokes.length) solved();
    else onStep();
  };
  const { start } = useFinger({ ref: area, width, height, step: 2, enabled: !done, onDown: paint, onMove: paint });

  const current = done ? strokes.length : state.stroke;
  const line = strokes[current];
  const progress = line ? state.progress : 0;
  const rest = strokes.slice(current).map((points, i) => (i === 0 ? points.slice(progress) : points));
  const share = ([x, y]: Point) => [Number(((x + PAD) / width).toFixed(4)), Number(((y + PAD) / height).toFixed(4))];

  return (
    <div className="kind draw trace" ref={stage} onPointerDown={start}>
      {size.width > 0 && (
        <svg
          ref={area} viewBox={`${-PAD} ${-PAD} ${width} ${height}`} {...fit(size.width, size.height, width / height)}
          className={done ? 'done' : ''} role="img" aria-label={question.glyph}
          data-strokes={rest.length ? JSON.stringify(rest.map((points) => thin(points, 3).map(share))) : undefined}
        >
          <g className="trace-shadow">{strokes.map((points, i) => <path key={i} d={toPath(points)} strokeWidth={LANE + 5} />)}</g>
          <g className="trace-lane">{strokes.map((points, i) => <path key={i} d={toPath(points)} strokeWidth={LANE} />)}</g>
          {line && <path className="trace-current" d={toPath(line)} strokeWidth={LANE} />}
          {strokes.slice(0, current).map((points, i) => (
            <path key={i} className="trace-paint" d={toPath(points)} stroke={done ? COLORS[0] : COLORS[i % COLORS.length]} strokeWidth={LANE} />
          ))}
          {line && (
            <>
              {progress > 0 && <path className="trace-paint" d={toPath(line.slice(0, progress + 1))} stroke={COLORS[current % COLORS.length]} strokeWidth={LANE} />}
              {arrows(line, progress).map(({ x, y, turn }) => <path key={`${x}-${y}`} className="trace-arrow" d="M-2.6-4.6L2.4 0-2.6 4.6" transform={`translate(${x} ${y}) rotate(${turn})`} />)}
              <circle className="trace-end" cx={line[line.length - 1][0]} cy={line[line.length - 1][1]} r="5" />
              <circle className="trace-ring" cx={line[progress][0]} cy={line[progress][1]} r="9" />
              <circle className="trace-start" cx={line[progress][0]} cy={line[progress][1]} r="8" />
              {progress === 0 && (
                <circle key={current} className="trace-demo" r="6">
                  <animateMotion dur={`${1 + line.length / 70}s`} repeatCount="indefinite" path={toPath(thin(line, 3))} />
                </circle>
              )}
            </>
          )}
          {done && (
            <g className="trace-stars">
              {strokes.flat().filter((_, i) => i % 38 === 12).map(([x, y], i) => <path key={i} d="M0-5L1.3-1.3 5 0 1.3 1.3 0 5-1.3 1.3-5 0-1.3-1.3z" transform={`translate(${x} ${y})`} />)}
            </g>
          )}
        </svg>
      )}
    </div>
  );
}
