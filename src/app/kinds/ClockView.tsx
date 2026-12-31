import { useRef } from 'react';

import { createRng } from '../../core/random.ts';
import type { ClockQuestion } from '../../core/types.ts';
import type { KindProps } from './contract.ts';
import { useFinger, useLive, useOnce, useSize } from './finger.ts';
import type { Point } from '../../core/path.ts';

const HOURS = ['zwölf', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf'];

/** "drei Uhr", "halb vier" */
function timeWords(hour: number, minute: number): string {
  if (minute === 30) return `halb ${HOURS[(hour + 1) % 12]}`;
  return hour % 12 === 1 ? 'ein Uhr' : `${HOURS[hour % 12]} Uhr`;
}

type Hand = 'hour' | 'minute';
/** Where the handles sit, from the center; the face has a radius of 100. */
const GRIP: Record<Hand, number> = { hour: 27, minute: 53 };
const GRIP_RADIUS = 14.5;

const polar = (turn: number, reach: number): Point => [
  Math.sin(turn * 2 * Math.PI) * reach, -Math.cos(turn * 2 * Math.PI) * reach,
];
/** Same angle as `turn`, but as close to `near` as possible: no spinning around. */
const closeTo = (turn: number, near: number) => turn - Math.round(turn - near);

interface Hands { hour: number; minute: number; }

export default function ClockView({ question, seed, done, hint, onSolved, onMistake, say }: KindProps<ClockQuestion>) {
  const { minute, pic } = question;
  const hour = question.hour % 12;
  const [stage, size] = useSize<HTMLDivElement>();
  const face = useRef<SVGSVGElement>(null);
  const solved = useOnce(onSolved);

  const [time, getTime, setTime] = useLive<Hands>(() => {
    // At least two hours away from the solution, and not one hand on top of the other.
    const hours = Array.from({ length: 9 }, (_, i) => (hour + 2 + i) % 12).filter((h) => h !== 0);
    return { hour: hours[Math.floor(createRng(seed)() * hours.length)], minute: 0 };
  });
  /** The hand in the fingers follows them freely and snaps when released. */
  const [held, getHeld, setHeld] = useLive<{ hand: Hand; turn: number } | null>(null);
  /** The hand a tap on the face moves. */
  const [active, getActive, setActive] = useLive<Hand>(minute === 30 ? 'minute' : 'hour');

  const now: Hands = done ? { hour, minute } : time;
  const isRight = now.hour === hour && now.minute === minute;
  const rest = (hands: Hands) => ({ hour: (hands.hour + hands.minute / 60) / 12, minute: hands.minute / 60 });

  // Turns grow beyond 0..1, so the hands take the short way.
  const shownRef = useRef({ hour: rest(now).hour, minute: rest(now).minute });
  const shown = {
    hour: closeTo(held?.hand === 'hour' ? held.turn : rest(now).hour, shownRef.current.hour),
    minute: closeTo(held?.hand === 'minute' ? held.turn : rest(now).minute, shownRef.current.minute),
  };
  shownRef.current = shown;

  const drop = (hand: Hand, turn: number) => {
    const before = getTime();
    const next = { ...before };
    if (hand === 'hour') next.hour = (Math.round(turn * 12 - before.minute / 60) + 24) % 12;
    // The big hand knows 12 o'clock and, if asked for, half past.
    else next.minute = minute === 30 && Math.abs(closeTo(turn, 0)) > 0.25 ? 30 : 0;
    setTime(next);
    say(timeWords(next.hour, next.minute));
  };

  const turnOf = ([x, y]: Point) => Math.atan2(x, -y) / (2 * Math.PI);
  const { start } = useFinger({
    ref: face, width: 200, height: 200, step: 6, enabled: !done,
    onDown: ([px, py]) => {
      const at: Point = [px - 100, py - 100];
      const turns = rest(getTime());
      const away = (hand: Hand) => {
        const grip = polar(turns[hand], GRIP[hand]);
        return Math.hypot(at[0] - grip[0], at[1] - grip[1]);
      };
      const near: Hand = away('hour') <= away('minute') ? 'hour' : 'minute';
      if (away(near) < GRIP_RADIUS * 1.5) {
        setActive(near);
        setHeld({ hand: near, turn: turns[near] });
      }
    },
    onMove: ([px, py]) => {
      const hand = getHeld()?.hand;
      const at: Point = [px - 100, py - 100];
      // Too close to the center the angle would jump around.
      if (hand && Math.hypot(...at) > 6) setHeld({ hand, turn: turnOf(at) });
    },
    onUp: ([px, py], moved) => {
      const grabbed = getHeld();
      setHeld(null);
      if (grabbed) { if (moved) drop(grabbed.hand, grabbed.turn); return; }
      const at: Point = [px - 100, py - 100];
      if (!moved && Math.hypot(...at) < 100 && Math.hypot(...at) > 12) drop(getActive(), turnOf(at));
    },
  });

  const confirm = () => {
    if (done) return;
    if (isRight) solved();
    else onMistake();
  };

  const beside = size.width > size.height * 1.15;
  const clock = beside ? Math.min(size.height, size.width * 0.62) : Math.min(size.width, size.height - 210);
  const goal = rest({ hour, minute });

  const hand = (kind: Hand, width: number) => {
    const y = -GRIP[kind];
    return (
      <g className={`clock-hand ${kind} ${held?.hand === kind ? 'held' : ''} ${active === kind && !held && !done ? 'active' : ''}`} style={{ transform: `rotate(${shown[kind] * 360}deg)` }}>
        <path d={`M0 12V${y}`} strokeWidth={width} />
        {/* The big hand touches the numbers, the small one points at them. */}
        {kind === 'hour' && <path className="clock-tip" d="M0-51l11 14h-22z" />}
        <circle className="clock-halo" cy={y} r={GRIP_RADIUS} />
        <circle className="clock-grip" cy={y} r={GRIP_RADIUS} data-hand={kind} />
        <path className="clock-arrow" d={`M0 ${y + 6.5}v-13M-5.5 ${y - 1.5}l5.5-5.5 5.5 5.5`} />
      </g>
    );
  };

  return (
    <div className={`kind draw clock ${beside ? 'beside' : 'below'}`} ref={stage}>
      {size.width > 0 && (
        <>
          <svg
            ref={face} className={`clock-face ${done ? 'done' : ''}`} viewBox="-100 -100 200 200" width={clock} height={clock}
            onPointerDown={start} data-clock={done ? undefined : `${hour || 12}:${minute}`} role="img" aria-label={timeWords(now.hour, now.minute)}
          >
            <circle className="clock-rim" r="96" />
            <circle className="clock-inner" r="91" />
            {Array.from({ length: 12 }, (_, i) => <path key={i} className="clock-tick" d="M0-89.5v1.5" transform={`rotate(${i * 30})`} />)}
            {hint && !done && <circle className="draw-glow" cx={polar(hour / 12, 78)[0]} cy={polar(hour / 12, 78)[1]} r="11.5" />}
            {Array.from({ length: 12 }, (_, i) => {
              const [x, y] = polar((i + 1) / 12, 78);
              return <text key={i} x={x} y={y} dy=".36em">{i + 1}</text>;
            })}
            {hint && !done && (['minute', 'hour'] as const).map((kind) => (
              <path key={kind} className={`clock-goal ${kind}`} d={`M0-12V${kind === 'hour' ? -46 : -66}`} transform={`rotate(${goal[kind] * 360})`} />
            ))}
            {hand('minute', 8)}
            {hand('hour', 11)}
            <circle className="clock-pin" r="6" />
          </svg>
          <div className="clock-side">
            <button type="button" className="tile clock-pic" aria-label={pic.name} onClick={() => { if (!done) say(pic.name); }}>
              <span className="emoji">{pic.emoji}</span>
              <span className="clock-digital" aria-hidden>
                <b className="hour">{question.hour}</b>:<b className="minute">{String(minute).padStart(2, '0')}</b>
              </span>
            </button>
            <button type="button" className={`clock-ok ${hint && isRight && !done ? 'glow' : ''}`} aria-label="Fertig" onClick={confirm} disabled={done} data-confirm={done ? undefined : ''}>
              <svg viewBox="0 0 100 100" aria-hidden><path d="M24 53l19 19 34-42" /></svg>
            </button>
          </div>
        </>
      )}
    </div>
  );
}
