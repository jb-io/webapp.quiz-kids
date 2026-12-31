import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { isFinished } from '../../core/round.ts';
import Fox from '../components/Fox.tsx';
import FullscreenButton from '../components/FullscreenButton.tsx';
import { IconPlay, IconSettings } from '../components/Icons.tsx';
import { hush, say } from '../components/speech.ts';
import { useGreeting } from '../state/useGreeting.ts';
import { useStore } from '../state/StateProvider.tsx';

const HELLO = 'Hallo, ich bin Fips! Tippt auf den großen Knopf, dann geht es los.';
const NOTHING_LEFT = 'Hier gibt es gerade keine Aufgaben. Holt bitte einen Erwachsenen!';

export default function StartPage() {
  const { round, startRound, sound } = useStore();
  const navigate = useNavigate();
  const [empty, setEmpty] = useState(false);
  useGreeting(HELLO);

  const start = () => {
    sound('tap');
    if (round) navigate(isFinished(round) ? '/geschafft' : '/spiel');
    else if (startRound(null)) navigate('/spiel');
    else {
      setEmpty(true);
      void say(NOTHING_LEFT);
    }
  };

  return (
    <main className="page hills start">
      <header className="bar">
        <span className="grow" />
        <FullscreenButton />
        <Link to="/eltern" className="round-button quiet" aria-label="Elternbereich" onClick={hush}><IconSettings /></Link>
      </header>

      <div className="start-main">
        <h1>Quiz-Kids</h1>
        <div className="start-row">
          <button type="button" className="start-fox" aria-label="Fips, der Fuchs" onClick={() => { sound('tap'); void say(HELLO); }}><Fox mood="happy" /></button>
          <button type="button" className="go" onClick={start}><IconPlay /> Los geht’s!</button>
        </div>
        {empty && <p className="notice" role="alert">{NOTHING_LEFT}</p>}
      </div>

      <nav className="start-nav">
        <Link to="/spiele" className="big-tile" onClick={() => sound('tap')}><span className="emoji">🧩</span> Spiele</Link>
        <Link to="/album" className="big-tile" onClick={() => sound('tap')}><span className="emoji">🌟</span> Sticker</Link>
      </nav>
    </main>
  );
}
