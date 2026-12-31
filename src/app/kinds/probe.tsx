/**
 * Development only: shows one question view without the game around it.
 * probe.html#<encodeURIComponent(JSON of the question)>; events end up in window.log.
 */
import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';

import type { Question } from '../../core/types.ts';
import QuestionView from './registry.tsx';
import '../styles/base.css';
import '../styles/kinds-tap.css';
import '../styles/kinds-draw.css';

const log: string[] = [];
(window as unknown as { log: string[] }).log = log;

function Probe() {
  const [question, setQuestion] = useState<Question>(() => JSON.parse(decodeURIComponent(location.hash.slice(1))));
  const [done, setDone] = useState(false);
  const [mistakes, setMistakes] = useState(0);
  useEffect(() => {
    const load = () => { setQuestion(JSON.parse(decodeURIComponent(location.hash.slice(1)))); setDone(false); setMistakes(0); };
    window.addEventListener('hashchange', load);
    return () => window.removeEventListener('hashchange', load);
  }, []);
  return (
    <div style={{ height: '100%', display: 'grid', gridTemplateRows: '120px minmax(0, 1fr)' }}>
      <h1 style={{ textAlign: 'center', alignSelf: 'center' }}>{question.prompt} {done ? '✅' : ''}</h1>
      <div style={{ padding: 20, minHeight: 0 }}>
        <QuestionView
          question={question} seed={42} done={done} hint={mistakes >= 2}
          onSolved={() => { log.push('solved'); setDone(true); }}
          onMistake={() => { log.push('mistake'); setMistakes((n) => n + 1); }}
          onStep={() => log.push('step')}
          say={(text) => log.push(`say ${text}`)}
        />
      </div>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<Probe />);
