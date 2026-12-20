import { describe, expect, it } from 'vitest';
import {
  allowedPlayerActions,
  isTakingPart,
  owedCents,
  quickPickMax,
  type PlayerAction,
} from '../../src/domain/player-controls';
import { CARMEN } from '../support/host-view';
import { ANA, CARD_A_ROWS, freeCard, ownCard, playerView } from '../support/player-view';

const PAID_ANA = { ...ANA, paid: true };
const FREE = Array.from({ length: 30 }, (_, index) => freeCard(100 + index, CARD_A_ROWS));

function allowed(view = playerView()): PlayerAction[] {
  return [...allowedPlayerActions(view)].sort();
}

describe('allowed player actions', () => {
  it('offers cards, resting, renaming, card style and leaving during card selection', () => {
    expect(allowed(playerView({ public: { availableCards: FREE } }))).toEqual(
      ['changeCardStyle', 'leaveSession', 'quickPick', 'release', 'rename', 'reserve', 'rest'].sort(),
    );
  });

  it('does not offer more cards without free cards', () => {
    expect(allowed()).toEqual(['changeCardStyle', 'leaveSession', 'release', 'rename', 'rest'].sort());
  });

  it('does not offer card changes or resting once paid', () => {
    const view = playerView({ public: { availableCards: FREE, players: [PAID_ANA, CARMEN] } });
    expect(allowed(view)).toEqual(['changeCardStyle', 'leaveSession', 'rename'].sort());
  });

  it('does not offer more cards at the limit of 24', () => {
    const ownCards = Array.from({ length: 24 }, (_, index) => ownCard(index + 1, CARD_A_ROWS));
    const view = playerView({ ownCards, public: { availableCards: FREE } });
    expect(allowed(view)).not.toContain('reserve');
    expect(quickPickMax(view)).toBe(0);
  });

  it('offers marking and only the line claim while the line is open', () => {
    expect(allowed(playerView({ game: { phase: 'drawing', drawn: [2] }, public: { players: [PAID_ANA] } }))).toEqual(
      ['claimLine', 'mark'].sort(),
    );
  });

  it('keeps marking and claiming while paused, without a resolved line', () => {
    expect(allowed(playerView({ game: { phase: 'paused', lineOpen: false }, public: { players: [PAID_ANA] } }))).toEqual(
      ['claimBingo', 'mark'].sort(),
    );
  });

  it('offers no play to an unpaid player or one without cards', () => {
    expect(allowed(playerView({ game: { phase: 'drawing' } }))).toEqual([]);
    expect(allowed(playerView({ game: { phase: 'drawing' }, public: { players: [PAID_ANA] }, ownCards: [] }))).toEqual([]);
  });

  it('offers no play when every card is on paper', () => {
    const view = playerView({
      game: { phase: 'drawing' },
      public: { players: [PAID_ANA] },
      ownCards: [ownCard(21, CARD_A_ROWS, { onPaper: true })],
    });
    expect(allowed(view)).toEqual([]);
  });

  it('offers leaving, renaming and card style when the game is finished', () => {
    expect(allowed(playerView({ game: { phase: 'finished' } }))).toEqual(['changeCardStyle', 'leaveSession', 'rename']);
  });

  it('offers nothing in a closed session or without a player', () => {
    expect(allowed(playerView({ public: { closed: true } }))).toEqual([]);
    expect(allowed(playerView({ me: null }))).toEqual([]);
  });
});

describe('player amounts', () => {
  it('limits quick pick by the free cards and by the cards held', () => {
    expect(quickPickMax(playerView({ public: { availableCards: FREE.slice(0, 5) } }))).toBe(5);
    expect(quickPickMax(playerView({ public: { availableCards: FREE } }))).toBe(22);
  });

  it('owes the price of each card, and nothing while resting', () => {
    expect(owedCents(playerView())).toBe(200);
    expect(owedCents(playerView({ public: { players: [{ ...ANA, resting: true }] } }))).toBe(0);
  });

  it('takes part once paid and with cards', () => {
    expect(isTakingPart(playerView({ public: { players: [PAID_ANA] } }))).toBe(true);
    expect(isTakingPart(playerView())).toBe(false);
    expect(isTakingPart(playerView({ public: { players: [PAID_ANA] }, ownCards: [] }))).toBe(false);
  });
});
