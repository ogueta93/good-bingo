import { describe, expect, it } from 'vitest';
import {
  extraPotCents,
  figurePrizeCents,
  isLineClaimed,
  paidCards,
  prizePoolCents,
} from '../../src/domain/prize-pool';
import type { ClaimView } from '../../src/lib/protocol/ClaimView';
import type { ConfigView } from '../../src/lib/protocol/ConfigView';
import type { GameView } from '../../src/lib/protocol/GameView';
import { hostView, player } from '../support/host-view';

const PLAYERS = [
  player(1, 'Ana', { cards: 2, paid: true }),
  player(2, 'Leo', { cards: 3, paid: false }),
  player(3, 'Mia', { cards: 1, paid: true }),
];

function viewWith(game: Partial<GameView>, config: Partial<ConfigView> = {}) {
  const base = hostView({ game, public: { players: PLAYERS } });
  return { ...base, public: { ...base.public, config: { ...base.public.config, ...config } } };
}

function lineClaim(status: ClaimView['status']): ClaimView {
  return { id: 1, card: 11, player: 1, figure: 'line', position: 5, correct: true, status, marks: [] };
}

describe('prize pool', () => {
  it('counts only the cards of paid players', () => {
    expect(paidCards(viewWith({}))).toBe(3);
  });

  it('is the paid cards times the price during card selection', () => {
    expect(prizePoolCents(viewWith({ phase: 'cardSelection', prizePoolCents: 999 }, { priceCents: 150 }))).toBe(450);
  });

  it('is the pool of the game once drawing', () => {
    expect(prizePoolCents(viewWith({ phase: 'drawing', prizePoolCents: 999 }))).toBe(999);
  });
});

describe('extra pot', () => {
  it('stands apart from the pool during card selection', () => {
    expect(extraPotCents(viewWith({ phase: 'cardSelection', extraPotCents: 150 }))).toBe(150);
  });

  it('is part of the pool once the game starts', () => {
    expect(extraPotCents(viewWith({ phase: 'drawing', extraPotCents: 150 }))).toBe(0);
    expect(extraPotCents(viewWith({ phase: 'finished', extraPotCents: 150 }))).toBe(0);
  });
});

describe('figure prizes', () => {
  it('take their percentage of the pool and the extra pot', () => {
    const view = viewWith({ phase: 'cardSelection', extraPotCents: 100 }, { priceCents: 100 });

    expect(figurePrizeCents(view, 'line')).toBe(80);
    expect(figurePrizeCents(view, 'bingo')).toBe(280);
  });

  it('take their percentage of the game pool while drawing', () => {
    const view = viewWith({ phase: 'drawing', prizePoolCents: 1600, extraPotCents: 500 });

    expect(figurePrizeCents(view, 'line')).toBe(320);
    expect(figurePrizeCents(view, 'bingo')).toBe(1120);
  });

  it('round down to five cents with rounding on', () => {
    const view = viewWith({ phase: 'drawing', prizePoolCents: 1003 }, { rounding: true });

    expect(figurePrizeCents(view, 'line')).toBe(200);
    expect(figurePrizeCents(view, 'bingo')).toBe(700);
  });

  it('keep every cent with rounding off', () => {
    const view = viewWith({ phase: 'drawing', prizePoolCents: 1033 }, { rounding: false });

    expect(figurePrizeCents(view, 'line')).toBe(206);
    expect(figurePrizeCents(view, 'bingo')).toBe(723);
  });

  it('round the extra pot with the pool', () => {
    const view = viewWith({ phase: 'cardSelection', extraPotCents: 33 }, { priceCents: 100, rounding: true });

    expect(figurePrizeCents(view, 'line')).toBe(65);
  });
});

describe('claimed line', () => {
  it('is claimed once a line claim is won', () => {
    expect(isLineClaimed(viewWith({ phase: 'drawing', claims: [lineClaim('won')] }))).toBe(true);
  });

  it('is not claimed by pending or rejected claims', () => {
    expect(isLineClaimed(viewWith({ phase: 'drawing', claims: [lineClaim('pending'), lineClaim('rejected')] }))).toBe(
      false,
    );
  });

  it('is claimed by a line payout in the settlement', () => {
    const settlement = {
      poolCents: 1000,
      hostShareCents: 100,
      carryOverCents: 0,
      payouts: [{ card: 11, player: 1, figure: 'line' as const, amountCents: 200 }],
    };

    expect(isLineClaimed(viewWith({ phase: 'finished', settlement }))).toBe(true);
  });

  it('is not claimed when a bingo closes the line without a line winner', () => {
    const settlement = {
      poolCents: 1000,
      hostShareCents: 100,
      carryOverCents: 0,
      payouts: [{ card: 11, player: 1, figure: 'bingo' as const, amountCents: 700 }],
    };

    expect(isLineClaimed(viewWith({ phase: 'finished', lineOpen: false, bingoOpen: false, settlement }))).toBe(false);
  });
});
