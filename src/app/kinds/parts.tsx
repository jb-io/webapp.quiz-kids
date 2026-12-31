/** Building blocks shared by the tap and drag views. */
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ButtonHTMLAttributes, CSSProperties, PointerEvent as ReactPointerEvent, ReactNode } from 'react';

import { fitGrid } from '../../core/board.ts';
import type { Pic } from '../../core/types.ts';

/** Custom properties are missing in React's CSSProperties. */
export const vars = (values: Record<`--${string}`, string | number>): CSSProperties => values as CSSProperties;

export const cls = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(' ');

/** Fills the stage; everything inside is measured against it (container units). */
export function Stage({ name, children }: { name: string; children: ReactNode }) {
  return <div className="kind tap"><div className={`tap-in tap-${name}`}>{children}</div></div>;
}

/* -------------------------------------------------------------------- tap */

/** A finger may leave the button by this much and still counts as a tap. */
const SLIP = 24;

interface TapProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onClick'> { onTap: () => void; }

/**
 * A button for small hands. The browser sends no click if a second finger
 * rests on the tablet, if two children tap at the same time or if the finger
 * slips, therefore taps are recognised from the pointer events.
 */
export function Tap({ onTap, onPointerDown, ...rest }: TapProps) {
  // Browsers do send pointer events to disabled buttons.
  const tap = () => { if (!rest.disabled) onTap(); };
  const pointer = useRef<number | null>(null);
  const up = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (pointer.current !== event.pointerId) return;
    pointer.current = null;
    const box = event.currentTarget.getBoundingClientRect();
    const { clientX: x, clientY: y } = event;
    if (x >= box.left - SLIP && x <= box.right + SLIP && y >= box.top - SLIP && y <= box.bottom + SLIP) tap();
  };
  return (
    <button
      type="button"
      {...rest}
      onPointerDown={(e) => { if (e.button === 0) pointer.current = e.pointerId; onPointerDown?.(e); }}
      onPointerUp={up}
      onPointerCancel={() => { pointer.current = null; }}
      // Keyboard and assistive technology: a click without a pointer.
      onClick={(e) => { if (e.detail === 0) tap(); }}
      onContextMenu={(e) => e.preventDefault()}
    />
  );
}

/* ------------------------------------------------------------------- grid */

interface GridProps {
  /** Number of cells to make room for; may be larger than the number of children. */
  count: number;
  max?: number;
  minCols?: number;
  maxCols?: number;
  /** Share of the width between two cells. */
  gapShare?: number;
  className?: string;
  children: ReactNode;
}

/** Square cells, as large as the available area allows. Children read their size from `--cell`. */
export function Grid({ count, max = 320, minCols, maxCols, gapShare = 0.02, className, children }: GridProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [area, setArea] = useState({ width: 0, height: 0 });

  useLayoutEffect(() => {
    const el = ref.current!;
    const measure = () => setArea((old) => (
      old.width === el.clientWidth && old.height === el.clientHeight ? old : { width: el.clientWidth, height: el.clientHeight }));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const gap = Math.round(Math.min(48, Math.max(8, area.width * gapShare)));
  const { cols, size } = fitGrid({ count, ...area, gap, max, minCols, maxCols });
  return (
    <div ref={ref} className={cls('grid', className)}>
      <div className="grid-in" style={{ width: cols * size + (cols - 1) * gap, ...vars({ '--cell': `${size}px`, '--gap-in': `${gap}px` }) }}>
        {children}
      </div>
    </div>
  );
}

/* --------------------------------------------------------------- pictures */

export function Emoji({ pic, className }: { pic: Pic; className?: string }) {
  return <span className={cls('emoji', className)} role="img" aria-label={pic.name}>{pic.emoji}</span>;
}

/* ------------------------------------------------------------------ state */

/** Marks something as wrong for the length of the wobble. */
export function useWobble() {
  const [wrong, setWrong] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const wobble = useCallback((id: string) => {
    clearTimeout(timer.current);
    setWrong(id);
    timer.current = setTimeout(() => setWrong(null), 450);
  }, []);
  return { wrong, wobble };
}

/**
 * State that event handlers can read at once: two children may tap before
 * React has rendered again, and `onSolved` must be called exactly once.
 */
export function useLive<T>(initial: () => T) {
  const [value, setValue] = useState(initial);
  const live = useRef(value);
  const set = useCallback((next: T) => { live.current = next; setValue(next); }, []);
  return { value, live, set };
}
