import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';

import { isFinished } from '../../core/round.ts';
import type { Pic } from '../../core/types.ts';
import Chest from '../components/Chest.tsx';
import Confetti from '../components/Confetti.tsx';
import Fox from '../components/Fox.tsx';
import { IconAgain, IconHome } from '../components/Icons.tsx';
import { say } from '../components/speech.ts';
import { useGreeting } from '../state/useGreeting.ts';
import { useStore } from '../state/StateProvider.tsx';

const TITLE = 'Geschafft!';
const INVITE = 'Ihr seid am Ziel! Tippt auf die Schatztruhe.';

export default function RewardPage() {
  const { round, collectSticker, startRound, sound } = useStore();
  const navigate = useNavigate();
  const [sticker, setSticker] = useState<Pic | null>(null);
  // Taken over at the start: opening the chest ends the round.
  const [only] = useState(round?.only ?? null);
  useGreeting(`${TITLE} ${INVITE}`);

  if (!sticker && !(round && isFinished(round))) return <Navigate to="/" replace />;

  const found = sticker && `Ein neuer Sticker für euer Album: ${sticker.name}!`;
  const open = () => {
    const won = collectSticker();
    if (!won) return;
    setSticker(won);
    sound('fanfare');
    void say(`Ein neuer Sticker für euer Album: ${won.name}!`, 1300);
  };
  const again = () => {
    sound('tap');
    navigate(startRound(only) ? '/spiel' : '/');
  };

  return (
    <main className="page hills reward">
      <h1>{TITLE}</h1>
      <div className="reward-main">
        <Fox mood="happy" />
        <button type="button" className="treasure" onClick={open} disabled={sticker !== null} aria-label="Schatztruhe öffnen">
          <Chest open={sticker !== null} />
          {sticker && <span className="won"><span className="emoji">{sticker.emoji}</span></span>}
        </button>
      </div>
      <p className="notice" role="status">{found ?? INVITE}</p>
      <nav className={`reward-nav ${sticker ? '' : 'waiting'}`}>
        <Link to="/" className="round-button" aria-label="Zum Start"><IconHome /></Link>
        <Link to="/album" className="big-tile"><span className="emoji">🌟</span> Sticker</Link>
        <button type="button" className="big-tile strong" onClick={again}><IconAgain /> Noch mal</button>
      </nav>
      {sticker && <Confetti count={70} />}
    </main>
  );
}
