/**
 * Pictures that appear when the numbered dots are connected. `background` is
 * always there and hints at the picture; `drawing` is the reward in the end and
 * follows the line of the dots.
 */
import { INK, at, bird, c, cheek, cloud, e, eye, flower, grass, l, many, p, r, smile, star } from './draw.ts';
import type { Point } from './path.ts';
import type { FigureId } from './types.ts';

export const FIGURE_WIDTH = 400;
export const FIGURE_HEIGHT = 300;
/** Radius of a dot; 72px across on a stage 500px high. */
export const DOT_RADIUS = 23;

export interface Figure {
  /** With article, for a sentence like "Das ist ein Fisch". */
  name: string;
  dots: Point[];
  /** Indexes of the two dots that the last, automatic line connects. */
  closing: [number, number];
  background: string;
  drawing: string;
}

const meadow = `${r(0, 0, 400, 300, '#d3f0fb')}${p('M0 222q120-34 230-14t170-12v104H0z', '#b9e39a')}${p('M0 262q170-22 400-4v42H0z', '#a5d983')}`;
const sea = `${r(0, 0, 400, 300, '#d3f0fb')}${p('M0 210q25-14 50 0t50 0 50 0 50 0 50 0 50 0 50 0 50 0v90H0z', '#9ed8f2')}${p('M0 250q25-14 50 0t50 0 50 0 50 0 50 0 50 0 50 0 50 0v50H0z', '#7fc8ea')}`;

const starPoints: Point[] = Array.from({ length: 10 }, (_, i) => {
  const reach = i % 2 ? 60 : 124;
  const a = (i * Math.PI) / 5;
  return [Math.round(200 + Math.sin(a) * reach), Math.round(160 - Math.cos(a) * reach)];
});
const outline = (dots: readonly Point[]) => `M${dots.map((d) => d.join(' ')).join('L')}z`;

const house: Point[] = [[106, 262], [106, 136], [200, 42], [294, 136], [294, 262]];
const fishDots: Point[] = [[346, 150], [272, 80], [180, 78], [116, 120], [46, 74], [46, 226], [116, 180], [180, 222], [272, 220]];
const boat: Point[] = [[194, 34], [282, 172], [352, 182], [296, 262], [104, 262], [48, 182], [118, 172]];
const tree: Point[] = [[168, 264], [168, 196], [92, 172], [72, 98], [140, 38], [260, 38], [328, 98], [308, 172], [232, 196], [232, 264]];
const kite: Point[] = [[146, 112], [246, 34], [324, 122], [214, 204], [164, 246], [104, 212], [48, 256]];

