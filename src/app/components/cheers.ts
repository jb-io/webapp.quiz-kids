import { COMFORT, PRAISE } from '../../core/spoken.ts';

/** What Fips says. Always the next one, so nothing repeats right away. */
function rotate(texts: string[]): () => string {
  let next = Math.floor(Math.random() * texts.length);
  return () => {
    next = (next + 1) % texts.length;
    return texts[next];
  };
}

export const praise = rotate(PRAISE);
export const encourage = rotate(COMFORT);
