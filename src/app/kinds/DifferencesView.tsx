import { useMemo, useRef, useState } from 'react';
import type { PointerEvent } from 'react';

import { SCENE_HEIGHT, SCENE_WIDTH, pickSpots, sceneName, sceneUrl, spotsOf } from '../../core/scenes.ts';
import type { DifferencesQuestion } from '../../core/types.ts';
import type { KindProps } from './contract.ts';
import { fit, useLive, useOnce, useSize } from './finger.ts';

const GAP = 20;
/** Height of the row that counts the finds. */
const COUNTER = 64;
/** Half a finger tip: hit areas never get smaller. */
const FINGER = 37;
/** So many misses in a row count as one mistake. */
const MISSES = 4;

export default function DifferencesView({ question, seed, done, hint, onSolved, onMistake, onStep }: KindProps<DifferencesQuestion>) {
  const { scene, count } = question;
  const [stage, size] = useSize<HTMLDivElement>();
  const used = useMemo(() => pickSpots(scene, count, seed), [scene, count, seed]);
  const spots = spotsOf(scene);
  const [found, getFound, setFound] = useLive<readonly number[]>([]);
  const [miss, setMiss] = useState<{ side: number; x: number; y: number; key: number } | null>(null);
  const misses = useRef(0);
  const solved = useOnce(onSolved);

  const room = { width: size.width, height: size.height - COUNTER - GAP };
  const beside = fit((room.width - GAP) / 2, room.height, 4 / 3);
  const stacked = fit(room.width, (room.height - GAP) / 2, 4 / 3);
  const row = beside.width >= stacked.width;
  const box = row ? beside : stacked;
  const scale = box.width / SCENE_WIDTH;
  const marks = done ? used : found;
  const next = hint && !done ? used.find((i) => !found.includes(i)) : undefined;
  const urls = [sceneUrl(scene, []), sceneUrl(scene, used)];

  const tap = (event: PointerEvent<HTMLElement>, side: number) => {
    if (done || event.button !== 0) return;
    const area = event.currentTarget.getBoundingClientRect();
    const [x, y] = [(event.clientX - area.left) / scale, (event.clientY - area.top) / scale];
    const nearest = used
      .map((i) => ({ i, away: Math.hypot(spots[i].x - x, spots[i].y - y) - Math.max(spots[i].r, FINGER / scale) }))
      .reduce((a, b) => (b.away < a.away ? b : a));
    // The picture is generous: just next to a difference still counts.
    if (nearest.away <= 5) {
      if (getFound().includes(nearest.i)) return;
      misses.current = 0;
      setMiss(null);
      const all = [...getFound(), nearest.i];
      setFound(all);
      if (all.length === used.length) solved();
      else onStep();
      return;
    }
    misses.current += 1;
    setMiss({ side, x, y, key: event.timeStamp });
    if (misses.current % MISSES === 0) onMistake();
  };

  return (
    <div className="kind draw differences" ref={stage}>
      {size.width > 0 && (
        <>
          <div className="differences-pictures" style={{ flexDirection: row ? 'row' : 'column', gap: GAP }}>
            {urls.map((url, side) => (
              <div
                key={side} role="img" aria-label={`${sceneName(scene)}, Bild ${side + 1}`} style={box}
                className={`differences-picture ${done ? 'done' : ''}`} onPointerDown={(event) => tap(event, side)}
              >
                <img key={miss?.side === side ? miss.key : 0} className={miss?.side === side ? 'differences-shake' : ''} src={url} alt="" draggable={false} />
                {!done && used.filter((i) => !found.includes(i)).map((i) => {
                  const radius = Math.max(spots[i].r * scale, FINGER);
                  return (
                    <span
                      key={i} data-right="" className={`differences-spot ${i === next ? 'glow' : ''}`}
                      style={{ left: spots[i].x * scale - radius, top: spots[i].y * scale - radius, width: radius * 2, height: radius * 2 }}
                    />
                  );
                })}
                <svg viewBox={`0 0 ${SCENE_WIDTH} ${SCENE_HEIGHT}`} aria-hidden>
                  {marks.map((i) => (
                    <g key={i} className="differences-mark">
                      <circle cx={spots[i].x} cy={spots[i].y} r={spots[i].r} /><circle cx={spots[i].x} cy={spots[i].y} r={spots[i].r} pathLength={100} />
                    </g>
                  ))}
                  {miss?.side === side && <circle key={miss.key} className="differences-miss" cx={miss.x} cy={miss.y} r="14" />}
                </svg>
              </div>
            ))}
          </div>
          <div className="differences-count" style={{ height: COUNTER }} role="img" aria-label={`${marks.length} von ${used.length} gefunden`}>
            {used.map((i, n) => (
              <svg key={i} viewBox="0 0 60 60" className={n < marks.length ? 'on' : ''}>
                <circle cx="30" cy="30" r="25" />{n < marks.length && <path d="M18 31l9 9 16-20" />}
              </svg>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
