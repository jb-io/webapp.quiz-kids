import { useEffect, useMemo, useRef, useState } from 'react';

import { advance, distance, resample, toPath } from '../../core/path.ts';
import type { Point } from '../../core/path.ts';
import { createRng, shuffle } from '../../core/random.ts';
import { buildTangle, linePoints } from '../../core/tangle.ts';
import type { Pic, TangleQuestion } from '../../core/types.ts';
import type { KindProps } from './contract.ts';
import { useFinger, useLive, useOnce, useSize } from './finger.ts';

const COLORS = ['#e5404f', '#2a7de1', '#f5b400', '#5a4a8a'];
/** Nobody wants to get there. */
const DEAD_ENDS: Pic[] = [
  { emoji: '📦', name: 'Kiste' }, { emoji: '🕸️', name: 'Spinnennetz' }, { emoji: '🌵', name: 'Kaktus' }, { emoji: '🌧️', name: 'Regenwolke' },
];
const RUN_MS = 2600;
const STEP = 4;

export default function TangleView({ question, seed, done, hint, onSolved, onMistake, say }: KindProps<TangleQuestion>) {
  const { heroes, goal, answer } = question;
  const count = heroes.length;
  const [stage, { width, height }] = useSize<HTMLDivElement>();
  const [tried, setTried] = useState<readonly number[]>([]);
  const [wrong, setWrong] = useState<number | null>(null);
  /** How far each line has been followed with the finger, as index of its points. */
  const [traced, getTraced, setTraced] = useLive<readonly number[]>(heroes.map(() => 0));
  const following = useRef<number | null>(null);
  const runner = useRef<HTMLSpanElement>(null);
  const solved = useOnce(onSolved);

  const { lanes } = useMemo(() => buildTangle(count, answer, question.seed), [count, answer, question.seed]);
  const ends = useMemo(() => {
    const others = shuffle(DEAD_ENDS, createRng(question.seed));
    return heroes.map((_, i) => (i === answer ? goal : others[i]));
  }, [heroes, answer, goal, question.seed]);

  const tile = Math.max(72, Math.min(height / count - 16, 150, width * 0.17));
  const thick = Math.max(16, Math.min(26, height / 24));
  const lines = useMemo(() => (width > 0
    ? lanes.map((line) => resample(
      linePoints(line, count, width - 2 * tile, height).map(([x, y]): Point => [x + tile, y]), STEP))
    : []), [lanes, count, width, height, tile]);
  const top = (lane: number) => ((lane + 0.5) / count) * height - tile / 2;

  const choose = (i: number) => {
    if (done || tried.includes(i)) return;
    if (i === answer) { solved(); return; }
    setTried([...tried, i]);
    setWrong(i);
    onMistake();
  };

  const { start, wasMoved } = useFinger({
    ref: stage, width: width || 1, height: height || 1, step: STEP, enabled: !done && width > 0,
    onDown: (at) => {
      // On a hero its line starts; on a line go on where the paint ends.
      const near = lines.findIndex((line, i) =>
        distance(line[getTraced()[i]], at) < tile * 0.45 || (at[0] < tile && Math.abs(at[1] - line[0][1]) < tile / 2));
      following.current = near < 0 ? null : near;
    },
    onMove: (at) => {
      const i = following.current;
      if (i === null) return;
      const progress = getTraced()[i];
      const next = advance(lines[i], progress, at, tile * 0.45, Math.round(tile * 0.3 / STEP));
      if (next !== progress) setTraced(getTraced().map((old, k) => (k === i ? next : old)));
    },
    onUp: () => { following.current = null; },
  });

  // The hero runs along its line to the goal.
  useEffect(() => {
    const line = lines[answer];
    if (!done || !line) return undefined;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let frame = 0;
    const begin = performance.now();
    const run = (now: number) => {
      const t = still ? 1 : Math.min(1, Math.max(0, now - begin) / RUN_MS);
      const [x, y] = line[Math.round((line.length - 1) * t)];
      const hop = t < 1 ? Math.abs(Math.sin(t * 34)) * 14 : 0;
      if (runner.current) runner.current.style.transform = `translate(${x - tile / 2}px, ${y - tile / 2 - hop}px)`;
      if (t < 1) frame = requestAnimationFrame(run);
    };
    run(begin);
    return () => cancelAnimationFrame(frame);
  }, [done, lines, answer, tile]);

  /** The correct line on top of the others when solved. */
  const order = heroes.map((_, i) => i).sort((a, b) => Number(done && a === answer) - Number(done && b === answer));

  return (
    <div className={`kind draw tangle ${done ? 'done' : ''}`} ref={stage} onPointerDown={start}>
      {width > 0 && (
        <>
          <svg viewBox={`0 0 ${width} ${height}`} width={width} height={height} aria-hidden>
            {order.map((i) => {
              const d = toPath(lines[i]);
              const pale = (done && i !== answer) || (!done && tried.includes(i));
              return (
                <g key={i} className={`tangle-line ${pale ? 'pale' : ''} ${hint && i === answer && !done ? 'tangle-hint' : ''}`}>
                  <path d={d} stroke="#fff" strokeWidth={thick + 12} strokeLinecap="butt" />
                  <path d={d} stroke={COLORS[i]} strokeWidth={thick} />
                  {/* Not only the color tells the lines apart. */}
                  {i % 2 === 1 && <path d={d} stroke="#fff" strokeWidth={thick * 0.22} strokeDasharray={`${thick * 0.1} ${thick * 1.1}`} />}
                  {traced[i] > 0 && <path className="tangle-traced" d={toPath(lines[i].slice(0, traced[i] + 1))} strokeWidth={thick * 0.5} />}
                </g>
              );
            })}
          </svg>
          {heroes.map((hero, i) => (
            <button
              key={i} type="button" aria-label={hero.name} disabled={done}
              className={`tile tangle-hero ${wrong === i ? 'draw-wobble' : ''} ${tried.includes(i) ? 'pale' : ''} ${done && i === answer ? 'right' : ''} ${!done && i === answer && (hint || traced[i] === lines[i].length - 1) ? 'hint' : ''}`}
              data-right={!done && i === answer ? '' : undefined}
              style={{ width: tile, height: tile, left: 0, top: top(lanes[i][0]), fontSize: tile * 0.62, borderColor: COLORS[i] }}
              onClick={() => { if (!wasMoved()) choose(i); }}
            >
              <span className="emoji" style={{ opacity: done && i === answer ? 0.25 : 1 }}>{hero.emoji}</span>
            </button>
          ))}
          {ends.map((end, i) => (
            <button
              key={i} type="button" aria-label={end.name} disabled={done}
              className={`tile tangle-end ${i === answer ? 'goal' : ''} ${done && i === answer ? 'right' : ''} ${done && i !== answer ? 'pale' : ''}`}
              style={{ width: tile, height: tile, right: 0, top: top(lanes[i][lanes[i].length - 1]), fontSize: tile * (i === answer ? 0.66 : 0.46) }}
              onClick={() => { if (!wasMoved()) say(end.name); }}
            >
              <span className="emoji">{end.emoji}</span>
            </button>
          ))}
          {done && <span className="emoji tangle-runner" ref={runner} style={{ width: tile, height: tile, fontSize: tile * 0.68 }}>{heroes[answer].emoji}</span>}
        </>
      )}
    </div>
  );
}
