/**
 * Renews the pictures of the README. Needs a running server:
 *
 *   npm run build && npm run preview
 *   npm run screenshots
 */
import { mkdirSync, readFileSync, statSync } from 'node:fs';

import { STICKERS } from '../src/core/round.ts';
import { Chrome, sleep } from './chrome.mjs';

const BASE = (process.env.BASE ?? 'http://localhost:3000/').replace(/\/*$/, '/');
const OUT = 'docs/bilder';
/** A round that is well under way. */
const ROUND = ['add-aepfel', 'letters-apfel-haus-sonne', 'shadow-tiere'];
const AFTER = ['rhyme-haus-maus', 'memory-obst', 'oddone-nicht-essbar', 'trace-a'];
const PROGRESS = { solved: {}, stars: 43, stickers: STICKERS.filter((_, i) => i % 5 === 0).map((s) => s.emoji) };

const { questions } = JSON.parse(readFileSync(new URL('../src/catalog/katalog.json', import.meta.url), 'utf8'));
const $ = (selector) => `document.querySelector(${JSON.stringify(selector)})`;

mkdirSync(OUT, { recursive: true });
const chrome = await Chrome.launch(BASE);
let visit = 0;

const open = async (hash, round = null) => {
  visit += 1;
  await chrome.evaluate(`localStorage.clear();
    localStorage.setItem('quizkids-progress', ${JSON.stringify(JSON.stringify(PROGRESS))});
    localStorage.setItem('quizkids-round', ${JSON.stringify(JSON.stringify(round))})`);
  await chrome.goto(`${BASE}?${visit}${hash}`);
};
const play = async (id, seed = 7) => {
  if (!questions.some((q) => q.id === id)) throw new Error(`Frage fehlt im Katalog: ${id}`);
  await open('#/spiel', { ids: [...ROUND, id, ...AFTER], position: ROUND.length, seed, only: null });
  await chrome.until($(`[data-question="${id}"]`));
  await sleep(700);
};
const shot = async (name) => {
  const file = `${OUT}/${name}.png`;
  await chrome.shot(file);
  console.log(`  ${file} (${Math.round(statSync(file).size / 1024)} kB)`);
};

try {
  await chrome.view(1280, 800, { touch: true });

  await open('#/');
  await sleep(500);
  await shot('01-start');

  await open('#/spiele');
  await sleep(500);
  await shot('02-spiele');

  // Two children have started to count.
  await play('number-marienkaefer');
  for (const i of [0, 1, 2]) await chrome.tap(`document.querySelectorAll('.thing')[${i}]`);
  await sleep(500);
  await shot('03-zaehlen');

  // Some pieces lie, the next one is in the air.
  await play('jigsaw-bauernhof');
  for (let i = 0; i < 2; i += 1) {
    const goal = await chrome.evaluate(`${$('[data-item]')}.dataset.goal`);
    await chrome.drag($(`[data-item="${goal}"]`), $(`[data-drop="${goal}"]`));
    await sleep(500);
  }
  // Not quite there yet, otherwise nobody sees that it is still moving.
  const nearly = `({ getBoundingClientRect() {
    const { x, y, width, height } = document.querySelector('[data-drop="' + [...document.querySelectorAll('[data-item]')].at(-1).dataset.goal + '"]').getBoundingClientRect();
    return new DOMRect(x + 100, y - 45, width, height);
  } })`;
  await chrome.drag('[...document.querySelectorAll("[data-item]")].at(-1)', nearly, async () => { await sleep(300); await shot('04-puzzle'); });

  await play('maze-hund-knochen');
  const way = await chrome.evaluate(`(() => {
    const el = ${$('[data-strokes]')};
    const r = el.getBoundingClientRect();
    return JSON.parse(el.dataset.strokes)[0].map(([x, y]) => ({ x: r.x + r.width * x, y: r.y + r.height * y }));
  })()`);
  await chrome.stroke(way.slice(0, Math.ceil(way.length * 0.6)));
  await sleep(500);
  await shot('05-labyrinth');

  await play('differences-winter');
  for (let i = 0; i < 2; i += 1) { await chrome.tap($('[data-right]')); await sleep(200); }
  await sleep(700);
  await shot('06-unterschiede');

  await play('clock-ballspielen');
  await shot('07-uhr');

  await open('#/geschafft', { ids: [...ROUND, ...AFTER], position: ROUND.length + AFTER.length, seed: 11, only: null });
  await chrome.tap($('.treasure'));
  await chrome.until($('.won'));
  await sleep(1500);
  await shot('08-geschafft');

  await open('#/eltern');
  const [a, b] = await chrome.evaluate(`${$('[data-gate]')}.dataset.gate.split('x').map(Number)`);
  for (const digit of String(a * b)) await chrome.tap($(`[aria-label="Ziffer ${digit}"]`));
  await chrome.until($('.parents'));
  await sleep(300);
  await shot('09-eltern');
} finally {
  await chrome.close();
}
