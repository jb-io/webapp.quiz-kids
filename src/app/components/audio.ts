/** The one audio output for sounds and voice, there after the first touch. */
import { unlocked } from './unlock.ts';

let context: AudioContext | null = null;
void unlocked.then(() => {
  try {
    // iPads: be heard although the ringer is switched off, like a video.
    const { audioSession } = navigator as { audioSession?: { type: string } };
    if (audioSession) audioSession.type = 'playback';
    context = new AudioContext();
  } catch { /* no audio device: the game works without */ }
});

/** Null before the first touch and on devices without sound. */
export function output(): AudioContext | null {
  // Browsers pause it, e.g. after a call or another app.
  if (context && context.state !== 'running') void context.resume().catch(() => undefined);
  return context;
}
