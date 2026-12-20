import { describe, expect, it } from 'vitest';
import { claimOffers, claimsOfCard, lastAnnouncement } from '../../src/domain/claim-outcomes';
import type { ClaimView } from '../../src/lib/protocol/ClaimView';
import { CARD_A_ROWS, ownCard, playerView } from '../support/player-view';

function claim(
  id: number,
  card: number,
  player: number,
  figure: ClaimView['figure'],
  status: ClaimView['status'],
  correct = true,
): ClaimView {
  return { id, card, player, figure, position: 10 + id, status, correct, marks: [] };
}

describe('claim outcomes', () => {
  it('lists the player own claims on a card', () => {
    const view = playerView({
      game: { claims: [claim(1, 21, 3, 'line', 'rejected'), claim(2, 21, 3, 'line', 'pending'), claim(3, 30, 2, 'line', 'won')] },
    });
    expect(claimsOfCard(view, 21)).toEqual([
      { id: 1, figure: 'line', status: 'rejected' },
      { id: 2, figure: 'line', status: 'pending' },
    ]);
    expect(claimsOfCard(view, 30)).toEqual([]);
  });

  it('shows an incorrect claim discarded by a resolution as not correct', () => {
    const view = playerView({
      game: { claims: [claim(1, 21, 3, 'line', 'discarded', false), claim(2, 21, 3, 'line', 'discarded')] },
    });
    expect(claimsOfCard(view, 21).map((outcome) => outcome.status)).toEqual(['rejected', 'discarded']);
  });

  it('offers the line when the marks complete a row, right or wrong', () => {
    const marked = playerView({
      game: { phase: 'drawing', drawn: [] },
      ownCards: [ownCard(21, CARD_A_ROWS, { marks: CARD_A_ROWS[0]!.filter((n): n is number => n !== null) })],
    });
    expect(claimOffers(marked)).toEqual([{ card: 21, figure: 'line' }]);
  });

  it('offers nothing while the card already waits for the host', () => {
    const waiting = playerView({
      game: { phase: 'drawing', claims: [claim(1, 21, 3, 'line', 'pending', false)] },
      ownCards: [ownCard(21, CARD_A_ROWS, { marks: CARD_A_ROWS[0]!.filter((n): n is number => n !== null) })],
    });
    expect(claimOffers(waiting)).toEqual([]);
  });

  it('offers only the line for a full card while the line is open, and bingo afterwards', () => {
    const all = CARD_A_ROWS.flat().filter((n): n is number => n !== null);
    const full = (lineOpen: boolean) =>
      playerView({ game: { phase: 'drawing', lineOpen }, ownCards: [ownCard(21, CARD_A_ROWS, { marks: all })] });
    expect(claimOffers(full(true))).toEqual([{ card: 21, figure: 'line' }]);
    expect(claimOffers(full(false))).toEqual([{ card: 21, figure: 'bingo' }]);
  });

  it('offers no bingo when one marked row is still missing', () => {
    const rows = CARD_A_ROWS.slice(0, 2).flat().filter((n): n is number => n !== null);
    const view = playerView({ game: { phase: 'drawing', lineOpen: false }, ownCards: [ownCard(21, CARD_A_ROWS, { marks: rows })] });
    expect(claimOffers(view)).toEqual([]);
  });

  it('announces nothing before a figure is resolved', () => {
    expect(lastAnnouncement(playerView({ game: { claims: [claim(1, 21, 3, 'line', 'pending')] } }))).toBeNull();
  });

  it('announces the player own line', () => {
    const announcement = lastAnnouncement(playerView({ game: { claims: [claim(1, 21, 3, 'line', 'won')] } }));
    expect(announcement).toMatchObject({ figure: 'line', won: true });
  });

  it('announces the bingo winners over the line', () => {
    const view = playerView({
      game: {
        claims: [
          claim(1, 21, 3, 'line', 'won'),
          claim(2, 30, 2, 'bingo', 'won'),
          claim(3, 31, 2, 'bingo', 'won'),
          claim(4, 22, 3, 'bingo', 'discarded'),
        ],
      },
    });
    const announcement = lastAnnouncement(view);
    expect(announcement?.figure).toBe('bingo');
    expect(announcement?.won).toBe(false);
    expect(announcement?.winners.map((winner) => winner.card)).toEqual([30, 31]);
  });
});
