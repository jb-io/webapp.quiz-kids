/** Shared parts of the drawing games: one finger on a surface, size of the stage. */
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent, RefObject } from 'react';

import type { Point } from '../../core/path.ts';

const THRESHOLD = 9;

interface Surface {
  /** The element the coordinates refer to. */
  ref: RefObject<Element | null>;
  /** Size of the element in drawing units. */
  width: number;
  height: number;
  /** Largest distance between two reported points: quick strokes get no holes. */
  step: number;
  enabled: boolean;
  onDown?: (at: Point) => void;
  onMove?: (at: Point) => void;
  /** `moved` is false after a tap, only then. */
  onUp?: (at: Point, moved: boolean) => void;
}

/**
 * Follows a single finger, pen or mouse. Further fingers — the second child —
 * are ignored until it is lifted. Handlers may run several times between two
 * renders, so they must keep their state in `useLive`.
 */
export function useFinger(surface: Surface) {
  const live = useRef(surface);
  const cleanup = useRef<(() => void) | null>(null);
  const moved = useRef(false);

  useLayoutEffect(() => { live.current = surface; });
  useEffect(() => () => cleanup.current?.(), []);

  const start = useCallback((event: ReactPointerEvent) => {
    if (event.button !== 0 || !live.current.enabled) return;
    if (cleanup.current) {
      if (!event.isPrimary) return;
      // A new first finger: the end of the old stroke got lost.
      cleanup.current();
    }
    const { pointerId, clientX, clientY } = event;
    moved.current = false;

    const toUnits = (x: number, y: number): Point => {
      const { ref, width, height } = live.current;
      const box = ref.current!.getBoundingClientRect();
      return [((x - box.left) / box.width) * width, ((y - box.top) / box.height) * height];
    };
    let last = toUnits(clientX, clientY);

    const move = (e: PointerEvent) => {
      if (e.pointerId !== pointerId) return;
      if (!moved.current && Math.hypot(e.clientX - clientX, e.clientY - clientY) < THRESHOLD) return;
      moved.current = true;
      const events = e.getCoalescedEvents?.() ?? [];
      for (const one of events.length ? events : [e]) {
        const next = toUnits(one.clientX, one.clientY);
        const parts = Math.max(1, Math.ceil(Math.hypot(next[0] - last[0], next[1] - last[1]) / live.current.step));
        for (let i = 1; i <= parts && live.current.enabled; i += 1) {
          live.current.onMove?.([last[0] + ((next[0] - last[0]) * i) / parts, last[1] + ((next[1] - last[1]) * i) / parts]);
        }
        last = next;
      }
    };
    const end = (e: PointerEvent) => {
      if (e.pointerId !== pointerId) return;
      cleanup.current?.();
      if (live.current.enabled) live.current.onUp?.(last, moved.current || e.type === 'pointercancel');
      // The click follows right after pointerup, before this timer.
      setTimeout(() => { moved.current = false; }, 0);
    };

    // On the window instead of a pointer capture: children keep their clicks.
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
    cleanup.current = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
      cleanup.current = null;
    };
    live.current.onDown?.(last);
  }, []);

  /** True for the click that follows a stroke. */
  const wasMoved = useCallback(() => moved.current, []);
  return { start, wasMoved };
}

/** State that handlers can read back at once, without waiting for a render. */
export function useLive<T>(initial: T | (() => T)) {
  const [value, setValue] = useState(initial);
  const ref = useRef(value);
  const get = useCallback(() => ref.current, []);
  const set = useCallback((next: T) => { ref.current = next; setValue(() => next); }, []);
  return [value, get, set] as const;
}

/** Calls `callback` at most once, however fast the fingers are. */
export function useOnce(callback: () => void) {
  const called = useRef(false);
  return () => {
    if (called.current) return;
    called.current = true;
    callback();
  };
}

/** Size of the stage in pixels; 0 until it is measured, before the first paint. */
export function useSize<E extends HTMLElement>() {
  const ref = useRef<E>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  useLayoutEffect(() => {
    const el = ref.current!;
    const measure = () => setSize((old) => (
      old.width === el.clientWidth && old.height === el.clientHeight ? old : { width: el.clientWidth, height: el.clientHeight }));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, size] as const;
}

/** Largest box of the given proportion that fits. */
export function fit(width: number, height: number, ratio: number) {
  const w = Math.max(0, Math.min(width, height * ratio));
  return { width: w, height: w / ratio };
}
