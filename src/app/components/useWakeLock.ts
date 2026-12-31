import { useEffect } from 'react';

/** Keeps the screen on while the component is visible, where the browser can. */
export function useWakeLock(): void {
  useEffect(() => {
    let lock: WakeLockSentinel | null = null;
    let left = false;
    const request = async () => {
      if (document.hidden || !navigator.wakeLock) return;
      try {
        lock = await navigator.wakeLock.request('screen');
        if (left) void lock.release();
      } catch { /* low battery: then the screen may go dark */ }
    };
    void request();
    // The browser gives the lock up whenever the page is hidden.
    document.addEventListener('visibilitychange', request);
    return () => {
      left = true;
      document.removeEventListener('visibilitychange', request);
      void lock?.release();
    };
  }, []);
}
