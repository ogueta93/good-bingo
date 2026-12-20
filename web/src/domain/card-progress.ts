import type { Figure } from '../lib/protocol/Figure';
import type { OwnCardView } from '../lib/protocol/OwnCardView';
import type { SessionView } from '../lib/protocol/SessionView';

type ProgressCard = Pick<OwnCardView, 'id' | 'layout' | 'marks'>;

export function progressFigure(view: SessionView): Figure {
  return view.public.game.lineOpen ? 'line' : 'bingo';
}

export function toGo(card: { readonly layout: OwnCardView['layout']; readonly marks: readonly number[] }, figure: Figure): number {
  const marked = new Set(card.marks);
  const missing = (numbers: readonly (number | null)[]) =>
    numbers.filter((number) => number !== null && !marked.has(number)).length;
  return figure === 'line' ? Math.min(...card.layout.map(missing)) : missing(card.layout.flat());
}

export function rankByProgress<T extends ProgressCard>(cards: readonly T[], figure: Figure): T[] {
  return cards
    .map((card) => ({ card, missing: toGo(card, figure) }))
    .sort((a, b) => a.missing - b.missing || a.card.id - b.card.id)
    .map(({ card }) => card);
}
