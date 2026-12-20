import type { SessionView } from '../lib/protocol/SessionView';
import { cardsUnderReview } from './claim-outcomes';
import { numbersOf } from './card-filters';
import { digitalCards } from './player-controls';

export interface MarkingPlan {
  readonly kind: 'mark' | 'unmark';
  readonly number: number;
  readonly cards: readonly number[];
}

export function markingPlan(view: SessionView, card: number, number: number): MarkingPlan {
  const locked = cardsUnderReview(view);
  const withNumber = digitalCards(view).filter((own) => !locked.has(own.id) && numbersOf(own).includes(number));
  const tapped = withNumber.find((own) => own.id === card);
  const unmarking = Boolean(tapped?.marks.includes(number));
  const cards = withNumber
    .filter((own) => own.marks.includes(number) === unmarking)
    .map((own) => own.id);
  return { kind: unmarking ? 'unmark' : 'mark', number, cards };
}
