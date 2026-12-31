/**
 * All recordings in one file: length of the index (4 bytes, little endian),
 * the index as JSON, then the MP3 data of all clips back to back.
 */
export interface VoiceIndex {
  /** Voice and settings; a change means that everything is recorded again. */
  recipe: string;
  /** Text → [start, length] in bytes, counted from the first clip. */
  clips: Record<string, [number, number]>;
}

export interface VoicePack {
  recipe: string;
  texts: string[];
  /** MP3 data, null if there is no recording of this text. */
  clip: (text: string) => Uint8Array<ArrayBuffer> | null;
}

export function readPack(buffer: ArrayBuffer): VoicePack {
  const size = new DataView(buffer).getUint32(0, true);
  const { recipe, clips } = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, size))) as VoiceIndex;
  const index = new Map(Object.entries(clips));
  return {
    recipe,
    texts: [...index.keys()],
    clip(text) {
      const place = index.get(text);
      return place ? new Uint8Array(buffer, 4 + size + place[0], place[1]) : null;
    },
  };
}

export function writePack(recipe: string, recordings: ReadonlyMap<string, Uint8Array>): Uint8Array<ArrayBuffer> {
  const clips: VoiceIndex['clips'] = {};
  let end = 0;
  for (const [text, data] of recordings) {
    clips[text] = [end, data.length];
    end += data.length;
  }
  const head = new TextEncoder().encode(JSON.stringify({ recipe, clips } satisfies VoiceIndex));
  const out = new Uint8Array(4 + head.length + end);
  new DataView(out.buffer).setUint32(0, head.length, true);
  out.set(head, 4);
  for (const [text, data] of recordings) out.set(data, 4 + head.length + clips[text][0]);
  return out;
}