export const FIGURES: Record<FigureId, Figure> = {
  house: {
    name: 'ein Haus',
    dots: house,
    closing: [4, 0],
    background: `${meadow}${cloud(64, 50, 0.8)}${cloud(340, 70, 0.7)}`,
    drawing: `
      ${r(240, 58, 24, 50, '#a85f2c')}${r(236, 52, 32, 10, '#8a4b2a', 3)}${c(258, 38, 7, '#fff')}${c(270, 24, 9, '#fff')}
      ${p('M106 136L200 42l94 94v126H106z', '#ffcf6b')}${p('M84 146L200 30l116 116-16 14L200 62 100 160z', '#d9483b')}
      ${c(200, 108, 15, '#fff')}${c(200, 108, 11, '#7cc3ec')}${l('M200 98v20M190 108h20', '#fff', 3)}
      ${r(122, 164, 44, 42, '#fff', 4)}${r(127, 169, 34, 32, '#7cc3ec')}${l('M144 169v32M127 185h34', '#fff', 4)}
      ${r(234, 164, 44, 42, '#fff', 4)}${r(239, 169, 34, 32, '#7cc3ec')}${l('M256 169v32M239 185h34', '#fff', 4)}
      ${r(120, 206, 48, 10, '#a85f2c', 3)}${many([130, 144, 158], (x) => `${c(x, 202, 6, '#ff6fa5')}${c(x, 202, 2.4, '#ffd43b')}`)}
      ${p('M178 262v-62a22 22 0 0 1 44 0v62z', '#3a78c9')}${c(212, 224, 4, '#ffd43b')}${r(172, 258, 56, 8, '#c9c0af', 3)}
      ${flower(76, 242, '#ff6fa5')}${flower(326, 240, '#c77dff')}${flower(350, 254, '#ffa630', 0.9, '#fff')}${grass(52, 276)}${grass(254, 288)}`,
  },
  star: {
    name: 'ein Stern',
    dots: starPoints,
    closing: [9, 0],
    background: `${r(0, 0, 400, 300, '#4b55a8')}${p('M0 210q100-60 200-20t200-20v130H0z', '#5b66bb')}${many([[40, 50, 7], [90, 110, 5], [48, 230, 6], [340, 44, 8], [366, 130, 5], [330, 250, 7], [110, 30, 5], [290, 24, 4], [22, 140, 4], [378, 210, 5], [120, 276, 5]], ([x, y, s]) => star(x, y, s, '#ffeeb0'))}`,
    drawing: `
      <path d="${outline(starPoints)}" fill="#ffd43b" stroke="#ffd43b" stroke-width="22" stroke-linejoin="round"/>${p('M200 36L235 111 200 160zM318 122L257 179 200 160zM273 260L200 220V160zM127 260L143 179 200 160zM82 122L165 111 200 160z', '#ffc21a', 'opacity=".55"')}
      ${eye(178, 146, 10)}${eye(222, 146, 10)}${smile(200, 170, 34, '#a86400', 5)}${cheek(154, 168, 10)}${cheek(246, 168, 10)}`,
  },
  fish: {
    name: 'ein Fisch',
    dots: fishDots,
    closing: [8, 0],
    background: `${r(0, 0, 400, 300, '#a9e0f5')}${p('M70 0h60L60 300H-30zM230 0h60l30 300h-90z', '#c3ecfa', 'opacity=".7"')}${p('M0 264q110-26 210-8t190-10v54H0z', '#f7dc98')}${l('M24 278q-12-20 0-40t-4-40M374 276q12-22 0-42t4-36', '#6fcf97', 9)}<g fill="none" stroke="#fff" stroke-width="3.4"><circle cx="376" cy="96" r="8"/><circle cx="364" cy="66" r="6"/><circle cx="380" cy="42" r="9"/></g>`,
    drawing: `
      ${p('M172 82q34-52 88-34l10 36zM190 218q24 38 62 32l8-32z', '#ffb71b')}
      ${p('M116 120Q74 82 46 74 72 150 46 226q28-8 70-46z', '#ffb71b')}${l('M64 104q14 46 0 92M84 118q8 32 0 64', '#e89b00', 4)}
      ${p('M346 150Q318 92 272 80 226 66 180 78 142 88 112 124q-10 26 0 52 30 36 68 46 46 12 92-2 46-12 74-70z', '#ff7a45')}
      ${p('M212 74q34 76 0 152 -18 0-32-4 32-72 0-144 14-4 32-4z', '#fff')}${p('M270 160q-30 6-38 34 32 6 46-20z', '#ffb71b')}
      ${l('M132 132q12 18 0 36M150 118q18 32 0 64', '#e35f2c', 4)}
      ${c(300, 132, 17, '#fff')}${eye(303, 132, 10.5)}${smile(306, 164, 28, '#8f2a10', 4)}${cheek(286, 166, 9)}`,
  },
  boat: {
    name: 'ein Boot',
    dots: boat,
    closing: [6, 0],
    background: `${sea}${cloud(72, 56, 0.85)}${cloud(330, 50, 0.75)}${bird(330, 112, '#fff', '#cfd9e4', 0.8)}`,
    drawing: `
      ${l('M194 186V34', '#8a5a36', 8)}${p('M202 48Q254 104 282 172h-80z', '#fff')}${p('M186 48Q142 110 118 172h68z', '#e63946')}
      ${p('M186 100h-36q-10 18-18 36h54zM202 100h38q12 18 22 36h-60z', '#ffd43b')}${p('M194 34q-16-14-34-8 6 6 0 12 18-6 34 4z', '#3fae6a')}
      ${p('M48 182q152 10 304 0-14 46-40 70-8 10-24 10H112q-16 0-24-10-26-24-40-70z', '#3a78c9')}${p('M48 182q152 10 304 0l-6 18q-146 10-292 0z', '#fff')}
      ${many([130, 200, 270], (x) => `${c(x, 226, 13, '#fff')}${c(x, 226, 8.5, '#a5def7')}`)}
      ${p('M0 262q25-14 50 0t50 0 50 0 50 0 50 0 50 0 50 0 50 0v38H0z', '#5cb8e2')}${l('M40 280q12-8 24 0M180 284q12-8 24 0M310 280q12-8 24 0', '#d8f3ff', 4)}`,
  },
  tree: {
    name: 'ein Baum',
    dots: tree,
    closing: [9, 0],
    background: `${meadow}${cloud(40, 40, 0.6)}${cloud(368, 34, 0.55)}`,
    drawing: `
      ${p('M164 268q8-40 0-88h72q-8 48 0 88z', '#8a5a36')}${l('M184 200q2 30-2 52M216 204q-2 20 1 40', '#6f4527', 4)}
      ${p('M168 196q-56 12-76-24-44-26-20-74 14-56 68-60 60-36 120 0 54 4 68 60 24 48-20 74-20 36-76 24-32 12-64 0z', '#4aa84e')}${p('M92 172q-44-26-20-74 2 50 56 62 40 40 104 36-32 12-64 0-56 12-76-24z', '#3b8f42')}
      ${l('M112 84q10-22 32-26M226 60q20 0 30 14', '#7cc96b', 7)}
      ${many([[126, 122], [176, 78], [200, 142], [252, 108], [288, 146], [226, 172], [292, 92]], ([x, y]) => `${c(x, y, 12, '#e63946')}${c(x - 4, y - 4, 3, '#ff8f97')}${l(`M${x} ${y - 11}q1-6 7-8`, '#6f4527', 3)}`)}
      ${at(118, 252, `${e(0, 0, 11, 9, '#e63946')}${l('M0-8q1-5 6-6', '#6f4527', 3)}`)}${flower(62, 250, '#ff6fa5')}${flower(330, 248, '#fff')}${grass(286, 282)}${grass(94, 288)}`,
  },
  kite: {
    name: 'ein Drachen',
    dots: kite,
    closing: [3, 0],
    background: `${r(0, 0, 400, 300, '#d3f0fb')}${cloud(70, 60, 0.9)}${cloud(344, 220, 0.9)}${cloud(330, 40, 0.5)}${p('M0 280q200-24 400 0v20H0z', '#b9e39a')}`,
    drawing: `
      ${l('M214 204Q190 240 164 246 134 236 104 212 74 226 48 256', '#8a5a36', 4)}
      ${many([[164, 246, '#4a8df0', 20], [104, 212, '#3fae6a', -30], [48, 256, '#ff6fa5', 40]] as [number, number, string, number][], ([x, y, fill, turn]) => at(x, y, `${p('M0 0l-19-11v22zM0 0l19-11v22z', fill)}${c(0, 0, 5, '#fff')}`, 1, turn))}
      <g stroke-linejoin="round" stroke-width="8">${p('M146 112L246 34l-9 81z', '#e63946', 'stroke="#e63946"')}${p('M246 34l78 88-87-7z', '#ffc93c', 'stroke="#ffc93c"')}${p('M324 122l-110 82 23-89z', '#3fae6a', 'stroke="#3fae6a"')}${p('M214 204l-68-92 91 3z', '#4a8df0', 'stroke="#4a8df0"')}</g>
      ${l('M246 34L214 204M146 112l178 10', '#fff', 4)}
      ${c(212, 104, 9, '#fff')}${c(258, 107, 9, '#fff')}${eye(213, 104, 5.5)}${eye(259, 107, 5.5)}${l('M210 130q22 26 48 3', INK, 5)}`,
  },
};
