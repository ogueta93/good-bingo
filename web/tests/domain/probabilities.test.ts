import { describe, expect, it } from 'vitest';
import type { GameView } from '../../src/lib/protocol/GameView';
import { acceptsProbabilities, stampOf } from '../../src/domain/probabilities';
import { startingView } from '../support/fakes';

function game(overrides: Partial<GameView>): GameView {
  return { ...startingView('host').public.game, ...overrides };
}

const drawing = game({ number: 2, phase: 'drawing', drawn: [10, 20, 30] });

describe('win probabilities', () => {
  it('are stamped with the game and the number of balls drawn', () => {
    expect(stampOf(drawing)).toEqual({ game: 2, afterBall: 3 });
  });

  it('are accepted while the game is drawing or paused', () => {
    const stamp = { game: 2, afterBall: 3 };
    expect(acceptsProbabilities(drawing, null, stamp)).toBe(true);
    expect(acceptsProbabilities({ ...drawing, phase: 'paused' }, null, stamp)).toBe(true);
    expect(acceptsProbabilities({ ...drawing, phase: 'cardSelection' }, null, stamp)).toBe(false);
    expect(acceptsProbabilities({ ...drawing, phase: 'finished' }, null, stamp)).toBe(false);
  });

  it('are ignored when they belong to another game', () => {
    expect(acceptsProbabilities(drawing, null, { game: 1, afterBall: 3 })).toBe(false);
  });

  it('never replace newer ones of the same game', () => {
    const latest = { game: 2, afterBall: 3 };
    expect(acceptsProbabilities(drawing, latest, { game: 2, afterBall: 2 })).toBe(false);
    expect(acceptsProbabilities(drawing, latest, { game: 2, afterBall: 3 })).toBe(true);
    expect(acceptsProbabilities(drawing, { game: 1, afterBall: 40 }, { game: 2, afterBall: 1 })).toBe(true);
  });
});
