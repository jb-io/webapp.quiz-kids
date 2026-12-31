import type { CSSProperties } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { QUESTION_TYPES, TYPE_LABELS } from '../../core/labels.ts';
import { playable } from '../../core/round.ts';
import { CHOOSE } from '../../core/spoken.ts';
import type { QuestionType } from '../../core/types.ts';
import { IconHome } from '../components/Icons.tsx';
import { useGreeting } from '../state/useGreeting.ts';
import { useStore } from '../state/StateProvider.tsx';

export default function SelectionPage() {
  const { catalog, settings, startRound, sound } = useStore();
  const navigate = useNavigate();
  useGreeting(CHOOSE);
  const types = QUESTION_TYPES.filter((only) => playable(catalog.questions, { ...settings, only }).length > 0);

  const choose = (type: QuestionType) => {
    sound('tap');
    // The game page reads the name aloud, followed by the first task.
    if (startRound(type)) navigate('/spiel', { state: { intro: TYPE_LABELS[type].name } });
  };

  return (
    <main className="page hills selection">
      <header className="bar">
        <Link to="/" className="round-button" aria-label="Zum Start"><IconHome /></Link>
        <h1 className="grow">{CHOOSE}</h1>
      </header>
      <ul className="games">
        {types.map((type) => {
          const { name, emoji, color } = TYPE_LABELS[type];
          return (
            <li key={type}>
              <button type="button" className="game" data-type={type} style={{ '--tone': color } as CSSProperties} onClick={() => choose(type)}>
                <span className="emoji">{emoji}</span>
                <span className="game-name" lang="de">{name}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
