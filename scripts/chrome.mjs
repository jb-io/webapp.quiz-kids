/**
 * Minimal driver for the installed Chrome over the DevTools protocol — no
 * browser dependency in the project. Input goes through
 * real mouse and touch events: `dispatchEvent` would bypass exactly the bugs
 * that drag and drop can have.
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const BROWSERS = ['google-chrome', 'chromium', 'chromium-browser', 'google-chrome-stable'];

/** Interrupted scripts must not leave browsers behind. */
const running = new Set();
process.on('exit', () => running.forEach((child) => child.kill()));
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => process.exit(1));

/** The published page comes over a real network, which now and then takes its time. */
const LOADING = 20000;

export const sleep = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

export class Chrome {
  #id = 0;
  #waiting = new Map();
  touch = false;
  /** Console errors and uncaught exceptions of the page. */
  errors = [];

  static async launch(url, port = 9333) {
    const chrome = new Chrome();
    chrome.profile = mkdtempSync(join(tmpdir(), 'quizkids-chrome-'));
    for (const binary of BROWSERS) {
      const child = spawn(binary, [
        '--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${chrome.profile}`,
        '--no-first-run', '--hide-scrollbars', '--force-color-profile=srgb', '--mute-audio', '--autoplay-policy=no-user-gesture-required', 'about:blank',
      ], { stdio: 'ignore' });
      const started = await new Promise((resolve) => {
        child.once('error', () => resolve(false));
        setTimeout(() => resolve(true), 300);
      });
      if (started) { chrome.process = child; running.add(child); break; }
    }
    if (!chrome.process) throw new Error(`Kein Chrome gefunden (${BROWSERS.join(', ')}).`);

    let target;
    for (let i = 0; !target; i += 1) {
      try {
        target = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json();
      } catch (err) {
        if (i > 40) throw err;
        await sleep(150);
      }
    }
    chrome.port = port;
    await chrome.#connect(target);
    try {
      for (const domain of ['Page', 'Runtime', 'Network', 'Log']) await chrome.send(`${domain}.enable`);
      await chrome.goto(url);
    } catch (err) {
      // Nobody else can close it: the caller never gets hold of this browser.
      await chrome.close();
      throw err;
    }
    return chrome;
  }

