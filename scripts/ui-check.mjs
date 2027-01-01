/**
 * Plays Quiz-Kids in the real browser like the children do: all questions,
 * all sizes, mouse and several fingers, mistakes, a whole round, the parents' area,
 * the voice, without network and without storage. Needs a running server:
 *
 *   npm run build && npm run preview
 *   npm run check:ui
 *
 * The parts do not depend on each other and run side by side, each in its own
 * browser. PARTS=flow,speech runs a selection, SHOTS=<folder> keeps pictures,
 * BASE=<url> checks another address, e.g. the published page.
 */
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

import { maxLevel } from '../src/core/difficulty.ts';
import { QUESTION_TYPES, TYPE_LABELS } from '../src/core/labels.ts';
import { STICKERS } from '../src/core/round.ts';
import { readPack } from '../src/core/voicepack.ts';
import { Chrome, sleep, solve } from './chrome.mjs';

const BASE = (process.env.BASE ?? 'http://localhost:3000/').replace(/\/*$/, '/');
const LOCAL = ['localhost', '127.0.0.1'].includes(new URL(BASE).hostname);
const SHOTS = process.env.SHOTS;
const FIRST_PORT = 9360;
/** So many browsers at a time; more than processor cores would only wait for each other. */
const BROWSERS = Number(process.env.BROWSERS) || 6;
const TABLET = [1280, 800, { touch: true }];
/** Smallest tappable size, like `--tap` in base.css. */
const MIN_TAP = 72;

const { questions } = JSON.parse(readFileSync(new URL('../src/catalog/katalog.json', import.meta.url), 'utf8'));
const pack = readPack(new Uint8Array(readFileSync(new URL('../src/voice/fips.bin', import.meta.url))).buffer);
/** Runs in the page, too: tells recordings apart by their data. */
function clipKey(bytes) {
  let sum = bytes.length;
  for (const byte of bytes) sum = (Math.imul(sum, 31) + byte) >>> 0;
  return sum;
}
const CLIPS = Object.fromEntries(pack.texts.map((text) => [clipKey(pack.clip(text)), text]));
assert.equal(Object.keys(CLIPS).length, pack.texts.length, 'jede Aufnahme ist unverwechselbar');
const scratch = mkdtempSync(join(tmpdir(), 'quizkids-check-'));
if (SHOTS) mkdirSync(SHOTS, { recursive: true });

/** Every `of`-th entry: the shares together are the whole list. */
const shareOf = (list, share, of) => list.filter((_, i) => i % of === share);
const ofType = (type) => questions.filter((q) => q.type === type);
/** One question per type: the hardest one has the most things on the screen. */
const onePerType = QUESTION_TYPES.map((type) => ofType(type).reduce((a, b) => (JSON.stringify(b).length + b.level * 1000 > JSON.stringify(a).length + a.level * 1000 ? b : a)));
const spokenText = (question) => question.spoken ?? question.prompt;

const $ = (selector) => `document.querySelector(${JSON.stringify(selector)})`;
const DONE = `${$('.game-page')}?.dataset.done === "true"`;
const button = (text) => `[...document.querySelectorAll('button, a, label')].find((b) => b.textContent.trim().startsWith(${JSON.stringify(text)}))`;
const labelled = (label) => $(`[aria-label=${JSON.stringify(label)}]`);
const onPage = (hash) => `location.hash === ${JSON.stringify(hash)}`;

/**
 * Runs in the page: everything that is cut off, covered, too small or makes
 * the page scroll. Measures final positions, not moving ones.
 */
function layoutFaults(minTap) {
  for (const animation of document.getAnimations()) {
    try { animation.finish(); } catch { animation.cancel(); }
  }
  const faults = [];
  const page = document.documentElement;
  if (page.scrollWidth > innerWidth || page.scrollHeight > innerHeight) faults.push(`Seite scrollt (${page.scrollWidth}x${page.scrollHeight})`);
  const name = (el) => `${el.tagName.toLowerCase()}.${el.getAttribute('class') ?? ''}`.trim();
  const outside = (r, box) => Math.max(box.left - r.left, box.top - r.top, r.right - box.right, r.bottom - box.bottom);
  const screen = { left: 0, top: 0, right: innerWidth, bottom: innerHeight };
  const main = document.querySelector('main');
  const stage = document.querySelector('.stage');

  for (const el of main.querySelectorAll('*')) {
    // The picture on a piece of the puzzle is cut to its outline, which is measured itself.
    if (el.closest('.confetti, clipPath, .visually-hidden') || el.matches('image')) continue;
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    // What a drawing cuts off itself, e.g. clouds at its border, is intended.
    const drawing = el.closest('svg');
    if (drawing && drawing !== el && (getComputedStyle(drawing).overflow === 'hidden' || !stage?.contains(el))) continue;
    const over = outside(r, stage?.contains(el) && el !== stage ? stage.getBoundingClientRect() : screen);
    if (over > 1) faults.push(`${name(el)} ragt ${Math.round(over)}px hinaus`);
    if (el instanceof HTMLElement && el.childNodes.length > 0 && getComputedStyle(el).overflow !== 'visible' && !el.matches('.parents, main')
      && (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1)) faults.push(`${name(el)} schneidet Inhalt ab`);
  }
  for (const el of main.querySelectorAll('.bubble, .notice, .big-tile, .go')) {
    const range = document.createRange();
    range.selectNodeContents(el);
    if (outside(range.getBoundingClientRect(), el.getBoundingClientRect()) > 1) faults.push(`${name(el)}: Text passt nicht hinein`);
  }
  for (const el of main.querySelectorAll('.game-name')) {
    // Without help from hyphens: not every device knows German ones.
    Object.assign(el.style, { overflowWrap: 'normal', hyphens: 'none' });
    if (el.scrollWidth > el.clientWidth + 1) faults.push(`„${el.textContent}“ wird mitten im Wort umgebrochen`);
  }
  for (const el of main.querySelectorAll('button, a, [data-right], [data-hand]')) {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || getComputedStyle(el).visibility === 'hidden') continue;
    // Dots and the hands of the clock react to a finger right next to them, too.
    const reach = Math.min(r.width, r.height) * (el instanceof SVGElement ? 1.3 : 1);
    if (reach < minTap - 0.5) faults.push(`${name(el)} ist nur ${Math.round(reach)}px groß`);
    const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    const same = top && (el.contains(top) || top.contains(el) || (top.closest('svg') && top.closest('svg') === el.closest('svg')) || el.classList.contains('differences-spot'));
    if (!same) faults.push(`${name(el)} ist verdeckt von ${top ? name(top) : 'nichts'}`);
  }
  return [...new Set(faults)].slice(0, 6);
}

/** Solution attributes that are left over, must be none once a task is solved. */
const LEFT_OVER = `['right', 'pair', 'item', 'goal', 'strokes', 'clock', 'confirm'].filter((a) => document.querySelector('[data-' + a + ']'))`;

