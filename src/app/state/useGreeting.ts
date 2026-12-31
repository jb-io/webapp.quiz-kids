import { useEffect } from 'react';

import { hush, say } from '../components/speech.ts';
import { useStore } from './StateProvider.tsx';

/** Reads texts aloud when the page opens and falls silent when it closes. */
export function useGreeting(...texts: string[]): void {
  const { settings: { autoSpeak } } = useStore();
  const all = texts.join('\n');
  useEffect(() => {
    if (autoSpeak) void say(all.split('\n'));
    return hush;
  }, [all, autoSpeak]);
}
