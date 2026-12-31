/** Maps every question type to its view. A missing type is a type error. */
import type { ComponentType } from 'react';

import type { QuestionOf, QuestionType } from '../../core/types.ts';
import type { KindProps } from './contract.ts';

import AddView from './AddView.tsx';
import ClockView from './ClockView.tsx';
import CompareView from './CompareView.tsx';
import DifferencesView from './DifferencesView.tsx';
import DotsView from './DotsView.tsx';
import FindAllView from './FindAllView.tsx';
import JigsawView from './JigsawView.tsx';
import LettersView from './LettersView.tsx';
import MazeView from './MazeView.tsx';
import MemoryView from './MemoryView.tsx';
import NoiseView from './NoiseView.tsx';
import NumberView from './NumberView.tsx';
import OddOneView from './OddOneView.tsx';
import OrderView from './OrderView.tsx';
import PatternView from './PatternView.tsx';
import RhymeView from './RhymeView.tsx';
import ShadowView from './ShadowView.tsx';
import SlideView from './SlideView.tsx';
import SortView from './SortView.tsx';
import TangleView from './TangleView.tsx';
import TraceView from './TraceView.tsx';
import YesNoView from './YesNoView.tsx';

type Registry = { [T in QuestionType]: ComponentType<KindProps<QuestionOf<T>>> };

const VIEWS: Registry = {
  number: NumberView,
  add: AddView,
  compare: CompareView,
  pattern: PatternView,
  oddone: OddOneView,
  rhyme: RhymeView,
  noise: NoiseView,
  findall: FindAllView,
  yesno: YesNoView,
  memory: MemoryView,
  letters: LettersView,
  shadow: ShadowView,
  sort: SortView,
  order: OrderView,
  jigsaw: JigsawView,
  slide: SlideView,
  clock: ClockView,
  differences: DifferencesView,
  maze: MazeView,
  tangle: TangleView,
  dots: DotsView,
  trace: TraceView,
};

export default function QuestionView(props: KindProps) {
  // The registry guarantees that view and question belong together.
  const View = VIEWS[props.question.type] as ComponentType<KindProps>;
  return <View key={`${props.question.id}-${props.seed}`} {...props} />;
}
