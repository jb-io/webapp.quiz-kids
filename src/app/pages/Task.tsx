/**
 * One question with everything around it: Fips, prompt, voice, sounds,
 * encouragement, praise. Knows no question type (Architecture.md, A4). Mount it
 * with a `key` per question.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';

import { raise } from '../../core/difficulty.ts';
import { promptText } from '../../core/spoken.ts';
import type { Question } from '../../core/types.ts';
import { encourage, praise } from '../components/cheers.ts';
import Confetti from '../components/Confetti.tsx';
import Fox from '../components/Fox.tsx';
import { IconNext, IconSpeaker } from '../components/Icons.tsx';
import { hush, say } from '../components/speech.ts';
import QuestionView from '../kinds/registry.tsx';
import { useStore } from '../state/StateProvider.tsx';

interface Props {
  /** As it is in the catalog; the chosen level of its type is applied here. */
  question: Question;
  seed: number;
  /** Read aloud before the prompt. */
  intro?: string;
  /** Header: way back on the left, then whatever the page wants to show. */
  header: (done: boolean) => ReactNode;
  onSolved?: () => void;
  onNext: () => void;
}

const MISTAKES_UNTIL_HINT = 2;
const ENCOURAGE_MS = 2600;

export default function Task({ question: original, seed, intro, header, onSolved, onNext }: Props) {
  const { settings: { autoSpeak, typeLevels }, sound } = useStore();
  const level = typeLevels[original.type];
  const question = useMemo(() => raise(original, level, seed), [original, level, seed]);
  const [mistakes, setMistakes] = useState(0);
  const [comfort, setComfort] = useState('');
  const [cheer, setCheer] = useState('');
  const solved = useRef(false);
  /** What the view had read aloud last, and when. */
  const said = useRef({ text: '', at: 0 });
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const done = cheer !== '';
  const prompt = promptText(question);

  useEffect(() => {
    const texts = [intro, autoSpeak && prompt].filter((t): t is string => Boolean(t));
    if (texts.length > 0) void say(texts);
    // Only when the question appears; later changes must not repeat it.
  }, []);
  useEffect(() => () => { hush(); clearTimeout(timer.current); }, []);

  const repeat = () => {
    sound('tap');
    void say(done && question.fact ? question.fact : prompt);
  };

  const solve = () => {
    if (solved.current) return;
    solved.current = true;
    clearTimeout(timer.current);
    setComfort('');
    const words = praise();
    setCheer(words);
    sound('right');
    // The sound first, then the voice.
    if (autoSpeak) void say([words, question.fact ?? ''], 650);
    onSolved?.();
  };

  const viewSays = (text: string) => {
    said.current = { text, at: performance.now() };
    void say(text);
  };

  const mistake = () => {
    if (solved.current) return;
    sound('oops');
    setMistakes((n) => n + 1);
    // While Fips is still comforting, further mistakes only make their sound.
    if (comfort) return;
    const words = encourage();
    setComfort(words);
    timer.current = setTimeout(() => setComfort(''), ENCOURAGE_MS);
    if (!autoSpeak) return;
    // The name of the wrong picture comes in the same moment: let it finish.
    const name = performance.now() - said.current.at < 50 ? said.current.text : '';
    void say([name, words], 250);
  };

  const step = () => {
    if (solved.current) return;
    sound('step');
    setMistakes(0);
  };

  return (
    <main className="page hills game-page" data-question={question.id} data-done={done}>
      <header className="bar">
        {header(done)}
        <button type="button" className="round-button speaker" onClick={repeat} aria-label="Vorlesen"><IconSpeaker /></button>
      </header>

      <div className="talk">
        <Fox mood={done ? 'happy' : comfort ? 'think' : 'calm'} />
        <button type="button" className="bubble" onClick={repeat} aria-label={`Vorlesen: ${question.prompt}`}>
          {done ? <span><strong>{cheer}</strong> {question.fact}</span> : <span>{comfort || question.prompt}</span>}
        </button>
        {done && <button type="button" className="go-on" data-next onClick={onNext} aria-label="Weiter"><IconNext /></button>}
      </div>

      <section className="stage" aria-label="Aufgabe">
        <QuestionView
          question={question} seed={seed} done={done} hint={!done && mistakes >= MISTAKES_UNTIL_HINT}
          onSolved={solve} onMistake={mistake} onStep={step} say={viewSays}
        />
      </section>
      {done && <Confetti />}
    </main>
  );
}
