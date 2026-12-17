import { describe, expect, it } from 'vitest';
import { claimsOfCard, lastAnnouncement } from '../../src/domain/claim-outcomes';
import type { ClaimView } from '../../src/lib/protocol/ClaimView';
import { playerView } from '../support/player-view';

function claim(id: number, card: number, player: number, figure: ClaimView['figure'], status: ClaimView['status']): ClaimView {
  return { id, card, player, figure, position: 10 + id, status };
}

describe('claim outcomes', () => {
  it('lists the player own claims on a card', () => {
    const view = playerView({
      game: { claims: [claim(1, 21, 3, 'line', 'rejected'), claim(2, 21, 3, 'line', 'pending'), claim(3, 30, 2, 'line', 'won')] },
    });
    expect(claimsOfCard(view, 21)).toEqual([
      { figure: 'line', status: 'rejected' },
      { figure: 'line', status: 'pending' },
    ]);
    expect(claimsOfCard(view, 30)).toEqual([]);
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
