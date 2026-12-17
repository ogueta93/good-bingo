import { describe, expect, it } from 'vitest';
import { browseCards, hasFilters, matchesPattern, NO_FILTERS, seriesOf } from '../../src/domain/card-filters';
import { CARD_A_ROWS, CARD_B_ROWS, freeCard } from '../support/player-view';

const EVENS = freeCard(1, CARD_A_ROWS, 1);
const ODDS = freeCard(2, CARD_B_ROWS, 2);
const TWIN = freeCard(3, CARD_A_ROWS, 2);
const CARDS = [TWIN, ODDS, EVENS];

const ids = (filters: Parameters<typeof browseCards>[1]) => browseCards(CARDS, filters).map((entry) => entry.card.id);

describe('card filters', () => {
  it('lists every card by number without filters', () => {
    expect(ids(NO_FILTERS)).toEqual([1, 2, 3]);
    expect(hasFilters(NO_FILTERS)).toBe(false);
  });

  it('keeps only cards with a favourite, most favourites first', () => {
    const result = browseCards(CARDS, { ...NO_FILTERS, favourites: new Set([23, 36, 77, 2]) });
    expect(result.map((entry) => [entry.card.id, entry.favourites])).toEqual([
      [2, 3],
      [1, 2],
      [3, 2],
    ]);
    expect(ids({ ...NO_FILTERS, favourites: new Set([1]) })).toEqual([]);
  });

  it('orders by even, odd or last digits without excluding cards', () => {
    expect(ids({ ...NO_FILTERS, pattern: 'even' })).toEqual([1, 3, 2]);
    expect(ids({ ...NO_FILTERS, pattern: 'odd' })).toEqual([2, 1, 3]);
    expect(ids({ ...NO_FILTERS, pattern: { digits: new Set([0]) } })).toEqual([2, 1, 3]);
  });

  it('breaks favourite ties with the pattern, then the card number', () => {
    const result = ids({ favourites: new Set([23]), pattern: 'odd', series: null });
    expect(result).toEqual([2, 1, 3]);
  });

  it('filters by series', () => {
    expect(ids({ ...NO_FILTERS, series: 2 })).toEqual([2, 3]);
    expect(hasFilters({ ...NO_FILTERS, series: 2 })).toBe(true);
  });

  it('matches number patterns', () => {
    expect(matchesPattern(42, 'even')).toBe(true);
    expect(matchesPattern(42, 'odd')).toBe(false);
    expect(matchesPattern(47, { digits: new Set([7]) })).toBe(true);
  });

  it('lists the series in order, without empty ones', () => {
    expect(seriesOf([...CARDS, freeCard(9, CARD_A_ROWS, null)])).toEqual([1, 2]);
  });
});
