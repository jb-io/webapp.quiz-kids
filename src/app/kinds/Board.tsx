/**
 * One board for all "put it where it belongs" types: zones above, pieces
 * below. Pieces are dragged, or tapped first and then their zone is tapped.
 * A piece in the right zone stays there, a wrong one returns to the tray.
 */
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';

import type { Pic } from '../../core/types.ts';
import type { KindProps } from './contract.ts';
import { Emoji, Grid, Tap, cls, useLive, useWobble, vars } from './parts.tsx';
import { useDrag } from './useDrag.ts';

export interface Piece {
  id: string;
  pic: Pic;
  /** Id of the right zone. */
  goal: string;
  /** Share of the full size, for "small to large". */
  scale?: number;
}

export interface Zone {
  id: string;
  name: string;
  /** Read aloud when the zone is tapped without a chosen piece. */
  spoken?: string;
  /** What the zone shows; `inside` are the pieces that lie in it. */
  render: (inside: ReactNode[]) => ReactNode;
}

interface Props extends Omit<KindProps, 'question' | 'seed'> {
  pieces: Piece[];
  zones: Zone[];
  /** Lays out the zones. */
  layout: (zones: ReactNode[]) => ReactNode;
  /** Read aloud when a piece has found its place (not for the last one: the page praises). */
  placedText?: (piece: Piece) => string;
  /** False if all pieces have the same name. */
  speakPieces?: boolean;
}

/** `--scale` belongs to the picture, the tappable area stays large. */
const face = ({ pic, scale = 1 }: Piece) => <span className="face" style={vars({ '--scale': scale })}><Emoji pic={pic} /></span>;

export default function Board({ pieces, zones, layout, placedText, speakPieces = true, done, hint, onSolved, onMistake, onStep, say }: Props) {
  const { value: placed, live, set } = useLive<string[]>(() => []);
  const [selected, setSelected] = useState<string | null>(null);
  const { wrong, wobble } = useWobble();
  const byId = (id: string) => pieces.find((p) => p.id === id)!;
  const speak = (id: string) => { if (speakPieces) say(byId(id).pic.name); };

  const drop = (id: string, zone: string | null) => {
    if (done || live.current.includes(id)) return;
    // Next to every zone, or just a slipped tap: keep the piece chosen, a tap on a zone is enough now.
    if (!zone) { setSelected(id); return; }
    const piece = byId(id);
    if (piece.goal !== zone) { setSelected(null); wobble(id); onMistake(); return; }
    setSelected(null);
    set([...live.current, id]);
    if (live.current.length === pieces.length) { onSolved(); return; }
    if (placedText) say(placedText(piece));
    onStep();
  };
  const { drag, start, wasDragged } = useDrag({ onDrop: drop });

  // The name helps while the piece is on its way.
  const flying = drag?.id ?? null;
  useEffect(() => { if (flying) speak(flying); }, [flying]); // eslint-disable-line react-hooks/exhaustive-deps

  const tapPiece = (id: string) => {
    if (done || wasDragged()) return;
    setSelected(id);
    speak(id);
  };
  const tapZone = (zone: Zone) => {
    if (done) return;
    if (selected) drop(selected, zone.id);
    else if (zone.spoken) say(zone.spoken);
  };

  const isIn = (piece: Piece) => done || placed.includes(piece.id);
  // The hint shows one step at a time: the piece in hand, otherwise the next open one.
  const hinted = hint && !done ? pieces.find((p) => p.id === (flying ?? selected)) ?? pieces.find((p) => !isIn(p)) : undefined;

  const zoneBox = (zone: Zone) => {
    const members = pieces.filter((p) => p.goal === zone.id);
    const inside = members.filter(isIn);
    const full = inside.length === members.length;
    return (
      <Tap
        key={zone.id}
        className={cls('tile', 'zone', 'tinted', full && 'full', full && 'right', selected && !full && 'inviting', drag?.over === zone.id && 'over', hinted?.goal === zone.id && 'hint')}
        aria-label={zone.name}
        disabled={done}
        // A full zone is no destination any more: the piece simply returns.
        data-drop={full ? undefined : zone.id}
        onTap={() => tapZone(zone)}
      >
        {zone.render(inside.map((p) => <span key={p.id} className="placed pop">{face(p)}</span>))}
      </Tap>
    );
  };

  const inHand = drag && byId(drag.id);
  return (
    <>
      <div className="zones">{layout(zones.map(zoneBox))}</div>
      <div className="tray">
        <Grid count={pieces.length} max={230}>
          {pieces.map((piece) => (isIn(piece) ? <span key={piece.id} className="gone" /> : (
            <Tap
              key={piece.id}
              className={cls('tile', 'piece', 'tinted', selected === piece.id && 'selected', flying === piece.id && 'flying',
                wrong === piece.id ? 'wrong' : hinted?.id === piece.id && 'hint')}
              aria-label={piece.pic.name}
              aria-pressed={selected === piece.id}
              data-item={piece.id}
              data-goal={piece.goal}
              onPointerDown={(e) => start(e, piece.id)}
              onTap={() => tapPiece(piece.id)}
            >
              {face(piece)}
            </Tap>
          )))}
        </Grid>
      </div>
      {drag && inHand && createPortal(
        <div className="tile piece tinted piece-ghost" style={{ width: drag.width, height: drag.height, left: drag.x, top: drag.y, ...vars({ '--cell': `${drag.width}px` }) }}>
          {face(inHand)}
        </div>,
        document.body,
      )}
    </>
  );
}
