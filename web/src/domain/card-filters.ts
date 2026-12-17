import type { CardView } from '../lib/protocol/CardView';

export type NumberPattern = 'even' | 'odd' | { readonly digits: ReadonlySet<number> };

export interface CardFilters {
  readonly favourites: ReadonlySet<number>;
  readonly pattern: NumberPattern | null;
  readonly series: number | null;
}

export interface BrowsedCard {
  readonly card: CardView;
  readonly favourites: number;
  readonly pattern: number;
}

export const NO_FILTERS: CardFilters = { favourites: new Set(), pattern: null, series: null };

export function numbersOf(card: Pick<CardView, 'layout'>): number[] {
  return card.layout.flat().filter((number): number is number => number !== null);
}

export function matchesPattern(number: number, pattern: NumberPattern): boolean {
  if (pattern === 'even') return number % 2 === 0;
  if (pattern === 'odd') return number % 2 === 1;
  return pattern.digits.has(number % 10);
}

export function hasFilters(filters: CardFilters): boolean {
  return filters.favourites.size > 0 || filters.pattern !== null || filters.series !== null;
}

export function browseCards(cards: readonly CardView[], filters: CardFilters): BrowsedCard[] {
  const { favourites, pattern, series } = filters;
  return cards
    .filter((card) => series === null || card.series === series)
    .map((card) => {
      const numbers = numbersOf(card);
      return {
        card,
        favourites: numbers.filter((number) => favourites.has(number)).length,
        pattern: pattern ? numbers.filter((number) => matchesPattern(number, pattern)).length : 0,
      };
    })
    .filter((entry) => favourites.size === 0 || entry.favourites > 0)
    .sort((a, b) => b.favourites - a.favourites || b.pattern - a.pattern || a.card.id - b.card.id);
}

export function seriesOf(cards: readonly CardView[]): number[] {
  return [...new Set(cards.map((card) => card.series).filter((series): series is number => series !== null))].sort(
    (a, b) => a - b,
  );
}
