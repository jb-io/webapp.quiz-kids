/** What Fips says. Always the next one, so nothing repeats right away. */
function rotate(texts: string[]): () => string {
  let next = Math.floor(Math.random() * texts.length);
  return () => {
    next = (next + 1) % texts.length;
    return texts[next];
  };
}

export const praise = rotate([
  'Super!', 'Das habt ihr zusammen geschafft!', 'Toll gemacht!', 'Juhu, richtig!',
  'Ihr seid ein starkes Team!', 'Prima!', 'Klasse!', 'Zusammen seid ihr richtig schlau!', 'Wunderbar!',
]);

export const encourage = rotate([
  'Fast! Probiert es noch mal.', 'Hm, schaut noch mal genau hin.', 'Das war knapp. Noch ein Versuch!',
  'Macht nichts! Weiter geht’s.', 'Helft euch gegenseitig!',
]);
