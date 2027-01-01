import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent, ReactNode } from 'react';
import { Link } from 'react-router-dom';

import { normalizeCatalog } from '../../core/catalog.ts';
import { levelNote, maxLevel } from '../../core/difficulty.ts';
import { QUESTION_TYPES, TYPE_LABELS } from '../../core/labels.ts';
import { VOICE_TEST } from '../../core/spoken.ts';
import { LENGTHS, LEVELS, TYPE_LEVELS } from '../../core/storage.ts';
import type { Catalog, Question, QuestionType, TypeLevel } from '../../core/types.ts';
import { IconDown, IconDownload, IconHome, IconPlay, IconSpeaker, IconTrash, IconUpload } from '../components/Icons.tsx';
import { hush, say, useGermanVoice } from '../components/speech.ts';
import { useStore } from '../state/StateProvider.tsx';
import { useParentsView } from './ParentsLayout.tsx';

const LEVEL_NAMES = { 0: 'Gemischt', 1: 'Nur leichte', 2: 'Nur schwere' } as const;
/** 0: no level of its own. */
const TYPE_LEVEL_NAMES = { 0: 'Wie oben', 1: 'Leicht', 2: 'Schwer', 3: 'Sehr schwer', 4: 'Profi' } as const;

const questions = (n: number) => (n === 1 ? '1 Frage' : `${n} Fragen`);

export default function ParentsPage() {
  return (
    <main className="parents">
      <header className="parents-head">
        <h1>Elternbereich</h1>
        <Link to="/" className="btn strong"><IconHome /> Zum Spiel</Link>
      </header>
      <PlaySettings />
      <Games />
      <CatalogFile />
      <Collected />
    </main>
  );
}

function PlaySettings() {
  const { settings, changeSettings } = useStore();
  return (
    <section className="settings-panel">
      <h2>Spielen</h2>
      <Choice
        label="Aufgaben pro Runde" value={settings.length} onChange={(length) => changeSettings({ length })}
        options={LENGTHS.map((value) => ({ value, name: String(value) }))}
      />
      <Choice
        label="Schwierigkeit" value={settings.level} onChange={(level) => changeSettings({ level })}
        options={LEVELS.map((value) => ({ value, name: LEVEL_NAMES[value] }))}
      />
      <Row label="Töne"><Switch label="Töne" on={settings.sound} onChange={(sound) => changeSettings({ sound })} /></Row>
      <Row label="Automatisch vorlesen" note="Aufgaben, Lob und Wissenswertes. Der Lautsprecher im Spiel geht immer.">
        <Switch label="Automatisch vorlesen" on={settings.autoSpeak} onChange={(autoSpeak) => changeSettings({ autoSpeak })} />
      </Row>
      <Voice />
      <p className="note">Eine andere Rundenlänge, Schwierigkeit oder Auswahl beendet die laufende Runde.</p>
    </section>
  );
}

/** Only questions of a catalog of one's own need the voice of the device. */
const DEVICE_TEXT = 'So klingen eure eigenen Fragen.';

function Voice() {
  const { ownCatalog } = useStore();
  const voice = useGermanVoice();
  useEffect(() => hush, []);
  const device = !voice
    ? 'Auf diesem Gerät ist aber keine deutsche Stimme eingerichtet. Android: Einstellungen, dort nach „Sprachausgabe“ suchen und das deutsche Sprachpaket installieren. iPad: Einstellungen, Bedienungshilfen, Gesprochene Inhalte, Stimmen. Danach die App neu öffnen.'
    : voice.localService ? `Gefunden: ${voice.name}` : `Gefunden: ${voice.name}. Sie braucht Internet. Für unterwegs in den Geräteeinstellungen das deutsche Sprachpaket installieren.`;
  const note = ownCatalog ? `Fragen aus dem eigenen Katalog liest die Stimme des Geräts vor. ${device}` : 'Fips hat eine eigene Stimme, auch ohne Internet.';
  return (
    <Row label="Stimme" note={note} warn={ownCatalog && !voice}>
      <button type="button" className="btn" onClick={() => void say(ownCatalog ? [VOICE_TEST, DEVICE_TEXT] : VOICE_TEST)}><IconSpeaker /> Stimme testen</button>
    </Row>
  );
}

