/**
 * The voice: every text of the app goes through here. Texts of the app are
 * recorded, the voice of the device steps in for catalogs of one's own.
 */
import { useSyncExternalStore } from 'react';

import { playRecording, recordingOf, stopRecording } from './recordings.ts';
import { unlocked } from './unlock.ts';

const canSpeak = typeof speechSynthesis !== 'undefined';
/** Chrome on Android drops an utterance that directly follows `cancel()`. */
const AFTER_CANCEL = 80;
/** Chrome stops in the middle of long utterances, so longer texts go out in pieces. */
const MAX_LENGTH = 160;
/** Between two recorded texts, like taking a breath. */
const BREATH = 220;

/** Whoever holds the highest number speaks; everybody else has been interrupted. */
let turn = 0;
/** Chrome loses the end event of an utterance that nobody refers to. */
let current: SpeechSynthesisUtterance | null = null;

/** Online voices fall silent without a network, so local ones win. */
function germanVoice(): SpeechSynthesisVoice | null {
  const voices = canSpeak ? speechSynthesis.getVoices().filter((v) => /^de\b/i.test(v.lang.replace('_', '-'))) : [];
  return voices.find((v) => v.localService) ?? voices[0] ?? null;
}

/** The list of voices often arrives late; the component renders again when it does. */
export function useGermanVoice(): SpeechSynthesisVoice | null {
  return useSyncExternalStore((changed) => {
    if (!canSpeak) return () => undefined;
    speechSynthesis.addEventListener?.('voiceschanged', changed);
    return () => speechSynthesis.removeEventListener?.('voiceschanged', changed);
  }, germanVoice);
}

/**
 * Interrupts whatever is being said and reads the texts one after the other.
 * Resolves when they are finished or interrupted. `delay` leaves room for a
 * sound effect.
 */
export async function say(texts: string | string[], delay = 0): Promise<void> {
  turn += 1;
  const mine = turn;
  silence();
  await unlocked;
  await pause(Math.max(delay, AFTER_CANCEL));
  for (const text of [texts].flat().filter(Boolean)) {
    if (mine !== turn) return;
    const recording = await recordingOf(text);
    if (mine !== turn) return;
    if (recording) {
      await playRecording(recording);
      if (mine === turn) await pause(BREATH);
    } else if (canSpeak) await deviceSays(text, () => mine === turn);
  }
}

async function deviceSays(text: string, wanted: () => boolean): Promise<void> {
  if (!germanVoice()) await voicesLoaded();
  for (const piece of pieces(text)) {
    if (!wanted()) return;
    await utter(piece);
  }
}

function silence(): void {
  stopRecording();
  if (canSpeak) speechSynthesis.cancel();
}

export function hush(): void {
  turn += 1;
  silence();
}

// A tablet that is put aside must not go on talking.
document.addEventListener('visibilitychange', () => { if (document.hidden) hush(); });

const pause = (ms: number) => new Promise<void>((resolve) => { setTimeout(resolve, ms); });

/** Waits only for the first text: a device without a German voice speaks anyway. */
let voicesAsked: Promise<void> | null = null;
function voicesLoaded(): Promise<void> {
  voicesAsked ??= Promise.race([
    pause(700),
    new Promise<void>((resolve) => { speechSynthesis.addEventListener?.('voiceschanged', () => resolve(), { once: true }); }),
  ]);
  return voicesAsked;
}

/** Without emojis, cut at the ends of sentences. */
function pieces(text: string): string[] {
  const plain = text.replace(/\p{Extended_Pictographic}|[\u200D\uFE0F\u{1F3FB}-\u{1F3FF}]/gu, ' ').replace(/\s+/g, ' ').trim();
  const out: string[] = [];
  for (const sentence of plain.match(/[^.!?]+[.!?]*\s*/g) ?? []) {
    const last = out.at(-1);
    if (last !== undefined && last.length + sentence.length <= MAX_LENGTH) out[out.length - 1] = last + sentence;
    else out.push(sentence);
  }
  return out;
}

function utter(text: string): Promise<void> {
  return new Promise((resolve) => {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'de-DE';
    utterance.rate = 0.9;
    utterance.pitch = 1.05;
    const voice = germanVoice();
    if (voice) utterance.voice = voice;
    // Some engines never report the end.
    const watchdog = setTimeout(resolve, 3000 + text.length * 130);
    utterance.onend = utterance.onerror = () => { clearTimeout(watchdog); resolve(); };
    current = utterance;
    speechSynthesis.speak(current);
  });
}
