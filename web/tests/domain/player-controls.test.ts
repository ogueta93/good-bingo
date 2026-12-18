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

const FREE = Array.from({ length: 30 }, (_, index) => freeCard(100 + index, CARD_A_ROWS));

function allowed(view = playerView()): PlayerAction[] {
  return [...allowedPlayerActions(view)].sort();
}

describe('allowed player actions', () => {
  it('offers cards, resting and leaving during card selection', () => {
    expect(allowed(playerView({ public: { availableCards: FREE } }))).toEqual(
      ['leaveSession', 'quickPick', 'release', 'rename', 'reserve', 'rest'].sort(),
    );
  });

  it('does not offer more cards without free cards', () => {
    expect(allowed()).toEqual(['leaveSession', 'release', 'rename', 'rest'].sort());
  });

  it('does not offer more cards at the limit of 24', () => {
    const ownCards = Array.from({ length: 24 }, (_, index) => ownCard(index + 1, CARD_A_ROWS));
    const view = playerView({ ownCards, public: { availableCards: FREE } });
    expect(allowed(view)).not.toContain('reserve');
    expect(quickPickMax(view)).toBe(0);
  });

  it('offers marking and only the line claim while the line is open', () => {
    expect(allowed(playerView({ game: { phase: 'drawing', drawn: [2] } }))).toEqual(
      ['claimLine', 'mark', 'rename'].sort(),
    );
  });

  it('keeps marking and claiming while paused, without a resolved line', () => {
    expect(allowed(playerView({ game: { phase: 'paused', lineOpen: false } }))).toEqual(
      ['claimBingo', 'mark', 'rename'].sort(),
    );
  });

  it('offers no play to a resting player or one without cards', () => {
    const resting = playerView({ game: { phase: 'drawing' }, public: { players: [{ ...ANA, resting: true }, CARMEN] } });
    expect(allowed(resting)).toEqual(['rename']);
    expect(allowed(playerView({ game: { phase: 'drawing' }, ownCards: [] }))).toEqual(['rename']);
  });

  it('offers no play when every card is on paper', () => {
    const view = playerView({ game: { phase: 'drawing' }, ownCards: [ownCard(21, CARD_A_ROWS, { onPaper: true })] });
    expect(allowed(view)).toEqual(['rename']);
  });

  it('offers leaving when the game is finished', () => {
    expect(allowed(playerView({ game: { phase: 'finished' } }))).toEqual(['leaveSession', 'rename']);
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

  it('takes part with cards and without resting', () => {
    expect(isTakingPart(playerView())).toBe(true);
    expect(isTakingPart(playerView({ ownCards: [] }))).toBe(false);
    expect(isTakingPart(playerView({ public: { players: [{ ...ANA, resting: true }] } }))).toBe(false);
  });
});