function Games() {
  const { catalog, settings, changeSettings } = useStore();
  const { openTypes, lastTried } = useParentsView();
  const list = useRef<HTMLUListElement>(null);

  // Back from trying out a question: continue at the same place.
  useEffect(() => {
    if (lastTried.current) list.current?.querySelector(`[data-id="${CSS.escape(lastTried.current)}"]`)?.scrollIntoView({ block: 'center' });
    lastTried.current = null;
  }, [lastTried]);

  const { disabledTypes, disabledIds, typeLevels } = settings;
  const active = catalog.questions.filter((q) => !disabledTypes.includes(q.type) && !disabledIds.includes(q.id)).length;
  const toggleType = (type: QuestionType, on: boolean) => changeSettings({
    disabledTypes: on ? disabledTypes.filter((t) => t !== type) : [...disabledTypes, type],
  });
  const setLevel = (type: QuestionType, level: TypeLevel | 0) => {
    const { [type]: _, ...others } = typeLevels;
    changeSettings({ typeLevels: level === 0 ? others : { ...others, [type]: level } });
  };
  const toggleQuestion = (id: string, on: boolean) => changeSettings({
    disabledIds: on ? disabledIds.filter((other) => other !== id) : [...disabledIds, id],
  });

  return (
    <section className="settings-panel">
      <h2>Spielarten und Fragen</h2>
      <p className="note">{active} von {catalog.questions.length} Fragen sind eingeschaltet. Antippen einer Spielart zeigt ihre Schwierigkeit und ihre Fragen.</p>
      <ul ref={list} className="type-list">
        {QUESTION_TYPES.map((type) => {
          const own = catalog.questions.filter((q) => q.type === type);
          if (own.length === 0) return null;
          const { name, emoji } = TYPE_LABELS[type];
          const on = !disabledTypes.includes(type);
          const level = typeLevels[type] ?? 0;
          return (
            <li key={type} className={on ? '' : 'off'}>
              <details
                open={openTypes.current.has(type)}
                onToggle={(event) => { if (event.currentTarget.open) openTypes.current.add(type); else openTypes.current.delete(type); }}
              >
                <summary><span className="emoji">{emoji}</span> <strong>{name}</strong> <span className="note">{questions(own.length)}{level > 0 && ` · ${TYPE_LEVEL_NAMES[level]}`}</span> <IconDown /></summary>
                <Choice
                  label="Schwierigkeit" group={`Schwierigkeit ${name}`} note={levelNote(type)} value={level} onChange={(next) => setLevel(type, next)}
                  options={([0, ...TYPE_LEVELS] as const).filter((value) => value <= maxLevel(type)).map((value) => ({ value, name: TYPE_LEVEL_NAMES[value] }))}
                />
                <ul>
                  {own.map((q) => <QuestionRow key={q.id} question={q} raised={level > 2} on={!disabledIds.includes(q.id)} onChange={(next) => toggleQuestion(q.id, next)} onTry={() => { lastTried.current = q.id; }} />)}
                </ul>
              </details>
              <Switch label={`${name} einschalten`} on={on} onChange={(next) => toggleType(type, next)} />
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function QuestionRow({ question, raised, on, onChange, onTry }: {
  question: Question;
  /** Played harder than it is in the catalog, so its own level says nothing. */
  raised: boolean;
  on: boolean; onChange: (on: boolean) => void; onTry: () => void;
}) {
  return (
    <li data-id={question.id} className={on ? '' : 'off'}>
      <span className="grow">{question.prompt} {!raised && <span className="note">{question.level === 1 ? 'leicht' : 'schwer'}</span>}</span>
      <Link to={`/eltern/frage/${encodeURIComponent(question.id)}`} className="btn" onClick={onTry} aria-label={`Ausprobieren: ${question.prompt}`}><IconPlay /> Ausprobieren</Link>
      <Switch label={`Frage einschalten: ${question.prompt}`} on={on} onChange={onChange} />
    </li>
  );
}

function CatalogFile() {
  const { catalog, ownCatalog, replaceCatalog } = useStore();
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);

  const download = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(catalog, null, 2)], { type: 'application/json' }));
    Object.assign(document.createElement('a'), { href: url, download: 'quiz-kids-katalog.json' }).click();
    // Revoking at once would cancel the download in some browsers.
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  };

  const use = (next: Catalog | null, text: string) => {
    const stored = replaceCatalog(next);
    setMessage(stored ? { text, error: false } : { text: 'Der Browser konnte den Katalog nicht speichern. Er gilt nur, bis die App geschlossen wird.', error: true });
  };

  const upload = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;
    try {
      const next = normalizeCatalog(JSON.parse(await file.text()));
      use(next, `„${next.title}“ mit ${questions(next.questions.length)} ist jetzt im Spiel.`);
    } catch (err) {
      setMessage({ text: err instanceof SyntaxError ? 'Das ist keine gültige JSON-Datei.' : (err as Error).message, error: true });
    }
    input.value = '';
  };

  const reset = () => {
    if (confirm('Den eigenen Katalog löschen und wieder die mitgelieferten Fragen verwenden?')) use(null, 'Die mitgelieferten Fragen sind wieder im Spiel.');
  };

  return (
    <section className="settings-panel">
      <h2>Fragenkatalog</h2>
      <p>{ownCatalog ? 'Eigener Katalog' : 'Mitgelieferter Katalog'}: „{catalog.title}“, {questions(catalog.questions.length)}</p>
      <div className="btn-row">
        <button type="button" className="btn" onClick={download}><IconDownload /> Als JSON speichern</button>
        <label className="btn">
          <IconUpload /> Eigenen Katalog laden
          <input type="file" accept="application/json,.json" className="visually-hidden" onChange={upload} />
        </label>
        {ownCatalog && <button type="button" className="btn" onClick={reset}>Mitgelieferten verwenden</button>}
      </div>
      {message && <p className={message.error ? 'message error' : 'message'} role="status">{message.text}</p>}
    </section>
  );
}

