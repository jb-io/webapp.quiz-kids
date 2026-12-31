/**
 * Small kit for the built-in drawings: SVG strings in a flat picture-book
 * style. Short names on purpose, the drawings consist of hundreds of shapes.
 */

export const INK = '#2f2b3d';

const n = (value: number) => Number(value.toFixed(2));

/** Circle. */
export const c = (x: number, y: number, r: number, fill: string, extra = '') =>
  `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${fill}" ${extra}/>`;
/** Ellipse; `turn` in degrees around its center. */
export const e = (x: number, y: number, rx: number, ry: number, fill: string, turn = 0) =>
  `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" fill="${fill}"${turn ? ` transform="rotate(${turn} ${n(x)} ${n(y)})"` : ''}/>`;
/** Rectangle with round corners. */
export const r = (x: number, y: number, width: number, height: number, fill: string, round = 0) =>
  `<rect x="${n(x)}" y="${n(y)}" width="${n(width)}" height="${n(height)}" rx="${round}" fill="${fill}"/>`;
/** Filled path. */
export const p = (d: string, fill: string, extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`;
/** Line with round ends. */
export const l = (d: string, stroke: string, width: number, extra = '') =>
  `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
/** Moves, scales (negative: mirrored) and turns a group. */
export const at = (x: number, y: number, body: string, scale = 1, turn = 0) =>
  `<g transform="translate(${n(x)} ${n(y)})${turn ? ` rotate(${turn})` : ''}${scale === 1 ? '' : ` scale(${scale} ${Math.abs(scale)})`}">${body}</g>`;
export const many = <T>(items: readonly T[], draw: (item: T, index: number) => string) => items.map(draw).join('');

export const eye = (x: number, y: number, size = 3) =>
  `${c(x, y, size, INK)}${c(x + size * 0.3, y - size * 0.35, size * 0.38, '#fff')}`;
export const smile = (x: number, y: number, width: number, stroke = INK, thick = 2) =>
  l(`M${n(x - width / 2)} ${n(y)}q${n(width / 2)} ${n(width * 0.55)} ${n(width)} 0`, stroke, thick);
export const cheek = (x: number, y: number, size = 4) => c(x, y, size, '#ff8fa3', 'opacity=".7"');

export const cloud = (x: number, y: number, scale = 1, fill = '#fff') => at(x, y,
  `<g fill="${fill}"><circle cx="-24" r="15"/><circle cx="-4" cy="-9" r="21"/><circle cx="21" cy="-1" r="16"/><rect x="-39" y="-3" width="76" height="18" rx="9"/></g>`, scale);

export const sun = (x: number, y: number, size: number, face = true) => at(x, y, `
  ${many([0, 45, 90, 135, 180, 225, 270, 315], (a) => `<path d="M0 ${-size * 1.28}v${-size * 0.32}" stroke="#ffb71b" stroke-width="${n(size * 0.24)}" stroke-linecap="round" transform="rotate(${a})"/>`)}
  ${c(0, 0, size, '#ffd43b')}
  ${face ? `${eye(-size * 0.34, -size * 0.12, size * 0.13)}${eye(size * 0.34, -size * 0.12, size * 0.13)}${smile(0, size * 0.25, size * 0.6, '#a86400', n(size * 0.11))}${cheek(-size * 0.62, size * 0.2, size * 0.14)}${cheek(size * 0.62, size * 0.2, size * 0.14)}` : ''}`);

/** Star with round tips. */
export const star = (x: number, y: number, size: number, fill = '#ffe27a') => {
  const points = Array.from({ length: 10 }, (_, i) => {
    const reach = i % 2 ? size * 0.5 : size;
    const a = (i * Math.PI) / 5;
    return `${n(x + Math.sin(a) * reach)} ${n(y - Math.cos(a) * reach)}`;
  });
  return `<path d="M${points.join('L')}z" fill="${fill}" stroke="${fill}" stroke-width="${n(size * 0.24)}" stroke-linejoin="round"/>`;
};

export const flower = (x: number, y: number, petals: string, scale = 1, heart = '#ffd43b') => at(x, y, `
  ${l('M0 4v26', '#3c8b3f', 4)}${e(7, 20, 7, 3.6, '#4fa84a', -30)}${e(-7, 24, 7, 3.6, '#4fa84a', 30)}
  ${many([0, 72, 144, 216, 288], (a) => `<circle cy="-8.5" r="6.6" fill="${petals}" transform="rotate(${a})"/>`)}${c(0, 0, 5.4, heart)}`, scale);

export const grass = (x: number, y: number, stroke = '#3f8f3a') =>
  l(`M${x} ${y}q-1-8-5-11M${x} ${y}v-14M${x} ${y}q1-8 6-10`, stroke, 3);

export const roundTree = (x: number, y: number, scale: number, leaves = '#4aa84e', dark = '#3b8f42') => at(x, y, `
  ${p('M-8 0q3-28 0-46h16q-3 24 0 46z', '#8a5a36')}${l('M0-34l13-13', '#8a5a36', 5)}
  ${c(-24, -56, 21, dark)}${c(25, -54, 21, dark)}${c(-15, -76, 22, leaves)}${c(16, -78, 22, leaves)}${c(0, -58, 25, leaves)}
  ${l('M-24-80q4-9 12-11M10-60q8-1 11-8', '#7cc96b', 4)}`, scale);

export const fir = (x: number, y: number, scale: number, fill = '#2f8a57', dark = '#246f46') => at(x, y, `
  ${r(-6, -16, 12, 18, '#80532f', 2)}
  ${p('M0-62L34-12q-34 11-68 0z', dark)}${p('M0-84L28-38q-28 10-56 0z', fill)}${p('M0-106L21-66q-21 9-42 0z', fill)}
  ${l('M-22-37q22 7 44 0M-17-65q17 6 34 0', dark, 3)}`, scale);

export const butterfly = (x: number, y: number, wing: string, light: string, scale = 1) => at(x, y, `
  ${e(-10, -7, 11, 9, wing, 30)}${e(10, -7, 11, 9, wing, -30)}${e(-8, 7, 8, 7, wing, -30)}${e(8, 7, 8, 7, wing, 30)}
  ${c(-11, -8, 4, light)}${c(11, -8, 4, light)}${c(-8, 7, 3, light)}${c(8, 7, 3, light)}
  ${r(-2.4, -11, 4.8, 24, INK, 2.4)}${l('M-1-11q-2-7-7-8M1-11q2-7 7-8', INK, 1.8)}`, scale);

/** Swims to the right. */
export const fish = (x: number, y: number, body: string, fin: string, scale = 1) => at(x, y, `
  ${p('M-24 0q-12-20-24-18 6 18 0 36 12 2 24-18z', fin)}${p('M-8-16q8-18 22-14l-2 18zM-6 15q6 14 18 12l-2-14z', fin)}
  ${e(0, 0, 31, 20, body)}${l('M-6-15q8 15 0 30', fin, 6)}${eye(17, -5, 4.4)}${smile(23, 5, 9)}${cheek(12, 6, 3.6)}`, scale);

/** Looks to the left. */
export const bird = (x: number, y: number, body: string, wing: string, scale = 1) => at(x, y, `
  ${p('M14 0l20-9-3 9 5 7z', wing)}${e(0, 0, 19, 16, body)}${p('M-17-5l-13 5 13 4z', '#ff9f1c')}
  ${p('M-4 0q12-10 20 2-8 12-20-2z', wing)}${eye(-9, -5, 2.8)}${e(-7, 9, 8, 5, '#fff', 0)}${l('M-3 16v6M4 16v6', '#e07f1a', 2.6)}`, scale);

/** One closed picture that can be used as an image source. */
export const dataUrl = (width: number, height: number, body: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width * 3}" height="${height * 3}" viewBox="0 0 ${width} ${height}">${body.replace(/\n\s*/g, '')}</svg>`)}`;
