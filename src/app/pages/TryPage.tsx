import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';

import { TYPE_LABELS } from '../../core/labels.ts';
import { questionSeed } from '../../core/round.ts';
import { IconNext } from '../components/Icons.tsx';
import { useStore } from '../state/StateProvider.tsx';
import Task from './Task.tsx';

/** One question exactly as in the game, but without stars. */
export default function TryPage() {
  const { id } = useParams();
  const { catalog } = useStore();
  const navigate = useNavigate();
  const question = catalog.questions.find((q) => q.id === id);
  if (!question) return <Navigate to="/eltern" replace />;
  return (
    <Task
      key={question.id} question={question} seed={questionSeed(0, question.id)}
      onNext={() => navigate('/eltern', { replace: true })}
      header={() => (
        <>
          <Link to="/eltern" replace className="round-button" aria-label="Zurück zum Elternbereich"><IconNext style={{ transform: 'scaleX(-1)' }} /></Link>
          <p className="try-title">{TYPE_LABELS[question.type].name} ausprobieren</p>
        </>
      )}
    />
  );
}