function Collected() {
  const { progress: { stars, stickers }, resetProgress } = useStore();
  const reset = () => {
    if (confirm('Alle Sterne und Sticker löschen? Das lässt sich nicht rückgängig machen.')) resetProgress();
  };
  return (
    <section className="settings-panel">
      <h2>Gesammelt</h2>
      <p>{stars === 1 ? '1 Stern' : `${stars} Sterne`}, {stickers.length} Sticker</p>
      <div className="btn-row">
        <button type="button" className="btn danger" onClick={reset} disabled={stars === 0 && stickers.length === 0}><IconTrash /> Fortschritt löschen</button>
      </div>
    </section>
  );
}

function Row({ label, note, warn = false, children }: { label: string; note?: string; warn?: boolean; children: ReactNode }) {
  return (
    <div className="setting">
      <div className="grow"><strong>{label}</strong>{note && <p className={warn ? 'message error' : 'note'}>{note}</p>}</div>
      {children}
    </div>
  );
}

function Choice<T extends number>({ label, group = label, note, value, options, onChange }: {
  label: string;
  /** Tells several choices with the same label apart. */
  group?: string;
  note?: string; value: T; options: { value: T; name: string }[]; onChange: (value: T) => void;
}) {
  return (
    <Row label={label} note={note}>
      <div className="choice" role="group" aria-label={group}>
        {options.map((o) => <button key={o.value} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)}>{o.name}</button>)}
      </div>
    </Row>
  );
}

function Switch({ label, on, onChange }: { label: string; on: boolean; onChange: (on: boolean) => void }) {
  return <button type="button" role="switch" className="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)}><i /></button>;
}
