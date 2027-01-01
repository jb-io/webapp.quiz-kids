import { useId, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';

import { createRng, shuffle } from '../../core/random.ts';
import type { JigsawQuestion } from '../../core/types.ts';
import type { KindProps } from './contract.ts';
import { fit, useOnce, useSize } from './finger.ts';
import { PICTURE_HEIGHT, PICTURE_WIDTH, pictureName, pictureUrl } from './pictures.ts';
import { useDrag } from './useDrag.ts';

const GAP = 24;
/** Knobs of the pieces, as shares of the shorter side of a piece. */
const NECK = 0.085;
const KNOB = 0.125;
const OVERHANG = KNOB + Math.sqrt(KNOB * KNOB - NECK * NECK);

interface Piece { id: string; x: number; y: number; outline: string; }

/** Outlines of all pieces in picture units; neighbours share their edges. */
function cut(cols: number, rows: number, seed: number): Piece[] {
  const rng = createRng(seed);
  const [w, h] = [PICTURE_WIDTH / cols, PICTURE_HEIGHT / rows];
  const unit = Math.min(w, h);
  const signs = () => Array.from({ length: cols * rows }, () => (rng() < 0.5 ? 1 : -1));
  const right = signs();
  const below = signs();

  /** One edge as seen when walking clockwise; `sign` 1: knob to the outside. */
  const edge = (x: number, y: number, dx: number, dy: number, length: number, sign: number) => {
    if (!sign) return `L${x + dx * length} ${y + dy * length}`;
    const half = length / 2;
    const at = (along: number) => `${x + dx * along} ${y + dy * along}`;
    const radius = KNOB * unit;
    return `L${at(half - NECK * unit)}A${radius} ${radius} 0 1 ${sign > 0 ? 1 : 0} ${at(half + NECK * unit)}L${at(length)}`;
  };

  return Array.from({ length: cols * rows }, (_, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const [x, y] = [col * w, row * h];
    return {
      id: String(i), x, y,
      outline: `M${x} ${y}${edge(x, y, 1, 0, w, row ? -below[i - cols] : 0)}`
        + `${edge(x + w, y, 0, 1, h, col < cols - 1 ? right[i] : 0)}`
        + `${edge(x + w, y + h, -1, 0, w, row < rows - 1 ? below[i] : 0)}`
        + `${edge(x, y + h, 0, -1, h, col ? -right[i - 1] : 0)}z`,
    };
  });
}

/** How large the pieces can be next to or below the frame. */
function layout(width: number, height: number, cols: number, rows: number) {
  const beside = width > height * 1.15;
  const count = cols * rows;
  // Many pieces need more room beside the frame to stay large enough for a finger.
  const [wide, high] = count > 12 ? [0.46, 0.48] : [0.52, 0.56];
  const frame = beside ? fit(width * wide, height - 8, 4 / 3) : fit(width - 8, height * high, 4 / 3);
  const cell = { width: frame.width / cols, height: frame.height / rows };
  const tray = beside ? { width: width - frame.width - GAP, height } : { width, height: height - frame.height - GAP };
  const spare = 2 * OVERHANG * Math.min(cell.width, cell.height) + 6;
  let best = { columns: 1, scale: 0 };
  for (let columns = 1; columns <= count; columns += 1) {
    const lines = Math.ceil(count / columns);
    const scale = Math.min(1, tray.width / columns / (cell.width + spare), tray.height / lines / (cell.height + spare));
    if (scale > best.scale + 0.001) best = { columns, scale };
  }
  return { beside, frame, cell, tray, ...best };
}

export default function JigsawView({ question, seed, done, hint, onSolved, onMistake, onStep }: KindProps<JigsawQuestion>) {
  const { cols, rows, picture } = question;
  const [stage, size] = useSize<HTMLDivElement>();
  const frame = useRef<HTMLDivElement>(null);
  const [placed, setPlaced] = useState<readonly string[]>([]);
  const [chosen, setChosen] = useState<string | null>(null);
  const [wrong, setWrong] = useState<string | null>(null);
  const solved = useOnce(onSolved);
  const clip = useId();

  const pieces = useMemo(() => cut(cols, rows, seed), [cols, rows, seed]);
  const tray = useMemo(() => shuffle(pieces, createRng(seed + 1)), [pieces, seed]);
  const url = pictureUrl(picture);
  const { beside, cell, columns, scale, ...box } = layout(size.width, size.height, cols, rows);
  const isPlaced = (id: string) => done || placed.includes(id);
  const nextUp = hint && !done ? tray.find((piece) => !placed.includes(piece.id))?.id : undefined;

  const place = (id: string, zone: string | null) => {
    if (done || zone === null || placed.includes(id)) return;
    setChosen(null);
    if (zone === id) {
      const next = [...placed, id];
      setPlaced(next);
      if (next.length === pieces.length) solved();
      else onStep();
    } else if (!placed.includes(zone)) {
      setWrong(id);
      onMistake();
    }
  };

  /** Middle of the piece in the air; it decides together with the finger. */
  const middle = useRef<{ x: number; y: number } | null>(null);
  const { drag, start, wasDragged } = useDrag({
    onDrop: (id, zone) => {
      const at = middle.current;
      const piece = pieces[Number(id)];
      const area = frame.current?.getBoundingClientRect();
      if (at && area) {
        const dx = (at.x - area.left) / cell.width - (piece.x / PICTURE_WIDTH) * cols - 0.5;
        const dy = (at.y - area.top) / cell.height - (piece.y / PICTURE_HEIGHT) * rows - 0.5;
        if (Math.hypot(dx, dy) < 0.6) { place(id, id); return; }
      }
      place(id, zone);
    },
  });
  if (drag) middle.current = { x: drag.x + drag.width / 2, y: drag.y + drag.height / 2 };

  const unit = cell.width / (PICTURE_WIDTH / cols);
  const shape = ({ id, outline }: Piece, name: string): ReactNode => (
    <>
      <clipPath id={`${clip}${name}${id}`}><path d={outline} /></clipPath>
      <image href={url} width={PICTURE_WIDTH} height={PICTURE_HEIGHT} clipPath={`url(#${clip}${name}${id})`} />
      <path className="jigsaw-edge" d={outline} />
    </>
  );
  /** A loose piece; `zoom` 1 is the size inside the frame. */
  const loose = (piece: Piece, name: string, zoom: number) => (
    <svg
      className="jigsaw-loose" aria-hidden
      viewBox={`${piece.x} ${piece.y} ${PICTURE_WIDTH / cols} ${PICTURE_HEIGHT / rows}`}
      width={cell.width * zoom} height={cell.height * zoom}
    >
      <path className="jigsaw-shadow" d={piece.outline} transform={`translate(0 ${5 / (unit * zoom || 1)})`} />
      {shape(piece, name)}
    </svg>
  );

  return (
    <div className={`kind draw jigsaw ${beside ? 'beside' : 'below'}`} ref={stage}>
      {size.width > 0 && (
        <>
          <div className={`jigsaw-frame ${done ? 'done' : ''}`} ref={frame} style={box.frame}>
            <svg viewBox={`0 0 ${PICTURE_WIDTH} ${PICTURE_HEIGHT}`} role="img" aria-label={pictureName(picture)}>
              <image href={url} width={PICTURE_WIDTH} height={PICTURE_HEIGHT} opacity={done ? 1 : 0.24} />
              {!done && pieces.map((piece) => <path key={piece.id} className="jigsaw-cell" d={piece.outline} />)}
              {!done && pieces.filter((piece) => placed.includes(piece.id)).map((piece) => <g key={piece.id} className="jigsaw-placed">{shape(piece, 'placed')}</g>)}
              {!done && pieces.filter((piece) => piece.id === nextUp || (drag?.over === piece.id && !placed.includes(piece.id))).map((piece) => (
                <path key={piece.id} className={piece.id === nextUp ? 'draw-glow' : 'jigsaw-over'} d={piece.outline} />
              ))}
            </svg>
            <div className="jigsaw-zones" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
              {pieces.map((piece) => (
                <div key={piece.id} data-drop={piece.id} onClick={() => { if (chosen) place(chosen, piece.id); }} />
              ))}
            </div>
          </div>
          <div className="jigsaw-tray" style={{ ...box.tray, gridTemplateColumns: `repeat(${columns}, max-content)` }}>
            {tray.map((piece) => {
              const { id } = piece;
              const place = { width: cell.width * scale, height: cell.height * scale };
              if (isPlaced(id)) return <div key={id} style={place} />;
              return (
                <button
                  key={id} type="button" aria-label="Puzzleteil" style={place}
                  className={`jigsaw-piece ${chosen === id ? 'chosen' : ''} ${wrong === id ? 'draw-wobble' : ''} ${nextUp === id ? 'glow' : ''} ${drag?.id === id ? 'gone' : ''}`}
                  data-item={id} data-goal={id}
                  onPointerDown={(event) => { setWrong(null); middle.current = null; start(event, id); }}
                  onClick={() => { if (!wasDragged()) setChosen(chosen === id ? null : id); }}
                >
                  {loose(piece, 'tray', scale)}
                </button>
              );
            })}
          </div>
          {drag && !done && createPortal(
            <div
              className="jigsaw-air"
              style={{ transform: `translate(${drag.x + (drag.width - cell.width) / 2}px, ${drag.y + (drag.height - cell.height) / 2}px)` }}
            >
              {loose(pieces[Number(drag.id)], 'air', 1)}
            </div>, document.body)}
        </>
      )}
    </div>
  );
}
