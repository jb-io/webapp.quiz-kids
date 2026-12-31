/** Short, soft synthesised sounds: no audio files, nothing to load (A2). */
import { unlocked } from './unlock.ts';

let context: AudioContext | null = null;
void unlocked.then(() => {
  try {
    context = new AudioContext();
  } catch { /* no audio device: the game works without */ }
});

/** [frequency in Hz, start in s, length in s, volume] */
type Note = [number, number, number, number?];

const SOUNDS = {
  tap: [[520, 0, 0.09, 0.05]],
  step: [[660, 0, 0.14], [880, 0.08, 0.2]],
  /** Two low, round notes, a friendly "uh-oh" instead of a buzzer. */
  oops: [[330, 0, 0.18, 0.08], [277, 0.16, 0.26, 0.08]],
  right: [[523, 0, 0.22], [659, 0.1, 0.22], [784, 0.2, 0.22], [1047, 0.3, 0.45]],
  fanfare: [[523, 0, 0.2], [523, 0.16, 0.2], [659, 0.32, 0.2], [784, 0.48, 0.3], [659, 0.72, 0.2], [1047, 0.88, 0.7], [784, 0.88, 0.7, 0.06]],
} satisfies Record<string, Note[]>;

export type Sound = keyof typeof SOUNDS;

export function play(sound: Sound): void {
  if (!context) return;
  void context.resume();
  for (const [frequency, at, length, volume = 0.12] of SOUNDS[sound] as Note[]) {
    const start = context.currentTime + at;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.value = frequency;
    // A short attack avoids the click of a hard start.
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + length);
  }
}
