import { describe, expect, it } from 'vitest';
import { markingPlan } from '../../src/domain/marking';
import { CARD_A_ROWS, CARD_B_ROWS, ownCard, playerView } from '../support/player-view';

const DRAWN = { game: { phase: 'drawing' as const, drawn: [23, 2, 4] } };

describe('marking plans', () => {
  it('marks a shared number on every card that has it', () => {
    expect(markingPlan(playerView(DRAWN), 21, 23)).toEqual({ kind: 'mark', number: 23, cards: [21, 22] });
  });

  it('marks a number only on the cards that have it', () => {
    expect(markingPlan(playerView(DRAWN), 21, 2)).toEqual({ kind: 'mark', number: 2, cards: [21] });
  });

  it('unmarks a marked number on every card where it is marked', () => {
    const view = playerView({
      ...DRAWN,
      ownCards: [ownCard(21, CARD_A_ROWS, { marks: [23] }), ownCard(22, CARD_B_ROWS, { marks: [23] })],
    });
    expect(markingPlan(view, 22, 23)).toEqual({ kind: 'unmark', number: 23, cards: [21, 22] });
  });

  it('completes the mark on cards where the number is still unmarked', () => {
    const view = playerView({
      ...DRAWN,
      ownCards: [ownCard(21, CARD_A_ROWS, { marks: [23] }), ownCard(22, CARD_B_ROWS)],
    });
    expect(markingPlan(view, 22, 23)).toEqual({ kind: 'mark', number: 23, cards: [22] });
  });

  it('marks a number that has not been drawn', () => {
    expect(markingPlan(playerView(DRAWN), 21, 45)).toEqual({ kind: 'mark', number: 45, cards: [21] });
  });

  it('leaves paper cards out', () => {
    const view = playerView({
      ...DRAWN,
      ownCards: [ownCard(21, CARD_A_ROWS), ownCard(22, CARD_B_ROWS, { onPaper: true })],
    });
    expect(markingPlan(view, 21, 23)).toEqual({ kind: 'mark', number: 23, cards: [21] });
  });
});
