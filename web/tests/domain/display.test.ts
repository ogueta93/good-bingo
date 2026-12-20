import { describe, expect, it } from 'vitest';
import {
  cardPrizeCents,
  chanceLabel,
  isPaidPerCard,
  pendingClaimants,
  standings,
  winnerPrizes,
  winningCardsByFigure,
} from '../../src/domain/display';
import type { CardView } from '../../src/lib/protocol/CardView';
import type { ClaimView } from '../../src/lib/protocol/ClaimView';
import { DIGITAL_ROWS, PAPER_ROWS, hostView, layoutOf, player } from '../support/host-view';

const ANA = player(1, 'Ana', { paid: true, progress: { line: 40, bingo: 20 } });
const LEO = player(2, 'Leo', { paid: true, progress: { line: 60, bingo: 10 } });
const MIA = player(3, 'Mia', { paid: true, progress: { line: 40, bingo: 30 } });

function claim(id: number, playerId: number, card: number, figure: ClaimView['figure'], status: ClaimView['status']): ClaimView {
  return { id, card, player: playerId, figure, position: 10, status, correct: true, marks: [] };
}

function card(id: number, rows = DIGITAL_ROWS): CardView {
  return { id, series: 1, layout: layoutOf(rows) };
}

describe('standings', () => {
  const probabilities = {
    line: [
      { player: 1, percent: 30 },
      { player: 2, percent: 50 },
      { player: 3, percent: 30 },
    ],
    bingo: [
      { player: 1, percent: 10 },
      { player: 2, percent: 20 },
      { player: 3, percent: 70 },
    ],
  };

  it('follows the line while it is open, by chance, then progress and name', () => {
    const view = hostView({ public: { players: [ANA, LEO, MIA], probabilities } });

    expect(standings(view)).toEqual({
      figure: 'line',
      rows: [
        { player: 2, nickname: 'Leo', chance: 50 },
        { player: 3, nickname: 'Mia', chance: 30 },
        { player: 1, nickname: 'Ana', chance: 30 },
      ],
    });
  });

  it('follows bingo once the line is resolved', () => {
    const view = hostView({ game: { lineOpen: false }, public: { players: [ANA, LEO, MIA], probabilities } });

    expect(standings(view).figure).toBe('bingo');
    expect(standings(view).rows.map((row) => row.nickname)).toEqual(['Mia', 'Leo', 'Ana']);
  });

  it('orders by progress without a chance yet', () => {
    const view = hostView({ public: { players: [ANA, LEO, MIA], probabilities: null } });

    expect(standings(view).rows).toEqual([
      { player: 2, nickname: 'Leo', chance: null },
      { player: 3, nickname: 'Mia', chance: null },
      { player: 1, nickname: 'Ana', chance: null },
    ]);
  });

  it('lists only paid players with cards and cuts to the limit', () => {
    const players = [
      player(1, 'Ana', { paid: true }),
      player(2, 'Leo', { paid: false }),
      player(3, 'Mia', { paid: true, cards: 0 }),
      player(4, 'Eva', { paid: true }),
      player(5, 'Teo', { paid: true }),
    ];
    const chances = [1, 2, 3, 4, 5].map((id) => ({ player: id, percent: id * 10 }));
    const view = hostView({ public: { players, probabilities: { line: chances, bingo: chances } } });

    expect(standings(view, 2).rows).toEqual([
      { player: 5, nickname: 'Teo', chance: 50 },
      { player: 4, nickname: 'Eva', chance: 40 },
    ]);
  });

  it('does not reorder the players of the view', () => {
    const players = [ANA, LEO, MIA];
    standings(hostView({ public: { players, probabilities } }));
    expect(players.map((entry) => entry.nickname)).toEqual(['Ana', 'Leo', 'Mia']);
  });
});

describe('chanceLabel', () => {
  it('rounds chances to whole percentages', () => {
    expect(chanceLabel(85.7)).toBe('86%');
    expect(chanceLabel(0)).toBe('0%');
    expect(chanceLabel(100)).toBe('100%');
  });

  it('marks chances below one percent', () => {
    expect(chanceLabel(0.4)).toBe('<1%');
  });

  it('shows a dash without a chance', () => {
    expect(chanceLabel(null)).toBe('-');
  });
});

describe('prizes per card', () => {
  function finishedWith(payouts: { card: number; player: number; figure: 'line' | 'bingo'; amountCents: number }[]) {
    return hostView({
      public: { players: [ANA, LEO] },
      game: {
        phase: 'finished',
        settlement: { poolCents: 1000, hostShareCents: 100, carryOverCents: 0, payouts },
      },
    });
  }

  it('gives the amount of each winning card of a figure', () => {
    const view = finishedWith([
      { card: 11, player: 1, figure: 'line', amountCents: 60 },
      { card: 12, player: 2, figure: 'line', amountCents: 60 },
      { card: 12, player: 2, figure: 'bingo', amountCents: 700 },
    ]);

    expect([...cardPrizeCents(view, 'line')]).toEqual([
      [11, 60],
      [12, 60],
    ]);
  });

  it('shares the prize of won claims before the settlement', () => {
    const view = hostView({
      public: { players: [ANA, LEO] },
      game: {
        phase: 'drawing',
        prizePoolCents: 1000,
        claims: [claim(1, 1, 11, 'line', 'won'), claim(2, 2, 12, 'line', 'won'), claim(3, 2, 13, 'line', 'rejected')],
      },
    });

    expect([...cardPrizeCents(view, 'line')]).toEqual([
      [11, 100],
      [12, 100],
    ]);
  });

  it('rounds each player\'s share of won claims down to 5 cents before the settlement', () => {
    const view = hostView({
      public: {
        players: [ANA, LEO],
        config: { priceCents: 100, linePercentage: 20, bingoPercentage: 70, currency: 'eur', rounding: true },
      },
      game: {
        phase: 'drawing',
        prizePoolCents: 1000,
        claims: [claim(1, 1, 11, 'line', 'won'), claim(2, 2, 12, 'line', 'won'), claim(3, 1, 13, 'line', 'won')],
      },
    });

    expect(winnerPrizes(view, 'line').map(({ nickname, amountCents }) => [nickname, amountCents])).toEqual([
      ['Ana', 130],
      ['Leo', 65],
    ]);
  });

  it('is paid per card when winners take different amounts', () => {
    const view = finishedWith([
      { card: 11, player: 1, figure: 'line', amountCents: 60 },
      { card: 13, player: 1, figure: 'line', amountCents: 60 },
      { card: 12, player: 2, figure: 'line', amountCents: 60 },
    ]);

    const prizes = winnerPrizes(view, 'line');
    expect(prizes.map(({ nickname, cards, amountCents }) => [nickname, cards, amountCents])).toEqual([
      ['Ana', [11, 13], 120],
      ['Leo', [12], 60],
    ]);
    expect(isPaidPerCard(prizes)).toBe(true);
  });

  it('is not paid per card with a single winner or equal amounts', () => {
    const equal = winnerPrizes(
      finishedWith([
        { card: 11, player: 1, figure: 'line', amountCents: 60 },
        { card: 12, player: 2, figure: 'line', amountCents: 60 },
      ]),
      'line',
    );
    const single = winnerPrizes(finishedWith([{ card: 11, player: 1, figure: 'bingo', amountCents: 700 }]), 'bingo');

    expect(isPaidPerCard(equal)).toBe(false);
    expect(isPaidPerCard(single)).toBe(false);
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
          carryOverCents: 0,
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
