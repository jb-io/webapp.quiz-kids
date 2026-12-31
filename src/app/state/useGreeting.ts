import { useEffect } from 'react';

import { hush, say } from '../components/speech.ts';
import { useStore } from './StateProvider.tsx';

/** Reads a text aloud when the page opens and falls silent when it closes. */
export function useGreeting(text: string): void {
  const { settings: { autoSpeak } } = useStore();
  useEffect(() => {
    if (autoSpeak) void say(text);
    return hush;
  }, [text, autoSpeak]);
}
