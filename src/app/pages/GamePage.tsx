import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';

import { isFinished, questionSeed } from '../../core/round.ts';
import { IconHome, IconSwap } from '../components/Icons.tsx';
import Trail from '../components/Trail.tsx';
import { useWakeLock } from '../components/useWakeLock.ts';
import { useStore } from '../state/StateProvider.tsx';
import Task from './Task.tsx';

export default function GamePage() {
  const { catalog, round, solveQuestion, skipCurrent, sound } = useStore();
  const navigate = useNavigate();
  const location = useLocation();
  // The round moves on as soon as a question is solved, so that nothing is lost
  // if the page closes. This one stays on screen until the children go on.
  const [shown, setShown] = useState(round?.position ?? 0);
  useWakeLock();

  if (!round) return <Navigate to="/" replace />;
  const question = catalog.questions.find((q) => q.id === round.ids[shown]);
  if (!question) return <Navigate to="/geschafft" replace />;

  const next = () => {
    sound('tap');
    if (isFinished(round)) navigate('/geschafft', { replace: true });
    else setShown(round.position);
  };
  // The name of the chosen game, set by the selection page.
  const intro = shown === 0 ? (location.state as { intro?: string } | null)?.intro : undefined;

  return (
    <Task
      key={question.id} question={question} seed={questionSeed(round.seed, question.id)} intro={intro}
      onSolved={() => solveQuestion(question.id)} onNext={next}
      header={(done) => (
        <>
          <Link to="/" className="round-button" aria-label="Zum Start"><IconHome /></Link>
          <Trail total={round.ids.length} solved={round.position} fresh={done} />
          <button type="button" className="round-button quiet" onClick={skipCurrent} disabled={done} aria-label="Andere Aufgabe"><IconSwap /></button>
        </>
      )}
    />
  );
}
