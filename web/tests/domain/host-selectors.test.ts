import { describe, expect, it } from 'vitest';
import { isBingoComplete, isFigureComplete, isLineComplete } from '../../src/domain/figures';
import {
  amountOwedCents,
  cardsInGame,
  heldCardsOf,
  pendingClaims,
  playersByCloseness,
} from '../../src/domain/host-selectors';
import { CARMEN, DIEGO, PAPER_ROWS, held, hostView, layoutOf, player } from '../support/host-view';

const paper = layoutOf(PAPER_ROWS);
const FIRST_ROW = [3, 25, 41, 60, 88];
const ALL_PAPER_NUMBERS = PAPER_ROWS.flat() as number[];

describe('figures against drawn balls', () => {
  it('completes a line when every number of one row is drawn', () => {
    expect(isLineComplete(paper, FIRST_ROW)).toBe(true);
    expect(isLineComplete(paper, FIRST_ROW.slice(1))).toBe(false);
    expect(isFigureComplete('line', paper, [...FIRST_ROW, 90])).toBe(true);
  });

  it('completes a bingo only with all 15 numbers drawn', () => {
    expect(isBingoComplete(paper, ALL_PAPER_NUMBERS)).toBe(true);
    expect(isBingoComplete(paper, ALL_PAPER_NUMBERS.slice(1))).toBe(false);
    expect(isFigureComplete('bingo', paper, FIRST_ROW)).toBe(false);
  });
});

describe('host selectors', () => {
  it('lists the cards of one player', () => {
    expect(heldCardsOf(hostView(), CARMEN.id).map((held) => held.card.id)).toEqual([61]);
  });

  it('leaves resting players out of the game and keeps late paper cards in it', () => {
    const view = hostView({
      game: { phase: 'finished' },
      public: { players: [DIEGO, { ...CARMEN, resting: true }, player(3, 'Eva')] },
      host: {
        heldCards: [...hostView().host!.heldCards, held(3, 70, PAPER_ROWS, true)],
      },
    });
    expect(cardsInGame(view).map((held) => held.card.id)).toEqual([11, 70]);
  });

  it('lists pending claims, optionally of one figure', () => {
    const view = hostView({
      game: {
        phase: 'paused',
        claims: [
          { id: 1, card: 11, player: 1, figure: 'line', position: 9, status: 'pending', correct: true },
          { id: 2, card: 61, player: 2, figure: 'bingo', position: 9, status: 'pending', correct: true },
          { id: 3, card: 61, player: 2, figure: 'line', position: 8, status: 'rejected', correct: false },
        ],
      },
    });
    expect(pendingClaims(view).map((claim) => claim.id)).toEqual([1, 2]);
    expect(pendingClaims(view, 'line').map((claim) => claim.id)).toEqual([1]);
  });

  it('owes the price of every card unless the player rests', () => {
    const view = hostView({ public: { config: { priceCents: 150, linePercentage: 20, bingoPercentage: 70 } } });
    expect(amountOwedCents(view, { ...DIEGO, cards: 3 })).toBe(450);
    expect(amountOwedCents(view, { ...DIEGO, cards: 3, resting: true })).toBe(0);
  });

  it('orders players from the closest to winning', () => {
    const view = hostView({
      public: {
        players: [
          player(1, 'Diego', { progress: { line: 80, bingo: 40 } }),
          player(2, 'Carmen', { progress: { line: 100, bingo: 60 } }),
          player(3, 'Alejandro', { progress: { line: 100, bingo: 40 } }),
          player(4, 'Eva', { progress: { line: 100, bingo: 60 }, resting: true }),
          player(5, 'Luis', { cards: 0 }),
        ],
        probabilities: { line: null, bingo: [{ player: 2, percent: 30 }] },
      },
    });
    const ranked = playersByCloseness(view);
    expect(ranked.map((entry) => entry.player.nickname)).toEqual(['Carmen', 'Alejandro', 'Diego']);
    expect(ranked[0]).toMatchObject({ bingoPercent: 30, linePercent: null });
  });
});
