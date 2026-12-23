import { describe, expect, it } from 'vitest';
import { isBingoComplete, isFigureComplete, isLineComplete } from '../../src/domain/figures';
import {
  amountOwedCents,
  cardsInGame,
  claimCandidates,
  connectedFirst,
  figuresAwaitingResolution,
  hasClaimsToReview,
  heldCardsOf,
  paidPlayers,
  pendingClaims,
  randomCardsMax,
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

  it('keeps in the game only the cards of paid players', () => {
    const view = hostView({
      game: { phase: 'finished' },
      public: { players: [{ ...DIEGO, paid: true }, CARMEN, player(3, 'Eva', { paid: true })] },
      host: {
        heldCards: [...hostView().host!.heldCards, held(3, 70, PAPER_ROWS, true)],
      },
    });
    expect(cardsInGame(view).map((held) => held.card.id)).toEqual([11, 70]);
    expect(paidPlayers(view).map((entry) => entry.nickname)).toEqual(['Diego', 'Eva']);
  });

  it('lists pending claims, optionally of one figure', () => {
    const view = hostView({
      game: {
        phase: 'paused',
        claims: [
          { id: 1, card: 11, player: 1, figure: 'line', position: 9, status: 'pending', correct: true, marks: [] },
          { id: 2, card: 61, player: 2, figure: 'bingo', position: 9, status: 'pending', correct: true, marks: [] },
          { id: 3, card: 61, player: 2, figure: 'line', position: 8, status: 'rejected', correct: false, marks: [] },
        ],
      },
    });
    expect(pendingClaims(view).map((claim) => claim.id)).toEqual([1, 2]);
    expect(pendingClaims(view, 'line').map((claim) => claim.id)).toEqual([1]);
  });

  it('owes the price of every card unless the player rests', () => {
    const view = hostView({ public: { config: { priceCents: 150, linePercentage: 20, bingoPercentage: 70, currency: 'eur', rounding: false } } });
    expect(amountOwedCents(view, { ...DIEGO, cards: 3 })).toBe(450);
    expect(amountOwedCents(view, { ...DIEGO, cards: 3, resting: true })).toBe(0);
  });

  it('offers random cards up to the player limit and the free cards', () => {
    const free = Array.from({ length: 4 }, (_, index) => ({ id: 100 + index, series: 1, layout: paper }));
    const view = hostView({ public: { availableCards: free } });
    expect(randomCardsMax(view, { ...DIEGO, cards: 0 })).toBe(4);
    expect(randomCardsMax(hostView(), { ...DIEGO, cards: 0 })).toBe(0);
  });

  it('lists connected players first, keeping their order', () => {
    const players = [CARMEN, DIEGO, player(3, 'Eva', { connected: false }), player(4, 'Leo')];
    expect(connectedFirst(players).map((entry) => entry.nickname)).toEqual(['Diego', 'Leo', 'Carmen', 'Eva']);
  });
});

describe('unclaimed complete cards', () => {
  const BOTH_PAID = [{ ...DIEGO, paid: true }, { ...CARMEN, paid: true }];

  function drawingView(drawn: number[], changes: { lineOpen?: boolean; claims?: ReturnType<typeof hostView>['public']['game']['claims'] } = {}) {
    return hostView({ game: { phase: 'drawing', drawn, ...changes }, public: { players: BOTH_PAID } });
  }

  it('finds paid cards that complete the open figure', () => {
    const view = drawingView(FIRST_ROW);

    expect(claimCandidates(view)).toEqual([{ card: 61, player: 2, figure: 'line' }]);
    expect(hasClaimsToReview(view)).toBe(true);
    expect(figuresAwaitingResolution(view)).toEqual(['line']);
  });

  it('ignores the cards of players who have not paid', () => {
    const view = hostView({ game: { phase: 'drawing', drawn: FIRST_ROW }, public: { players: [DIEGO, CARMEN] } });

    expect(claimCandidates(view)).toEqual([]);
    expect(hasClaimsToReview(view)).toBe(false);
  });

  it('looks for bingo once the line is won', () => {
    expect(claimCandidates(drawingView(FIRST_ROW, { lineOpen: false }))).toEqual([]);
    expect(claimCandidates(drawingView(ALL_PAPER_NUMBERS, { lineOpen: false }))).toEqual([
      { card: 61, player: 2, figure: 'bingo' },
    ]);
  });

  it('leaves out cards whose claim is already waiting', () => {
    const view = drawingView(FIRST_ROW, {
      claims: [{ id: 1, card: 61, player: 2, figure: 'line', position: 5, status: 'pending', correct: true, marks: [] }],
    });

    expect(claimCandidates(view)).toEqual([]);
    expect(hasClaimsToReview(view)).toBe(true);
  });

  it('lists nothing outside the drawing', () => {
    const view = hostView({ game: { phase: 'finished', drawn: FIRST_ROW }, public: { players: BOTH_PAID } });

    expect(claimCandidates(view)).toEqual([]);
  });

  it('keeps listing candidates while paused', () => {
    const view = hostView({ game: { phase: 'paused', drawn: FIRST_ROW }, public: { players: BOTH_PAID } });

    expect(claimCandidates(view)).toHaveLength(1);
  });
});
