/**
 * The only place where state lives and is stored: settings, running round,
 * progress and catalog. Every action reads the latest state, not the one of
 * the last render, because two children may tap at the same moment.
 */
import { createContext, useContext, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';

import builtIn from '../../catalog/katalog.json';
import { normalizeCatalog } from '../../core/catalog.ts';
import { randomSeed } from '../../core/random.ts';
import { createRound, isFinished, nextSticker, skipQuestion } from '../../core/round.ts';
import {
  emptyProgress, loadCatalog, loadProgress, loadRound, loadSettings, saveCatalog, saveProgress, saveRound, saveSettings,
} from '../../core/storage.ts';
import type { Catalog, Pic, Progress, QuestionType, Round, Settings } from '../../core/types.ts';
import { play } from '../components/sound.ts';
import type { Sound } from '../components/sound.ts';

const BUILT_IN = normalizeCatalog(builtIn);

interface State {
  catalog: Catalog;
  /** The parents imported a catalog of their own. */
  ownCatalog: boolean;
  settings: Settings;
  round: Round | null;
  progress: Progress;
}

export interface Store extends State {
  /** false if the settings leave no question. */
  startRound: (only: QuestionType | null) => boolean;
  /** Books a star and moves on; the page may keep showing the solved question. */
  solveQuestion: (id: string) => void;
  skipCurrent: () => void;
  /** Ends a finished round and adds a sticker to the album. */
  collectSticker: () => Pic | null;
  changeSettings: (patch: Partial<Settings>) => void;
  /** null: back to the built-in catalog. False if the browser refuses to store it. */
  replaceCatalog: (catalog: Catalog | null) => boolean;
  resetProgress: () => void;
  sound: (sound: Sound) => void;
}

const StateContext = createContext<Store | null>(null);

function load(): State {
  const own = loadCatalog();
  const catalog = own ?? BUILT_IN;
  return {
    catalog, ownCatalog: own !== null, settings: loadSettings(), round: loadRound(catalog.questions), progress: loadProgress(),
  };
}

export function StateProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(load);
  const latest = useRef(state);

  const actions = useMemo(() => {
    const commit = (patch: Partial<State>) => {
      latest.current = { ...latest.current, ...patch };
      if (patch.settings) saveSettings(patch.settings);
      if (patch.progress) saveProgress(patch.progress);
      if (patch.round !== undefined) saveRound(patch.round);
      setState(latest.current);
    };
    /** Changed rules apply at once; only a sticker that is waiting is kept. */
    const unfinishedRoundEnds = () => {
      const { round } = latest.current;
      return round && isFinished(round) ? round : null;
    };

    return {
      startRound(only: QuestionType | null) {
        const { catalog, settings, progress } = latest.current;
        const round = createRound(catalog.questions, { ...settings, only, solved: progress.solved, seed: randomSeed() });
        if (round.ids.length === 0) return false;
        commit({ round });
        return true;
      },
      solveQuestion(id: string) {
        const { round, progress } = latest.current;
        if (round?.ids[round.position] !== id) return;
        commit({
          round: { ...round, position: round.position + 1 },
          progress: { ...progress, stars: progress.stars + 1, solved: { ...progress.solved, [id]: (progress.solved[id] ?? 0) + 1 } },
        });
      },
      skipCurrent() {
        const { round, catalog, settings } = latest.current;
        if (round && !isFinished(round)) commit({ round: skipQuestion(round, catalog.questions, settings) });
      },
      collectSticker() {
        const { round, progress } = latest.current;
        if (!round || !isFinished(round)) return null;
        const sticker = nextSticker(progress.stickers, round.seed);
        commit({ round: null, progress: { ...progress, stickers: [...progress.stickers, sticker.emoji] } });
        return sticker;
      },
      changeSettings(patch: Partial<Settings>) {
        const rules = ['length', 'level', 'typeLevels', 'disabledTypes', 'disabledIds'].some((key) => key in patch);
        commit({ settings: { ...latest.current.settings, ...patch }, ...(rules && { round: unfinishedRoundEnds() }) });
      },
      replaceCatalog(own: Catalog | null) {
        const stored = saveCatalog(own);
        commit({ catalog: own ?? BUILT_IN, ownCatalog: own !== null, round: null });
        return stored;
      },
      resetProgress() {
        commit({ progress: emptyProgress(), round: null });
      },
      sound(sound: Sound) {
        if (latest.current.settings.sound) play(sound);
      },
    };
  }, []);

  const store = useMemo<Store>(() => ({ ...state, ...actions }), [state, actions]);
  return <StateContext.Provider value={store}>{children}</StateContext.Provider>;
}

export function useStore(): Store {
  const store = useContext(StateContext);
  if (!store) throw new Error('useStore used outside of StateProvider');
  return store;
}
