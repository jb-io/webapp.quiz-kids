/** Everything below #/eltern: adults only, behind a calculation. Locks again as soon as it is left. */
import { useRef, useState } from 'react';
import type { RefObject } from 'react';
import { Link, Outlet, useOutletContext } from 'react-router-dom';

import type { QuestionType } from '../../core/types.ts';
import { IconBackspace, IconHome } from '../components/Icons.tsx';

/** Survives trying out a question, so that the list looks the same afterwards. */
export interface ParentsView {
  openTypes: RefObject<Set<QuestionType>>;
  lastTried: RefObject<string | null>;
}

export const useParentsView = () => useOutletContext<ParentsView>();

export default function ParentsLayout() {
  const [unlocked, setUnlocked] = useState(false);
  const openTypes = useRef(new Set<QuestionType>());
  const lastTried = useRef<string | null>(null);
  if (!unlocked) return <Gate onPass={() => setUnlocked(true)} />;
  return <Outlet context={{ openTypes, lastTried } satisfies ParentsView} />;
}

/** Two factors from 6 to 9: always two digits, and nothing a child of five can do. */
function newTask() {
  const factor = () => 6 + Math.floor(Math.random() * 4);
  return { a: factor(), b: factor() };
}

function Gate({ onPass }: { onPass: () => void }) {
  const [task, setTask] = useState(newTask);
  const [typed, setTyped] = useState('');
  const [wrong, setWrong] = useState(false);

  const type = (digit: string) => {
    const next = typed + digit;
    setWrong(false);
    if (next.length < 2) setTyped(next);
    else if (Number(next) === task.a * task.b) onPass();
    else {
      setTyped('');
      setWrong(true);
      setTask(newTask());
    }
  };

  return (
    <main className="page gate">
      <header className="bar">
        <Link to="/" className="round-button" aria-label="Zum Start"><IconHome /></Link>
        <h1 className="grow">Für Erwachsene</h1>
      </header>
      <div className="gate-main">
        <p className="gate-task" data-gate={`${task.a}x${task.b}`}>{task.a} × {task.b} = <span className="gate-answer">{typed.padEnd(2, '_')}</span></p>
        <p className="gate-note" role="alert">{wrong ? 'Das war leider falsch. Hier ist eine neue Aufgabe.' : ''}</p>
        <div className="keys">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'].map((digit) => (
            <button key={digit} type="button" className="key" onClick={() => type(digit)} aria-label={`Ziffer ${digit}`}>{digit}</button>
          ))}
          <button type="button" className="key" onClick={() => setTyped('')} aria-label="Eingabe löschen"><IconBackspace /></button>
        </div>
      </div>
    </main>
  );
}