  async #connect({ webSocketDebuggerUrl }) {
    this.ws = new WebSocket(webSocketDebuggerUrl);
    await new Promise((resolve, reject) => { this.ws.onopen = resolve; this.ws.onerror = reject; });
    this.ws.onmessage = (event) => this.#receive(JSON.parse(event.data));
  }

  /**
   * Cuts the page and its service worker off the network. The worker is a
   * target of its own: what is set for the page does not apply to it.
   */
  async offline(off) {
    const conditions = { offline: off, latency: 0, downloadThroughput: off ? 0 : -1, uploadThroughput: off ? 0 : -1 };
    await this.send('Network.emulateNetworkConditions', conditions);
    if (off && !this.worker) {
      const targets = await (await fetch(`http://127.0.0.1:${this.port}/json/list`)).json();
      this.worker = new Chrome();
      await this.worker.#connect(targets.find((t) => t.type === 'service_worker'));
      await this.worker.send('Network.enable');
    }
    await this.worker?.send('Network.emulateNetworkConditions', conditions);
  }

  #receive(message) {
    if (message.method === 'Runtime.exceptionThrown') this.errors.push(message.params.exceptionDetails.exception?.description ?? 'exception');
    if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') {
      this.errors.push(message.params.args.map((a) => a.value ?? a.description).join(' '));
    }
    // Resources that fail to load and refused policies appear here only.
    if (message.method === 'Log.entryAdded' && message.params.entry.level === 'error') {
      this.errors.push(`${message.params.entry.text} ${message.params.entry.url ?? ''}`);
    }
    // confirm() would block the page
    if (message.method === 'Page.javascriptDialogOpening') this.send('Page.handleJavaScriptDialog', { accept: true });
    const waiter = this.#waiting.get(message.id);
    if (!waiter) return;
    this.#waiting.delete(message.id);
    if (message.error) waiter.reject(new Error(JSON.stringify(message.error)));
    else waiter.resolve(message.result);
  }

  send(method, params = {}) {
    this.#id += 1;
    const id = this.#id;
    this.ws.send(JSON.stringify({ id, method, params }));
    return new Promise((resolve, reject) => { this.#waiting.set(id, { resolve, reject }); });
  }

  async evaluate(expression) {
    const { result, exceptionDetails } = await this.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? 'Fehler im Seitenkontext');
    return result.value;
  }

  async goto(url) {
    await this.send('Page.navigate', { url });
    await this.until('document.readyState === "complete" && document.querySelector("#root")?.childElementCount > 0', LOADING);
  }

  /** Runs `script` in every page before its own scripts, from the next one on. */
  before(script) {
    return this.send('Page.addScriptToEvaluateOnNewDocument', { source: script });
  }

  async until(expression, ms = 5000) {
    const end = Date.now() + ms;
    for (;;) {
      if (await this.evaluate(`Boolean(${expression})`).catch(() => false)) return;
      if (Date.now() > end) throw new Error(`Zeit abgelaufen: ${expression}`);
      await sleep(30);
    }
  }

  async view(width, height, { touch = false, scale = 1 } = {}) {
    this.touch = touch;
    await this.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: scale, mobile: touch });
    await this.send('Emulation.setTouchEmulationEnabled', { enabled: touch, maxTouchPoints: touch ? 5 : 1 });
  }

  /** Center of the element that `expression` yields, scrolled into view. */
  async #center(expression) {
    const at = await this.evaluate(`(() => {
      const el = ${expression};
      if (!el) return null;
      let r = el.getBoundingClientRect();
      if (r.top < 0 || r.bottom > innerHeight) { el.scrollIntoView({ block: 'center', behavior: 'instant' }); r = el.getBoundingClientRect(); }
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    })()`);
    if (!at) throw new Error(`Element fehlt: ${expression}`);
    return at;
  }

  async #pointer(kind, { x, y }) {
    if (this.touch) {
      const type = { down: 'touchStart', move: 'touchMove', up: 'touchEnd' }[kind];
      await this.send('Input.dispatchTouchEvent', { type, touchPoints: kind === 'up' ? [] : [{ x, y }] });
    } else {
      const type = { down: 'mousePressed', move: 'mouseMoved', up: 'mouseReleased' }[kind];
      await this.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: kind === 'up' ? 0 : 1, clickCount: kind === 'move' ? 0 : 1 });
    }
  }

  /** Waits for the element: navigation may still be rendering. */
  async tap(expression) {
    await this.until(expression);
    const at = await this.#center(expression);
    await this.#pointer('down', at);
    await this.#pointer('up', at);
    await sleep(20);
  }

  /** Taps inside an element; `x` and `y` are shares of its size. */
  async tapIn(expression, x, y) {
    await this.until(expression);
    await this.#center(expression);
    const at = await this.evaluate(`(() => { const r = (${expression}).getBoundingClientRect(); return { x: r.x + r.width * ${x}, y: r.y + r.height * ${y} }; })()`);
    await this.#pointer('down', at);
    await this.#pointer('up', at);
    await sleep(20);
  }

  /** `hold` runs while the item hangs in the air, e.g. for a picture. */
  async drag(fromExpression, toExpression, hold) {
    // Scroll first: measuring afterwards keeps both points valid.
    await this.#center(toExpression);
    const from = await this.#center(fromExpression);
    const to = await this.evaluate(`(() => { const r = (${toExpression}).getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
    await this.#pointer('down', from);
    for (const share of [0.15, 0.6, 1]) {
      await this.#pointer('move', { x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share });
    }
    await hold?.();
    await this.#pointer('up', to);
    // Emulated touch swallows the first tap after a drag, even on an empty
    // page without this app. A tap on nothing takes the hit.
    if (this.touch) {
      await this.#pointer('down', { x: 2, y: 2 });
      await this.#pointer('up', { x: 2, y: 2 });
    }
    await sleep(20);
  }

  /** One finger movement through all points (screen coordinates), with small steps in between. */
  async stroke(points) {
    await this.#pointer('down', points[0]);
    for (let i = 1; i < points.length; i += 1) {
      const [a, b] = [points[i - 1], points[i]];
      const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 14));
      for (let s = 1; s <= steps; s += 1) {
        await this.#pointer('move', { x: a.x + ((b.x - a.x) * s) / steps, y: a.y + ((b.y - a.y) * s) / steps });
      }
    }
    await this.#pointer('up', points.at(-1));
    if (this.touch) {
      await this.#pointer('down', { x: 2, y: 2 });
      await this.#pointer('up', { x: 2, y: 2 });
    }
    await sleep(20);
  }

  async chooseFile(expression, path) {
    const { result } = await this.send('Runtime.evaluate', { expression });
    await this.send('DOM.setFileInputFiles', { files: [path], objectId: result.objectId });
  }

  async shot(path) {
    const { data } = await this.send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(path, Buffer.from(data, 'base64'));
  }

  async close() {
    this.worker?.ws.close();
    this.ws.close();
    this.process.kill();
    running.delete(this.process);
    await sleep(300);
    try { rmSync(this.profile, { recursive: true, force: true }); } catch { /* Chrome still tidies up */ }
  }
}

/**
 * Solves the task on screen by hand, like a child would. It only follows the
 * attributes of Architecture.md, section 4, and knows no question type.
 * `finished` is an expression that turns true once the task is solved.
 */
export async function solve(chrome, finished, { onStep, maxSteps = 60 } = {}) {
  for (let step = 0; step < maxSteps; step += 1) {
    if (await chrome.evaluate(`Boolean(${finished})`)) return step;
    const what = await chrome.evaluate(`(() => {
      const has = (s) => document.querySelector(s);
      if (has('[data-strokes]')) return 'strokes';
      if (has('[data-clock]')) return 'clock';
      if (has('[data-right]')) return 'right';
      if (has('[data-pair]')) return 'pair';
      if (has('[data-item][data-goal]')) return 'drag';
      return null;
    })()`);
    if (what === 'right') await chrome.tap('document.querySelector("[data-right]")');
    else if (what === 'pair') await solvePair(chrome);
    else if (what === 'drag') await solveDrag(chrome, step);
    else if (what === 'clock') await solveClock(chrome);
    else if (what === 'strokes') await solveStrokes(chrome);
    await onStep?.(step);
    // Animations, e.g. a card that turns or a tile that slides.
    await sleep(what ? 120 : 250);
  }
  throw new Error('Aufgabe nach allen Schritten nicht gelöst');
}

async function solvePair(chrome) {
  const pair = await chrome.evaluate('document.querySelector("[data-pair]").dataset.pair');
  const cards = `document.querySelectorAll('[data-pair="${pair}"]')`;
  // A card may lose the attribute once it is open: address the second one first.
  await chrome.tap(`${cards}[1]`);
  await sleep(150);
  await chrome.tap(`${cards}[0]`);
  await sleep(500);
}

/** Alternates between dragging and tapping: both ways must work. */
async function solveDrag(chrome, step) {
  const { id, goal } = await chrome.evaluate('(({ item, goal }) => ({ id: item, goal }))(document.querySelector("[data-item][data-goal]").dataset)');
  const item = `document.querySelector('[data-item="${id}"]')`;
  const zone = `document.querySelector('[data-drop="${goal}"]')`;
  if (step % 2 === 0) await chrome.drag(item, zone);
  else { await chrome.tap(item); await chrome.tap(zone); }
}

async function solveClock(chrome) {
  const { box, hour, minute } = await chrome.evaluate(`(() => {
    const el = document.querySelector('[data-clock]');
    const r = el.getBoundingClientRect();
    const [hour, minute] = el.dataset.clock.split(':').map(Number);
    return { box: { x: r.x + r.width / 2, y: r.y + r.height / 2, radius: r.width / 2 }, hour, minute };
  })()`);
  const at = (turn, share) => ({
    x: box.x + Math.sin(turn * 2 * Math.PI) * box.radius * share,
    y: box.y - Math.cos(turn * 2 * Math.PI) * box.radius * share,
  });
  // Minute hand first: turning it may carry the hour hand along.
  for (const [hand, turn, share] of [['minute', minute / 60, 0.6], ['hour', ((hour % 12) + minute / 60) / 12, 0.4]]) {
    const grip = await chrome.evaluate(`(() => { const r = document.querySelector('[data-hand="${hand}"]').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
    const now = Math.atan2(grip.x - box.x, box.y - grip.y) / (2 * Math.PI);
    let delta = turn - now;
    delta -= Math.round(delta);
    const path = Array.from({ length: 13 }, (_, i) => at(now + (delta * i) / 12, share));
    await chrome.stroke([grip, ...path]);
  }
  await chrome.tap('document.querySelector("[data-confirm]")');
}

async function solveStrokes(chrome) {
  const strokes = await chrome.evaluate(`(() => {
    const el = document.querySelector('[data-strokes]');
    const r = el.getBoundingClientRect();
    return JSON.parse(el.dataset.strokes).map((s) => s.map(([x, y]) => ({ x: r.x + r.width * x, y: r.y + r.height * y })));
  })()`);
  for (const points of strokes) await chrome.stroke(points);
}
