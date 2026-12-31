/** Fips' own voice: recorded texts from `src/voice/fips.bin` (Architecture.md, A12). */
import packUrl from '../../voice/fips.bin?url';
import { readPack } from '../../core/voicepack.ts';
import type { VoicePack } from '../../core/voicepack.ts';
import { output } from './audio.ts';

/** On the very first visit the voice may still be on its way. */
const PATIENCE = 4000;

async function load(): Promise<VoicePack | null> {
  try {
    // The standalone file carries it inside the page (vite.config.ts).
    const embedded = document.getElementById('voice-pack')?.textContent;
    const response = await fetch(embedded ? `data:application/octet-stream;base64,${embedded}` : packUrl);
    return response.ok ? readPack(await response.arrayBuffer()) : null;
  } catch (err) {
    console.warn('Recorded voice is not available, the device speaks instead:', err);
    return null;
  }
}
const pack = load();
let patience: Promise<null> | null = null;

/** Null: nobody has recorded this text, or there is no way to play it. */
export async function recordingOf(text: string): Promise<AudioBuffer | null> {
  patience ??= new Promise((resolve) => { setTimeout(resolve, PATIENCE, null); });
  const clip = (await Promise.race([pack, patience]))?.clip(text);
  // A copy: decoding takes the data away from its owner.
  return clip ? output()?.decodeAudioData(clip.slice().buffer).catch(() => null) ?? null : null;
}

let playing: AudioBufferSourceNode | null = null;

/** Resolves at the end, also if `stopRecording` cuts it short. */
export function playRecording(buffer: AudioBuffer): Promise<void> {
  const context = output();
  if (!context) return Promise.resolve();
  return new Promise((resolve) => {
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(context.destination);
    // A paused output never reports the end.
    const watchdog = setTimeout(resolve, buffer.duration * 1000 + 1500);
    source.onended = () => { clearTimeout(watchdog); resolve(); };
    playing = source;
    source.start();
  });
}

export function stopRecording(): void {
  playing?.stop();
  playing = null;
}
