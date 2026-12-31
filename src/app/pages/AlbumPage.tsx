import { useState } from 'react';
import { Link } from 'react-router-dom';

import { STICKERS } from '../../core/round.ts';
import { IconHome } from '../components/Icons.tsx';
import { say } from '../components/speech.ts';
import Star from '../components/Star.tsx';
import { useGreeting } from '../state/useGreeting.ts';
import { useStore } from '../state/StateProvider.tsx';

const count = (n: number, one: string, many: string) => (n === 1 ? `einen ${one}` : `${n} ${many}`);

export default function AlbumPage() {
  const { progress: { stars, stickers }, sound } = useStore();
  /** `times` restarts the animation when the same sticker is tapped again. */
  const [touched, setTouched] = useState({ emoji: '', times: 0 });
  const summary = `Euer Stickeralbum. Ihr habt ${count(stickers.length, 'Sticker', 'Sticker')} und ${count(stars, 'Stern', 'Sterne')}.`;
  useGreeting(summary);

  const touch = (emoji: string, name: string) => {
    sound('step');
    setTouched(({ times }) => ({ emoji, times: times + 1 }));
    void say(name);
  };

  return (
    <main className="page hills album">
      <header className="bar">
        <Link to="/" className="round-button" aria-label="Zum Start"><IconHome /></Link>
        <h1 className="grow">Unser Album</h1>
        <p className="star-count" aria-label={`${stars} Sterne`}><Star /> {stars}</p>
      </header>
      <ul className="stickers">
        {STICKERS.map(({ emoji, name }) => {
          const times = stickers.filter((s) => s === emoji).length;
          return (
            <li key={emoji}>
              {times === 0 ? <span className="place" aria-label="Noch frei" /> : (
                <button type="button" className="place taken" onClick={() => touch(emoji, name)} aria-label={name}>
                  <span key={touched.emoji === emoji ? touched.times : 0} className={`emoji ${touched.emoji === emoji ? 'wiggle' : ''}`}>{emoji}</span>
                  {times > 1 && <small>{times}</small>}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </main>
  );
}