function part(chrome, name) {
  let visit = 0;
  const shot = async (file, wait = 0) => {
    if (!SHOTS) return;
    await sleep(wait);
    await chrome.shot(join(SHOTS, `${file}.png`));
  };
  const stored = (key) => chrome.evaluate(`JSON.parse(localStorage.getItem('quizkids-${key}'))`);
  const store = (key, value) => chrome.evaluate(`localStorage.setItem('quizkids-${key}', ${JSON.stringify(JSON.stringify(value))})`);
  /** A real page load: changing the hash alone would keep the old state. */
  const open = (hash) => { visit += 1; return chrome.goto(`${BASE}?${name}${visit}${hash}`); };
  const fits = async (what, minTap = MIN_TAP) => {
    const faults = await chrome.evaluate(`(${layoutFaults})(${minTap})`);
    assert.ok(faults.length === 0, `${what}: ${faults.join('; ')}`);
  };
  const noErrors = (what) => assert.deepEqual(chrome.errors, [], `${what}: Fehler in der Konsole`);

  /** Opens a question on the real game page, in a round of its own. */
  const show = async (question, { settings, catalog: own, others = [], seed = 7 } = {}) => {
    await chrome.evaluate('localStorage.clear()');
    if (own) await store('catalog', own);
    if (settings) await store('settings', settings);
    await store('round', { ids: [question.id, ...others], position: 0, seed, only: null });
    await open('#/spiel');
    await chrome.until($(`[data-question="${question.id}"]`));
    // Drawn games measure the stage before they show anything.
    await chrome.until(`${$('.stage')}.querySelector('button, svg')`);
  };
  /** Exactly one star, a way on, and nothing that still gives the solution away. */
  const rewarded = async (question) => {
    await sleep(60);
    const progress = await stored('progress');
    assert.equal(progress.stars, 1, `${question.id}: ${progress.stars} Sterne statt einem`);
    assert.deepEqual(progress.solved, { [question.id]: 1 });
    assert.equal(await chrome.evaluate('document.querySelectorAll(".trail .star.filled").length'), 1, `${question.id}: Stern fehlt im Kopf`);
    assert.deepEqual(await chrome.evaluate(LEFT_OVER), [], `${question.id}: Lösungsattribute bleiben stehen`);
    assert.ok(await chrome.evaluate(`Boolean(${$('[data-next]')})`), `${question.id}: Weiter-Knopf fehlt`);
  };
  const play = async (question, options) => {
    await solve(chrome, DONE, options).catch((err) => { throw new Error(`${question.id}: ${err.message}`); });
    await rewarded(question);
  };
  /** The button grows only after a moment, so that nobody taps it by accident. */
  const nextReady = () => chrome.until(`${$('[data-next]')}?.getBoundingClientRect().width > 100`);
  const next = async () => { await nextReady(); await chrome.tap($('[data-next]')); };

  /* ------------------------------------------------------------- catalog */

  async function catalog(share, of) {
    const mine = shareOf(questions, share, of);
    for (const question of mine) {
      await show(question);
      await shot(`${question.type}-${question.id}-1`, 500);
      await fits(question.id);
      await play(question);
      await shot(`${question.type}-${question.id}-2`, 3300);
      await fits(`${question.id} gelöst`);
      await next();
      await chrome.until(onPage('#/geschafft'));
      noErrors(question.id);
    }
    return `${mine.length} Fragen gelöst, je ein Stern`;
  }

  /* --------------------------------------------------------------- sizes */

  async function sizes(width, height, share, of) {
    const mine = shareOf(questions, share, of);
    const played = shareOf(onePerType, share, of);
    await chrome.view(width, height, { touch: true });
    // The arrangement of every question, the interaction once per type.
    for (const question of mine) {
      await show(question);
      await fits(`${question.id} bei ${width}x${height}`);
    }
    for (const question of played) {
      await show(question);
      await shot(`${width}x${height}-${question.type}`, 500);
      await play(question);
      await fits(`${question.id} gelöst bei ${width}x${height}`);
    }
    for (const [page, hash] of share > 0 ? [] : [['Start', '#/'], ['Spielauswahl', '#/spiele'], ['Album', '#/album'], ['Elterntor', '#/eltern']]) {
      await store('progress', { solved: {}, stars: 123, stickers: STICKERS.map((s) => s.emoji) });
      await open(hash);
      await shot(`${width}x${height}-${page}`, 400);
      await fits(`${page} bei ${width}x${height}`);
    }
    noErrors(`${width}x${height}`);
    return `${mine.length} Fragen passen, ${played.length} gelöst, Tippziele ab ${MIN_TAP}px`;
  }

  /** Levels beyond the catalog: more things on the same stage. */
  async function levels(width, height, share, of) {
    await chrome.view(width, height, { touch: true });
    const all = [...onePerType.filter(({ type }) => maxLevel(type) > 2 && type !== 'number'), ...['count', 'hear'].map((mode) => ofType('number').find((q) => q.mode === mode))];
    const mine = shareOf(all, share, of);
    const things = {
      memory: ['.card', 16, 20], slide: ['.slide-tile', 8, 8], jigsaw: ['.jigsaw-piece', 12, 16], compare: ['.meadow', 2, 2],
      maze: ['.maze-pebbles', 54, 77],
    };
    for (const question of mine) {
      for (const level of [3, 4]) {
        const what = `${question.id}, Stufe ${level} bei ${width}x${height}`;
        const settings = { typeLevels: { [question.type]: level } };
        // Other seeds bring other numbers.
        if (['number', 'add', 'compare'].includes(question.type)) {
          for (const seed of [1, 2, 3, 4, 5, 6]) { await show(question, { settings, seed }); await fits(`${what}, seed ${seed}`); }
        }
        await show(question, { settings });
        await shot(`level${level}-${width}x${height}-${question.id}`, 500);
        await fits(what);
        if (things[question.type]) {
          const [selector, ...counts] = things[question.type];
          assert.equal(await chrome.evaluate(`document.querySelectorAll('${selector}').length`), counts[level - 3], what);
        }
        await play(question);
        await fits(`${what}, gelöst`);
      }
    }
    noErrors(`Stufen ${width}x${height}`);
    return `${mine.length} Fragen auf zwei höheren Stufen passen und sind gelöst`;
  }

  /** The children turn the tablet in the middle of a task. */
  async function turn() {
    for (const question of onePerType) {
      await chrome.view(...TABLET);
      await show(question);
      // Lines are followed in one go: begin one, so that something is half done.
      const line = await chrome.evaluate(`(() => {
        const el = document.querySelector('[data-strokes]');
        if (!el) return null;
        const r = el.getBoundingClientRect();
        const points = JSON.parse(el.dataset.strokes)[0];
        return points.slice(0, Math.ceil(points.length / 2)).map(([x, y]) => ({ x: r.x + r.width * x, y: r.y + r.height * y }));
      })()`);
      if (line) await chrome.stroke(line);
      await chrome.view(800, 1280, { touch: true });
      let turned = 0;
      await play(question, {
        onStep: async () => {
          turned += 1;
          if (turned > 3) return;
          await chrome.view(...(turned % 2 ? TABLET : [800, 1280, { touch: true }]));
        },
      });
      await fits(`${question.id} nach dem Drehen`);
    }
    noErrors('Drehen');
    return `${onePerType.length} Spielarten mitten in der Aufgabe gedreht und gelöst`;
  }

  async function mouse() {
    for (const question of onePerType) {
      await show(question);
      await play(question);
      noErrors(question.id);
    }
    return `${onePerType.length} Spielarten gelöst`;
  }

  /** Every kind that knows mistakes: one costs nothing, the second one shows the way. */
  async function hints() {
    const drag = async () => {
      const { item, goal } = await chrome.evaluate(`({ ...${$('[data-item]')}.dataset })`);
      await chrome.drag($(`[data-item="${item}"]`), `[...document.querySelectorAll('[data-drop]')].find((z) => z.dataset.drop !== ${JSON.stringify(goal)})`);
    };
    const tap = (selector) => () => chrome.tap($(selector));
    const other = tap('.option:not([data-right]), .meadow:not([data-right]), .thumb:not([data-right]), .tangle-hero:not([data-right]):not(.pale)');
    const wrong = {
      letters: drag, shadow: drag, sort: drag, order: drag, jigsaw: drag,
      number: other, add: other, compare: other, pattern: other, oddone: other, rhyme: other, noise: other, findall: other, yesno: other, tangle: other,
      clock: tap('[data-confirm]'),
      dots: () => chrome.tap('document.querySelectorAll(".dots-dot")[3]'),
      // Single misses while searching are no mistake.
      differences: async () => { for (let i = 0; i < 4; i += 1) await chrome.tapIn($('.differences-picture'), 0.03, 0.97); },
    };
    const lit = '[...document.querySelectorAll(".hint, .glow, .draw-glow, .dots-hint, .clock-goal")].length';
    for (const [type, act] of Object.entries(wrong)) {
      const question = ofType(type)[0];
      await show(question);
      await act();
      await sleep(100);
      assert.equal(await chrome.evaluate(lit), 0, `${question.id}: Hinweis schon nach einem Fehlversuch`);
      assert.ok(await chrome.evaluate(`!${$('.bubble')}.textContent.includes(${JSON.stringify(question.prompt)})`), `${question.id}: Fips tröstet nicht`);
      await act();
      await chrome.until(`${lit} > 0`).catch(() => assert.fail(`${question.id}: kein Hinweis nach zwei Fehlversuchen`));
      await shot(`hint-${type}`, 700);
      await fits(`${question.id} mit Hinweis`);
      await play(question);
    }
    noErrors('Hinweise');
    return `${Object.keys(wrong).length} Spielarten zeigen nach zwei Fehlversuchen die Lösung und kosten nichts`;
  }

  /* ------------------------------------------------------------- fingers */

  /**
   * Two children at once. The emulation sends no touch events any more after
   * two fingers and a page load, therefore everything happens in one page.
   */
  async function fingers() {
    const pick = (id) => questions.find((q) => q.id === id);
    const round = [pick('number-enten'), pick('findall-tiere'), pick('jigsaw-rakete'), pick('slide-dino'), pick('memory-obst'), pick('letters-apfel-haus-sonne')];
    await show(round[0], { others: round.slice(1).map((q) => q.id) });
    const center = async (expression) => {
      await chrome.until(expression);
      return chrome.evaluate(`(() => { const r = (${expression}).getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
    };
    const touch = (type, touchPoints) => chrome.send('Input.dispatchTouchEvent', { type, touchPoints });
    /** A hand that lies on the edge of the tablet. */
    const hand = { x: 640, y: 795, id: 9 };
    const tapBeside = async (expression) => {
      const at = { ...await center(expression), id: 1 };
      await touch('touchStart', [hand, at]);
      // `touchEnd` lifts the listed fingers, without a list all of them.
      await touch('touchEnd', [at]);
      await sleep(60);
    };
    const until = (id) => chrome.until($(`[data-question="${id}"]`));

    await touch('touchStart', [hand]);
    await tapBeside($('[data-right]'));
    await chrome.until(DONE);
    // The button to go on is an ordinary button: the click comes from touch.ts.
    await nextReady();
    await tapBeside($('[data-next]'));
    await until(round[1].id);
    await touch('touchEnd', []);

    // Two right pictures in the very same moment.
    for (let i = 0; i < 2; i += 1) {
      const both = [await center('document.querySelectorAll("[data-right]")[0]'), await center('document.querySelectorAll("[data-right]")[1]')].map((at, id) => ({ ...at, id }));
      await touch('touchStart', both);
      await touch('touchEnd', []);
      await sleep(150);
    }
    await chrome.until(DONE);
    assert.equal((await stored('progress')).stars, 2, 'zwei Finger zugleich geben nur einen Stern');
    await next();
    await until(round[2].id);

    // While a hand rests: tapping instead of dragging, piece first, then its place.
    await touch('touchStart', [hand]);
    while (!(await chrome.evaluate(DONE))) {
      const goal = await chrome.evaluate(`${$('[data-item]')}.dataset.goal`);
      await tapBeside($('[data-item]'));
      await tapBeside($(`[data-drop="${goal}"]`));
      await sleep(80);
      assert.ok(!(await chrome.evaluate(`Boolean(${$(`[data-item="${goal}"]`)})`)), 'Puzzleteil liegt trotz aufgelegter Hand');
    }
    await nextReady();
    await tapBeside($('[data-next]'));
    await until(round[3].id);
    for (let i = 0; i < 12 && !(await chrome.evaluate(DONE)); i += 1) { await tapBeside($('[data-right]')); await sleep(220); }
    await chrome.until(DONE);
    await nextReady();
    await tapBeside($('[data-next]'));
    await until(round[4].id);
    await touch('touchEnd', []);

    // Three hasty children on the cards: never more than two lie open.
    const cards = [];
    for (const i of [0, 1, 2]) cards.push({ ...await center(`document.querySelectorAll('.card')[${i}]`), id: i });
    await touch('touchStart', cards);
    await touch('touchEnd', []);
    await sleep(100);
    const up = await chrome.evaluate('document.querySelectorAll(".card.up:not(:has(.right))").length');
    assert.ok(up <= 2, `${up} Karten offen, die kein Paar sind`);
    await sleep(1300);
    await finish(4);
    await next();
    await until(round[5].id);

    // A second child grabs a piece while the first one is dragging: the first one wins, nothing sticks.
    const [first, second] = [await center('document.querySelectorAll("[data-item]")[0]'), await center('document.querySelectorAll("[data-item]")[1]')];
    const target = await center(`${$('[data-drop="A"]')}`);
    const mine = await chrome.evaluate('document.querySelectorAll("[data-item]")[0].dataset.goal');
    const zone = mine === 'A' ? target : await center($(`[data-drop="${mine}"]`));
    await touch('touchStart', [{ ...first, id: 0 }]);
    await touch('touchMove', [{ x: first.x, y: first.y - 40, id: 0 }]);
    await touch('touchStart', [{ x: first.x, y: first.y - 40, id: 0 }, { ...second, id: 1 }]);
    await touch('touchMove', [{ ...zone, id: 0 }, { x: second.x, y: second.y - 60, id: 1 }]);
    await touch('touchEnd', [{ ...zone, id: 0 }]);
    await touch('touchEnd', []);
    await sleep(80);
    assert.equal(await chrome.evaluate('document.querySelectorAll("[data-item]").length'), 2, 'erstes Teil liegt');
    assert.ok(!(await chrome.evaluate(`Boolean(${$('.piece-ghost')})`)), 'kein Teil hängt in der Luft');
    await finish(5);
    noErrors('Mehrere Finger');
    return `${round.length} Aufgaben mit aufgelegter Hand und gleichzeitigem Tippen gelöst`;

    async function finish(starsBefore) {
      await solve(chrome, DONE);
      assert.equal((await stored('progress')).stars, starsBefore + 1);
    }
  }

  /* ---------------------------------------------------------------- flow */

  async function flow() {
    const simple = ['number', 'add', 'compare', 'oddone', 'rhyme'];
    await chrome.evaluate('localStorage.clear()');
    await store('settings', { length: 5, disabledTypes: QUESTION_TYPES.filter((t) => !simple.includes(t)) });
    await open('#/');
    await shot('flow-1-start', 400);
    await chrome.tap($('.go'));
    await chrome.until(onPage('#/spiel'));
    const first = await stored('round');
    assert.equal(first.ids.length, 5);
    const stars = async () => (await stored('progress'))?.stars ?? 0;
    const wrong = $('.option:not([data-right]), .meadow:not([data-right])');
    const hinted = `Boolean(${$('.hint')})`;
    const bubble = () => chrome.evaluate(`${$('.bubble')}.textContent`);

    // Mistakes cost nothing, the second one brings the hint.
    const prompt = await bubble();
    await chrome.tap(wrong);
    await sleep(100);
    assert.ok(!(await chrome.evaluate(hinted)), 'kein Hinweis nach einem Fehlversuch');
    const comfort = await bubble();
    assert.notEqual(comfort, prompt, 'Fips tröstet');
    assert.ok(!/falsch/i.test(comfort), comfort);
    await chrome.tap(wrong);
    await chrome.until(`${$('.hint')}?.hasAttribute('data-right')`);
    await shot('flow-2-hint', 500);
    await chrome.until(`${$('.bubble')}.textContent === ${JSON.stringify(prompt)}`, 4000);
    assert.equal(await stars(), 0);
    assert.deepEqual(await stored('round'), first, 'die Runde bleibt, wie sie ist');

    // The page closes after the solution, but before "next": no star is lost, none doubled.
    await solve(chrome, DONE);
    assert.equal(await stars(), 1);
    await chrome.send('Page.reload');
    await chrome.until($(`[data-question="${first.ids[1]}"][data-done="false"]`));
    assert.equal(await stars(), 1);
    assert.equal(await chrome.evaluate('document.querySelectorAll(".trail .star.filled").length'), 1);

    // The same arrangement after another reload.
    const look = () => chrome.evaluate(`[...${$('.stage')}.querySelectorAll('button')].map((b) => b.getAttribute('aria-label')).join()`);
    const before = await look();
    await chrome.send('Page.reload');
    await sleep(200);
    await chrome.until($(`[data-question="${first.ids[1]}"]`));
    assert.equal(await look(), before, 'gleiche Anordnung nach dem Neuladen');

    // Skipping exchanges the task and costs nothing.
    await chrome.tap(labelled('Andere Aufgabe'));
    await chrome.until(`${$('.game-page')}.dataset.question !== ${JSON.stringify(first.ids[1])}`);
    const swapped = await stored('round');
    assert.equal(swapped.ids.length, 5);
    assert.equal(swapped.position, 1);
    assert.ok(!swapped.ids.includes(first.ids[1]));

    // Break on the start page, then on.
    await chrome.tap(labelled('Zum Start'));
    await chrome.until(onPage('#/'));
    await chrome.tap($('.go'));
    await chrome.until($(`[data-question="${swapped.ids[1]}"]`));
    for (let i = 1; i < 5; i += 1) {
      await chrome.until($(`[data-question="${swapped.ids[i]}"]`));
      await solve(chrome, DONE);
      assert.equal(await stars(), i + 1);
      await next();
    }

    await chrome.until(onPage('#/geschafft'));
    await shot('flow-3-chest', 500);
    await fits('Schatztruhe');
    await chrome.send('Page.reload');
    await chrome.until($('.treasure:enabled'));
    assert.deepEqual((await stored('progress')).stickers, [], 'Sticker erst mit der Truhe');
    await chrome.tap($('.treasure'));
    await chrome.until($('.won'));
    await chrome.tap($('.treasure'));
    const { stickers } = await stored('progress');
    assert.equal(stickers.length, 1, 'genau ein Sticker');
    assert.equal(await stored('round'), null);
    await shot('flow-4-sticker', 1600);
    await fits('Truhe offen');
    await chrome.tap(button('🌟 Sticker'));
    await chrome.until(onPage('#/album'));
    assert.deepEqual(await chrome.evaluate('[...document.querySelectorAll(".place.taken .emoji")].map((e) => e.textContent)'), stickers);
    await chrome.tap($('.place.taken'));
    await chrome.until($('.wiggle'));
    await shot('flow-5-album', 900);

    // A single kind of game, everything switched on again.
    await store('settings', { length: 5 });
    await open('#/');
    await chrome.tap(button('🧩 Spiele'));
    await chrome.until(`document.querySelectorAll('.game').length === ${QUESTION_TYPES.length}`);
    await shot('flow-6-selection', 400);
    await fits('Spielauswahl');
    await chrome.tap($('[data-type="clock"]'));
    await chrome.until(onPage('#/spiel'));
    const single = await stored('round');
    assert.equal(single.only, 'clock');
    assert.ok(single.ids.length === 5 && single.ids.every((id) => questions.find((q) => q.id === id).type === 'clock'));
    // "Again" at the end stays with the same kind.
    await store('round', { ...single, position: 5 });
    await open('#/geschafft');
    await chrome.tap($('.treasure'));
    await chrome.until($('.won'));
    await sleep(1400);
    await chrome.tap(button('Noch mal'));
    await chrome.until(onPage('#/spiel'));
    assert.equal((await stored('round')).only, 'clock');

    // Skipping until nothing is left ends the round instead of getting stuck.
    await store('settings', { length: 5, disabledIds: questions.filter((q) => q.type === 'trace').slice(1).map((q) => q.id) });
    await open('#/spiele');
    await chrome.tap($('[data-type="trace"]'));
    await chrome.until($('.game-page'));
    await chrome.tap(labelled('Andere Aufgabe'));
    await chrome.until(onPage('#/'));

    // Nothing switched on: the children are told, not left alone.
    await store('settings', { length: 5, disabledTypes: QUESTION_TYPES });
    await open('#/');
    await chrome.tap($('.go'));
    await chrome.until($('.notice'));
    noErrors('Ablauf');
    return 'Runde mit Fehlversuchen, Neuladen, Überspringen, Pause, Truhe, Album, einzelner Spielart';
  }

  /* ------------------------------------------------------------- parents */

  async function parents() {
    const unlock = async (right = true) => {
      const [a, b] = await chrome.evaluate(`${$('[data-gate]')}.dataset.gate.split('x').map(Number)`);
      for (const digit of String(right ? a * b : 11)) await chrome.tap(labelled(`Ziffer ${digit}`));
    };
    const enter = async () => { await open('#/eltern'); await unlock(); await chrome.until($('.parents')); };
    const pressed = (group, text) => `${labelled(group)}.querySelector('[aria-pressed="true"]').textContent === ${JSON.stringify(text)}`;
    const on = (label) => `${labelled(label)}.getAttribute('aria-checked') === 'true'`;

    await chrome.evaluate('localStorage.clear()');
    await store('progress', { solved: { 'add-kekse': 2 }, stars: 2, stickers: ['🦁'] });
    await open('#/eltern');
    await shot('parents-1-gate', 300);
    await unlock(false);
    await chrome.until(`${$('.gate-note')}.textContent.includes('falsch')`);
    assert.ok(!(await chrome.evaluate(`Boolean(${$('.parents')})`)));
    await unlock();
    await chrome.until($('.parents'));
    await shot('parents-2', 300);
    assert.ok(await chrome.evaluate('document.documentElement.scrollWidth <= innerWidth'), 'Elternbereich läuft seitlich über');

    // Settings take effect at once and survive a reload.
    await chrome.tap(`[...${labelled('Aufgaben pro Runde')}.children].find((b) => b.textContent === '12')`);
    await chrome.tap(`[...${labelled('Schwierigkeit')}.children].find((b) => b.textContent === 'Nur leichte')`);
    await chrome.tap(labelled('Töne'));
    await chrome.tap(labelled('Automatisch vorlesen'));
    await chrome.tap(labelled('Uhr stellen einschalten'));
    await chrome.tap(`[...document.querySelectorAll('summary')].find((s) => s.textContent.includes(${JSON.stringify(TYPE_LABELS.maze.name)}))`);
    await chrome.until(`${labelled('Schwierigkeit Labyrinth')}.getBoundingClientRect().height > 0`);
    await chrome.tap(`[...${labelled('Schwierigkeit Labyrinth')}.children].find((b) => b.textContent === 'Profi')`);
    await shot('parents-2b-level', 300);
    assert.ok(await chrome.evaluate('document.documentElement.scrollWidth <= innerWidth'), 'Elternbereich läuft seitlich über');
    assert.deepEqual(await stored('settings'), { length: 12, level: 1, typeLevels: { maze: 4 }, sound: false, autoSpeak: false, disabledTypes: ['clock'], disabledIds: [] });
    // The way out locks the area again.
    await chrome.tap(button('Zum Spiel'));
    await chrome.until(onPage('#/'));
    await chrome.tap(labelled('Elternbereich'));
    await chrome.until($('[data-gate]'));
    await enter();
    await chrome.until(`${pressed('Aufgaben pro Runde', '12')} && ${pressed('Schwierigkeit', 'Nur leichte')} && ${pressed('Schwierigkeit Labyrinth', 'Profi')} && !(${on('Töne')}) && !(${on('Automatisch vorlesen')}) && !(${on('Uhr stellen einschalten')})`);
    await open('#/');
    await chrome.tap($('.go'));
    await chrome.until($('.game-page'));
    const round = await stored('round');
    const chosen = round.ids.map((id) => questions.find((q) => q.id === id));
    assert.equal(chosen.length, 12);
    assert.ok(chosen.every((q) => (q.level === 1 || q.type === 'maze') && q.type !== 'clock'), 'nur leichte Fragen außer im Labyrinth, keine Uhr');
    await open('#/spiele');
    await chrome.until(`document.querySelectorAll('.game').length === ${QUESTION_TYPES.length - 1} && !${$('[data-type="clock"]')}`);

    // Trying out shows the chosen level, "as above" takes it back.
    await enter();
    await chrome.evaluate('location.hash = "#/eltern/frage/maze-maus-kaese"');
    await chrome.until("document.querySelectorAll('.maze-pebbles').length === 77");
    await enter();
    await chrome.tap(`[...document.querySelectorAll('summary')].find((s) => s.textContent.includes(${JSON.stringify(TYPE_LABELS.maze.name)}))`);
    await chrome.tap(`[...${labelled('Schwierigkeit Labyrinth')}.children].find((b) => b.textContent === 'Wie oben')`);
    assert.deepEqual((await stored('settings')).typeLevels, {});

    // Try out a question: no star, and the list stays as it was.
    await enter();
    const question = questions.find((q) => q.id === 'compare-birnen');
    const row = `${$(`[data-id="${question.id}"]`)}`;
    await chrome.tap(`[...document.querySelectorAll('summary')].find((s) => s.textContent.includes(${JSON.stringify(TYPE_LABELS.compare.name)}))`);
    await chrome.until(`${row}.getBoundingClientRect().height > 0`);
    await chrome.tap(`${row}.querySelector('[role="switch"]')`);
    assert.deepEqual((await stored('settings')).disabledIds, [question.id]);
    await chrome.tap(`${row}.querySelector('a')`);
    await chrome.until($(`[data-question="${question.id}"]`));
    await shot('parents-3-try', 400);
    await solve(chrome, DONE);
    assert.equal((await stored('progress')).stars, 2, 'Ausprobieren gibt keinen Stern');
    await next();
    await chrome.until(`${$('.parents')} && ${row}.getBoundingClientRect().top > 0 && ${row}.getBoundingClientRect().bottom < innerHeight`);

    // Export: the file is a complete catalog.
    const folder = mkdtempSync(join(scratch, 'download-'));
    await chrome.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: folder });
    await chrome.tap(button('Als JSON speichern'));
    const file = join(folder, 'quiz-kids-katalog.json');
    for (let i = 0; i < 100 && !existsSync(file); i += 1) await sleep(50);
    assert.ok(existsSync(file), `Export fehlt: ${readdirSync(folder)}`);
    await sleep(100);
    const exported = JSON.parse(readFileSync(file, 'utf8'));
    assert.deepEqual(exported.questions, questions);

    // Nonsense changes nothing and says why.
    const input = $('input[type=file]');
    const upload = async (content) => {
      const path = join(folder, 'import.json');
      writeFileSync(path, content);
      await chrome.chooseFile(input, path);
    };
    const says = (text, error) => chrome.until(`${$(error ? '.settings-panel > .message.error' : '.settings-panel > .message:not(.error)')}?.textContent.includes(${JSON.stringify(text)})`);
    for (const [content, text] of [
      ['{ kaputt', 'keine gültige JSON-Datei'],
      ['[1, 2]', 'kein gültiger Fragenkatalog'],
      [JSON.stringify({ version: 1, title: 'X', questions: [{ ...question, left: 99 }] }), 'left muss eine ganze Zahl'],
    ]) {
      await upload(content);
      await says(text, true);
      assert.equal(await stored('catalog'), null);
    }
    await chrome.evaluate(`${$('.settings-panel > .message')}.scrollIntoView({ block: 'center' })`);
    await shot('parents-4-error', 200);

    // A catalog of one's own replaces the built-in one, also after a reload.
    const own = { version: 1, title: 'Unsere Fragen', questions: questions.filter((q) => q.type === 'yesno') };
    await upload(JSON.stringify(own));
    await says('„Unsere Fragen“ mit 3 Fragen', false);
    await enter();
    await chrome.until('document.body.textContent.includes("Eigener Katalog: „Unsere Fragen“, 3 Fragen")');
    await open('#/spiele');
    await chrome.until('document.querySelectorAll(".game").length === 1');
    await enter();
    await chrome.tap(button('Mitgelieferten verwenden'));
    await says('mitgelieferten Fragen sind wieder im Spiel', false);
    assert.equal(await stored('catalog'), null);

    await chrome.tap(button('Fortschritt löschen'));
    await chrome.until('document.body.textContent.includes("0 Sterne, 0 Sticker")');
    assert.deepEqual(await stored('progress'), { solved: {}, stars: 0, stickers: [] });
    noErrors('Elternbereich');
    return 'Tor, Einstellungen, Ausprobieren, Export, Import, Unsinn abgelehnt, Zurücksetzen, Löschen';
  }

  /* ------------------------------------------------------------- offline */

  async function offline() {
    await chrome.before(FAKE_VOICE);
    const fips = (what) => chrome.until("window.spoken.some((e) => e.voice === 'Fips' && e.end === 'done')").catch(() => assert.fail(`${what}: Fips ist stumm`));
    const playOne = async (what) => {
      await chrome.tap($('.go'));
      await chrome.until($('.game-page'));
      await solve(chrome, DONE);
      await fips(what);
      assert.ok(await chrome.evaluate('document.fonts.load("20px Fredoka").then((f) => f.length === 1)'), `${what}: Schrift fehlt`);
    };
    await open('#/');
    await chrome.evaluate('localStorage.clear()');
    await chrome.evaluate('navigator.serviceWorker.ready.then(() => true)');
    await chrome.until('navigator.serviceWorker.controller');
    await chrome.offline(true);
    assert.ok(await chrome.evaluate(`fetch('${BASE}gibt-es-nicht').then(() => false, () => true)`), 'die Seite ist wirklich ohne Netz');
    chrome.errors = [];
    await open('#/');
    await playOne('Service Worker');
    const { ids } = await stored('round');
    await chrome.send('Page.reload');
    await chrome.until($(`[data-question="${ids[1]}"]`));
    await chrome.offline(false);

    if (!LOCAL) { noErrors('Offline'); return 'Service Worker spielt ohne Netz, Einzeldatei übersprungen (fremde BASE)'; }
    const page = pathToFileURL(resolve('dist/quizkids-offline.html'));
    await chrome.goto(`${page}#/`);
    await playOne('Einzeldatei');
    const round = await stored('round');
    await chrome.send('Page.reload');
    await chrome.until($(`[data-question="${round.ids[1]}"]`));
    noErrors('Offline');
    return 'Service Worker und Einzeldatei (file://) spielen ohne Netz';
  }

  /* -------------------------------------------------------------- speech */

  async function speech(share, of) {
    const mine = shareOf(questions, share, of);
    const played = shareOf(onePerType, share, of);
    await chrome.before(FAKE_VOICE);
    /** `kind`: which voice the device has; read by the fake before the page starts. */
    const device = (kind) => chrome.evaluate(`window.name = ${JSON.stringify(kind)}`);
    const log = () => chrome.evaluate('window.spoken');
    const forget = () => chrome.evaluate('window.spoken = []');
    const plain = (text) => text.replace(/\s+/g, ' ').trim();
    const heard = (entries) => plain(entries.filter((e) => e.end === 'done').map((e) => e.text).join(' '));
    const hears = async (text, what, ms = 4000) => {
      const end = Date.now() + ms;
      while (heard(await log()) !== plain(text)) {
        assert.ok(Date.now() < end, `${what}: gehört „${heard(await log())}“ statt „${text}“ (${JSON.stringify(await log())})`);
        await sleep(30);
      }
    };
    const silent = async (what, ms = 1300) => {
      await forget();
      await sleep(ms);
      assert.deepEqual(await log(), [], what);
    };
    /** The first touch somewhere: before that browsers do not allow a voice. */
    const wake = () => chrome.tapIn($('main'), 0.5, 0.002);

    // The very first visit fetches several megabytes; from then on they are there at once.
    await chrome.until("performance.getEntriesByType('resource').some((r) => /fips.*\\.bin/.test(r.name) && r.responseEnd > 0)", 60000);
    if (await chrome.evaluate("Boolean(navigator.serviceWorker?.controller)")) await chrome.evaluate('navigator.serviceWorker.ready.then(() => true)');
    await device('de');
    // Every prompt, all by itself and completely.
    for (const question of mine) {
      await show(question);
      assert.deepEqual(await log(), [], `${question.id}: Stimme vor der ersten Berührung`);
      await wake();
      await hears(spokenText(question), question.id);
      const [{ lang, voice }] = await log();
      assert.deepEqual([lang, voice], [null, 'Fips'], `${question.id}: Aufnahme`);
    }

    // Repeat, praise and fact once per type: some views speak themselves.
    for (const question of played) {
      const after = questions.find((q) => q.type === 'yesno' && q.id !== question.id);
      await show(question, { others: [after.id] });
      await wake();
      await hears(spokenText(question), question.id);
      await forget();
      await chrome.tap(labelled('Vorlesen'));
      await hears(spokenText(question), `${question.id} wiederholt`);
      await solve(chrome, DONE);
      await chrome.until(`window.spoken.filter((e) => e.end === 'done').length > 0 && ${JSON.stringify(plain(question.fact))}.endsWith(window.spoken.at(-1).text.trim()) && window.spoken.at(-1).end === 'done'`)
        .catch(async () => assert.fail(`${question.id}: Wissenswertes fehlt (${JSON.stringify((await log()).slice(-4))})`));
      const cheer = await chrome.evaluate(`${$('.bubble strong')}.textContent`);
      const all = await log();
      const from = all.findLastIndex((e) => e.text.trim() === cheer);
      assert.ok(from >= 0, `${question.id}: Lob „${cheer}“ fehlt`);
      assert.equal(heard(all.slice(from)), plain(`${cheer} ${question.fact}`), `${question.id}: Lob und Wissenswertes nacheinander`);
      assert.ok(all.slice(from).every((e) => e.end === 'done'), `${question.id}: Lob unterbrochen`);
      await forget();
      await chrome.tap(labelled('Vorlesen'));
      await hears(question.fact, `${question.id}: Lautsprecher nach der Lösung`);
      // Going on in the middle of the sentence: the old one stops, the new one comes.
      await forget();
      await chrome.tap(labelled('Vorlesen'));
      await chrome.until('window.spoken.length > 0');
      await next();
      await hears(spokenText(after), `${question.id}: nächste Aufgabe`);
      assert.equal((await log())[0].end, 'cut');
    }

    const summary = `${mine.length} Aufgaben vorgelesen, ${played.length}-mal wiederholt, gelobt und unterbrochen`;
    if (share > 0) return summary;

    // Wrong picture: its name, then the comfort, both to the end.
    const choice = questions.find((q) => q.id === 'oddone-nicht-essbar');
    await show(choice);
    await wake();
    await hears(spokenText(choice), choice.id);
    await forget();
    await chrome.tap($('.option:not([data-right])'));
    await sleep(100);
    const [picture, comfort] = await chrome.evaluate(`[[...document.querySelectorAll('.option:not([data-right])')][0].getAttribute('aria-label'), ${$('.bubble')}.textContent]`);
    await hears(`${picture} ${comfort}`, 'Name und Trost');

    // Leaving falls silent.
    await forget();
    await chrome.tap(labelled('Vorlesen'));
    await chrome.until('window.spoken.length > 0');
    await chrome.evaluate('location.hash = "#/eltern"');
    await chrome.until($('[data-gate]'));
    await chrome.until('window.spoken.at(-1).end === "cut"');
    await silent('Stille nach dem Verlassen');
    // Also when the tablet is put aside.
    await open('#/album');
    await wake();
    await chrome.until('window.spoken.length > 0');
    await chrome.evaluate('Object.defineProperty(document, "hidden", { value: true, configurable: true }); document.dispatchEvent(new Event("visibilitychange"))');
    assert.equal((await log()).at(-1).end, 'cut');
    await silent('Stille im Hintergrund');

    // Without automatic reading only what is asked for.
    const quiet = questions.find((q) => q.id === 'add-kekse');
    await show(quiet, { settings: { autoSpeak: false } });
    await wake();
    await silent('autoSpeak aus: nichts von allein');
    await chrome.tap(labelled('Vorlesen'));
    await hears(spokenText(quiet), 'autoSpeak aus: Lautsprecher');
    await forget();
    await solve(chrome, DONE);
    await silent('autoSpeak aus: kein Lob', 1500);

    // Real recordings: every one can be decoded and is neither empty nor endless.
    const lengths = await chrome.evaluate(`(async () => {
      const url = performance.getEntriesByType('resource').find((r) => /fips.*\\.bin/.test(r.name)).name;
      const data = await (await fetch(url)).arrayBuffer();
      const size = new DataView(data).getUint32(0, true);
      const { clips } = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 4, size)));
      const context = new OfflineAudioContext(1, 1, 22050);
      return Promise.all(Object.entries(clips).map(async ([text, [at, length]]) => {
        const start = 4 + size + at;
        return [text, (await window.realDecode.call(context, data.slice(start, start + length))).duration];
      }));
    })()`);
    assert.equal(lengths.length, pack.texts.length);
    for (const [text, seconds] of lengths) assert.ok(seconds > 0.2 && seconds < 1.5 + text.length * 0.13, `„${text}“ dauert ${seconds.toFixed(1)} s`);

    // A catalog of one's own has no recordings: the device reads it, Fips praises.
    const own = { ...quiet, id: 'eigene-aepfel', prompt: 'Unsere Äpfel. Wie viele sind es?', fact: 'Die sind aus unserem Garten.' };
    const theirs = { catalog: { version: 1, title: 'Eigene', questions: [own] } };
    await show(own, theirs);
    await wake();
    await hears(own.prompt, 'eigene Frage');
    assert.deepEqual((await log()).map((e) => [e.lang, e.voice]), [['de-DE', 'Anna']], 'deutsche Stimme ohne Netz');
    await forget();
    await solve(chrome, DONE);
    await chrome.until(`window.spoken.at(-1)?.text.trim() === ${JSON.stringify(own.fact)} && window.spoken.at(-1).end === 'done'`);
    assert.deepEqual((await log()).slice(-2).map((e) => e.voice), ['Fips', 'Anna'], 'Lob von Fips, Wissenswertes vom Gerät');

    // The recordings cannot be loaded: the device reads everything.
    await device('nopack');
    await show(quiet);
    await wake();
    await hears(spokenText(quiet), 'ohne Aufnahmen');
    assert.equal((await log())[0].voice, 'Anna');

    // No German voice: the device still tries, the parents are told.
    for (const kind of ['none', 'en']) {
      await device(kind);
      await show(own, theirs);
      await wake();
      await hears(own.prompt, `Stimmen „${kind}“`);
      assert.deepEqual([...new Set((await log()).map((e) => `${e.lang} ${e.voice}`))], ['de-DE null']);
    }
    const voiceNote = async (text) => {
      await open('#/eltern');
      const [a, b] = await chrome.evaluate(`${$('[data-gate]')}.dataset.gate.split('x').map(Number)`);
      for (const digit of String(a * b)) await chrome.tap(labelled(`Ziffer ${digit}`));
      await chrome.until(`document.body.textContent.includes(${JSON.stringify(text)})`);
    };
    await voiceNote('keine deutsche Stimme');
    // On Android the list arrives late, with an underscore in the language.
    await device('late');
    await show(own, theirs);
    await wake();
    await hears(own.prompt, 'späte Stimmen');
    assert.equal((await log())[0].voice, 'Deutsch');
    await voiceNote('Gefunden: Deutsch');

    // No voice on the device at all: Fips has his own.
    await device('missing');
    await show(quiet);
    assert.equal(await chrome.evaluate('typeof speechSynthesis'), 'undefined');
    await wake();
    await hears(spokenText(quiet), 'Gerät ohne Sprachausgabe');
    await play(quiet);
    await voiceNote('eigene Stimme');
    await forget();
    await chrome.tap(button('Stimme testen'));
    await chrome.until("window.spoken.at(-1)?.voice === 'Fips'");
    await device('');
    noErrors('Stimme');
    return `${summary}, Geräte ohne Stimme`;
  }

  /* -------------------------------------------------------------- device */

  /** Storage that refuses, and a screen that must stay on. */
  async function device() {
    const wholeRound = async (what) => {
      await open('#/');
      await chrome.tap($('.go'));
      await chrome.until($('.game-page'));
      for (let i = 0; i < 8; i += 1) {
        await solve(chrome, DONE);
        await next();
        await chrome.until(i === 7 ? onPage('#/geschafft') : `${$('.game-page')}?.dataset.done === "false"`);
      }
      await chrome.tap($('.treasure'));
      await chrome.until($('.won'));
      await sleep(1400);
      await chrome.tap(button('🌟 Sticker'));
      await chrome.until($('.place.taken'));
      noErrors(what);
    };
    await chrome.evaluate('localStorage.clear()');
    const full = await chrome.before('Storage.prototype.setItem = () => { throw new DOMException("full", "QuotaExceededError"); }');
    await wholeRound('Speicher voll');
    await chrome.send('Page.removeScriptToEvaluateOnNewDocument', full);
    const locked = await chrome.before('Object.defineProperty(window, "localStorage", { get() { throw new DOMException("denied", "SecurityError"); } })');
    await wholeRound('Speicher gesperrt');
    await chrome.send('Page.removeScriptToEvaluateOnNewDocument', locked);

    // Damaged entries fall back to the defaults.
    await open('#/');
    await chrome.evaluate(`for (const key of ['settings', 'round', 'progress', 'catalog']) localStorage.setItem('quizkids-' + key, '{"ids":[1],"stars":"x"')`);
    await open('#/');
    await chrome.tap($('.go'));
    await chrome.until($('.game-page'));

    await chrome.before(`
      window.locks = { held: 0, asked: 0 };
      Object.defineProperty(navigator, 'wakeLock', { value: { request: async () => {
        locks.held += 1; locks.asked += 1;
        let free = false;
        const release = async () => { if (!free) { free = true; locks.held -= 1; } };
        document.addEventListener('visibilitychange', () => { if (document.hidden) release(); });
        return { release };
      } } });`);
    await show(questions[0]);
    await chrome.until('locks.held === 1');
    const asked = await chrome.evaluate('locks.asked');
    const hide = (hidden) => chrome.evaluate(`Object.defineProperty(document, 'hidden', { value: ${hidden}, configurable: true }); document.dispatchEvent(new Event('visibilitychange'))`);
    await hide(true);
    await chrome.until('locks.held === 0');
    await hide(false);
    await chrome.until(`locks.held === 1 && locks.asked === ${asked + 1}`);
    await chrome.tap(labelled('Zum Start'));
    await chrome.until('locks.held === 0');
    noErrors('Gerät');
    return 'ganze Runde bei vollem und gesperrtem Speicher, beschädigte Einträge, Bildschirm bleibt an';
  }

  return { catalog, sizes, levels, turn, mouse, hints, fingers, flow, parents, offline, speech, device };
}

/**
 * Runs in the page: a voice that keeps a record and behaves like Chrome on
 * Android at its worst. It is not allowed to speak before the first touch and
 * loses what directly follows `cancel()`.
 */
function fakeVoice(kind, clips, keyOf) {
  window.spoken = [];
  // Recordings: which one is played, in a fraction of the time.
  window.realDecode = BaseAudioContext.prototype.decodeAudioData;
  BaseAudioContext.prototype.decodeAudioData = async (data) => {
    const text = clips[keyOf(new Uint8Array(data))];
    if (!text) throw new Error('unbekannte Aufnahme');
    return Object.assign(new AudioBuffer({ length: 100, sampleRate: 22050 }), { text });
  };
  const running = new Map();
  const end = (source, how) => {
    if (!running.has(source)) return;
    const { entry, timer } = running.get(source);
    clearTimeout(timer);
    running.delete(source);
    entry.end = how;
    source.onended?.(new Event('ended'));
  };
  AudioBufferSourceNode.prototype.start = function start() {
    const { text } = this.buffer;
    const entry = { text, lang: null, voice: 'Fips', end: navigator.userActivation.hasBeenActive ? null : 'blocked' };
    window.spoken.push(entry);
    if (entry.end === null) running.set(this, { entry, timer: setTimeout(() => end(this, 'done'), 60 + text.length * 4) });
  };
  AudioBufferSourceNode.prototype.stop = function stop() { end(this, 'cut'); };
  if (kind === 'nopack') {
    const load = window.fetch;
    window.fetch = (url, ...rest) => (/fips.*\.bin/.test(String(url)) ? Promise.reject(new TypeError('kein Netz')) : load(url, ...rest));
    kind = 'de';
  }
  const define = (name, value) => Object.defineProperty(window, name, { value, configurable: true, writable: true });
  if (kind === 'missing') { delete window.speechSynthesis; delete window.SpeechSynthesisUtterance; return; }
  const voices = {
    de: [{ name: 'Netz', lang: 'de-DE', localService: false }, { name: 'Anna', lang: 'de-DE', localService: true }],
    en: [{ name: 'Sam', lang: 'en-US', localService: true }],
    late: [{ name: 'Deutsch', lang: 'de_DE', localService: true }],
  }[kind] ?? [];
  const events = new EventTarget();
  const started = performance.now();
  if (kind === 'late') setTimeout(() => events.dispatchEvent(new Event('voiceschanged')), 400);
  let queue = [];
  let timer;
  let cancelled = -Infinity;
  const finish = (how) => {
    const { utterance, entry } = queue.shift();
    entry.end = how;
    if (how === 'done') utterance.onend?.(new Event('end'));
    else utterance.onerror?.(new Event('error'));
  };
  const run = () => {
    if (queue.length === 0) return;
    const [{ entry }] = queue;
    window.spoken.push(entry);
    timer = setTimeout(() => { finish('done'); run(); }, 60 + entry.text.length * 4);
  };
  define('SpeechSynthesisUtterance', class { constructor(text) { this.text = text; } });
  define('speechSynthesis', Object.assign(events, {
    getVoices: () => (kind === 'late' && performance.now() - started < 400 ? [] : voices),
    speak: (utterance) => {
      const { text, lang, voice } = utterance;
      if (text === '' || performance.now() - cancelled < 50) return;
      const entry = { text, lang, voice: voice?.name ?? null, end: null };
      if (!navigator.userActivation.hasBeenActive) { window.spoken.push({ ...entry, end: 'blocked' }); return; }
      queue.push({ utterance, entry });
      if (queue.length === 1) run();
    },
    cancel: () => {
      clearTimeout(timer);
      cancelled = performance.now();
      const all = queue.length;
      for (let i = 0; i < all; i += 1) finish('cut');
      queue = [];
    },
  }));
}

const FAKE_VOICE = `(${fakeVoice})(window.name, ${JSON.stringify(CLIPS)}, ${clipKey})`;

/* ------------------------------------------------------------------- run */

/** Splits a long part into runs that do not depend on each other. */
const split = (name, of, run) => Array.from({ length: of }, (_, i) => ({ name: `${name} ${i + 1}/${of}`, run: (p) => run(p, i, of) }));
/** Every part is a list of runs, each in its own browser. Long ones first: the short ones fill the gaps. */
const PARTS = {
  speech: split('speech', 3, (p, i, of) => p.speech(i, of)),
  sizes: [[1180, 740], [1366, 1024], [800, 1180]].flatMap(([w, h]) => split(`sizes ${w}x${h}`, 2, (p, i, of) => p.sizes(w, h, i, of))),
  catalog: split('catalog', 6, (p, i, of) => p.catalog(i, of)),
  levels: [[1280, 800], [1180, 740], [800, 1180]].flatMap(([w, h]) => split(`levels ${w}x${h}`, 2, (p, i, of) => p.levels(w, h, i, of))),
  turn: [{ run: (p) => p.turn() }],
  mouse: [{ view: [1280, 800], run: (p) => p.mouse() }],
  hints: [{ run: (p) => p.hints() }],
  fingers: [{ run: (p) => p.fingers() }],
  flow: [{ run: (p) => p.flow() }],
  parents: [{ run: (p) => p.parents() }],
  offline: [{ run: (p) => p.offline() }],
  device: [{ run: (p) => p.device() }],
};

const chosen = process.env.PARTS?.split(',').map((n) => n.trim()).filter(Boolean) ?? Object.keys(PARTS);
const unknown = chosen.filter((n) => !PARTS[n]);
if (unknown.length > 0) {
  console.error(`✗ Unbekannte Teile: ${unknown.join(', ')}. Es gibt: ${Object.keys(PARTS).join(', ')}`);
  process.exit(1);
}
if (!(await fetch(BASE).then((r) => r.ok, () => false))) {
  console.error(`✗ ${BASE} antwortet nicht. Läuft „npm run preview“?`);
  process.exit(1);
}

const runs = chosen.flatMap((n) => PARTS[n].map((run) => ({ name: n, view: TABLET, ...run })))
  .map((run, i) => ({ ...run, port: FIRST_PORT + i }));
const waiting = [...runs];

async function worker() {
  for (let job = waiting.shift(); job; job = waiting.shift()) {
    const { name, view, run, port } = job;
    const begin = Date.now();
    let chrome;
    try {
      chrome = await Chrome.launch(BASE, port);
      await chrome.view(...view);
      const result = await run(part(chrome, name.replace(/\W+/g, '-')));
      console.log(`✓ ${name}: ${result} (${Math.round((Date.now() - begin) / 1000)} s)`);
    } catch (err) {
      const picture = join(scratch, `${name.replace(/\W+/g, '-')}.png`);
      await chrome?.shot(picture).catch(() => undefined);
      console.error(`✗ ${name}: ${err.message}\n  Bild: ${picture}${chrome?.errors.length ? `\n  Konsole: ${chrome.errors.join('\n')}` : ''}`);
      process.exitCode = 1;
    } finally {
      await chrome?.close();
    }
  }
}
await Promise.all(Array.from({ length: Math.min(BROWSERS, runs.length) }, worker));
// Pictures of failures stay for a look.
if (!process.exitCode) rmSync(scratch, { recursive: true, force: true });
