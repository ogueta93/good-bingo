import { describe, expect, it } from 'vitest';
import { pendingClaimants, standings, winningCardsByFigure } from '../../src/domain/display';
import type { CardView } from '../../src/lib/protocol/CardView';
import type { ClaimView } from '../../src/lib/protocol/ClaimView';
import { DIGITAL_ROWS, PAPER_ROWS, hostView, layoutOf, player } from '../support/host-view';

const ANA = player(1, 'Ana', { progress: { line: 40, bingo: 20 } });
const LEO = player(2, 'Leo', { progress: { line: 60, bingo: 10 } });
const MIA = player(3, 'Mia', { progress: { line: 40, bingo: 30 } });

function claim(id: number, playerId: number, card: number, figure: ClaimView['figure'], status: ClaimView['status']): ClaimView {
  return { id, card, player: playerId, figure, position: 10, status, correct: true };
}

function card(id: number, rows = DIGITAL_ROWS): CardView {
  return { id, series: 1, layout: layoutOf(rows) };
}

describe('standings', () => {
  it('follows the line while it is open, highest first, then bingo progress and name', () => {
    const view = hostView({ public: { players: [ANA, LEO, MIA] } });

    expect(standings(view)).toEqual({
      figure: 'line',
      rows: [
        { player: 2, nickname: 'Leo', percent: 60 },
        { player: 3, nickname: 'Mia', percent: 40 },
        { player: 1, nickname: 'Ana', percent: 40 },
      ],
    });
  });

  it('follows bingo once the line is resolved', () => {
    const view = hostView({ game: { lineOpen: false }, public: { players: [ANA, LEO, MIA] } });

    expect(standings(view).figure).toBe('bingo');
    expect(standings(view).rows.map((row) => row.nickname)).toEqual(['Mia', 'Ana', 'Leo']);
  });

  it('leaves out resting players and players without cards, rounds and cuts to the limit', () => {
    const players = [
      player(1, 'Ana', { progress: { line: 33.4, bingo: 0 } }),
      player(2, 'Leo', { resting: true, progress: { line: 90, bingo: 0 } }),
      player(3, 'Mia', { cards: 0, progress: { line: 80, bingo: 0 } }),
      player(4, 'Eva', { progress: { line: 50, bingo: 0 } }),
      player(5, 'Teo', { progress: { line: 10, bingo: 0 } }),
    ];
    const view = hostView({ public: { players } });

    expect(standings(view, 2).rows).toEqual([
      { player: 4, nickname: 'Eva', percent: 50 },
      { player: 1, nickname: 'Ana', percent: 33 },
    ]);
  });

  it('does not reorder the players of the view', () => {
    const players = [ANA, LEO, MIA];
    standings(hostView({ public: { players } }));
    expect(players.map((entry) => entry.nickname)).toEqual(['Ana', 'Leo', 'Mia']);
  });
});

describe('pendingClaimants', () => {
  it('names the players whose claims wait for the host', () => {
    const view = hostView({
      public: { players: [ANA, LEO] },
      game: { claims: [claim(1, 1, 11, 'line', 'pending'), claim(2, 2, 12, 'line', 'rejected')] },
    });

    expect(pendingClaimants(view).map(({ claim: entry, nickname }) => [entry.id, nickname])).toEqual([[1, 'Ana']]);
  });
});

describe('winningCardsByFigure', () => {
  it('lists the won claims with their card layouts, line first', () => {
    const view = hostView({
      public: { players: [ANA, LEO] },
      game: {
        claims: [claim(2, 2, 12, 'bingo', 'won'), claim(1, 1, 11, 'line', 'won'), claim(3, 2, 13, 'line', 'rejected')],
        winningCards: [card(11), card(12, PAPER_ROWS)],
      },
    });

    expect(winningCardsByFigure(view)).toEqual([
      { figure: 'line', cards: [{ card: card(11), player: 1, nickname: 'Ana' }] },
      { figure: 'bingo', cards: [{ card: card(12, PAPER_ROWS), player: 2, nickname: 'Leo' }] },
    ]);
  });

  it('follows the settlement once there is one, including corrected winners', () => {
    const view = hostView({
      public: { players: [ANA, LEO] },
      game: {
        phase: 'finished',
        claims: [claim(1, 1, 11, 'line', 'won')],
        settlement: {
          poolCents: 1000,
          hostShareCents: 100,
          payouts: [
            { card: 11, player: 1, figure: 'line', amountCents: 200 },
            { card: 12, player: 2, figure: 'line', amountCents: 0 },
            { card: 12, player: 2, figure: 'bingo', amountCents: 700 },
          ],
        },
        winningCards: [card(11), card(12)],
      },
    });

    expect(winningCardsByFigure(view).map(({ figure, cards }) => [figure, cards.map((entry) => entry.card.id)])).toEqual([
      ['line', [11, 12]],
      ['bingo', [12]],
    ]);
  });

  it('is empty while nothing has been won', () => {
    expect(winningCardsByFigure(hostView())).toEqual([]);
  });
});
