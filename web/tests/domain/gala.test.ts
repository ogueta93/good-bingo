import { describe, expect, it } from 'vitest';
import {
  GALA_INTRO_MS,
  GALA_SCREEN_MS,
  galaSteps,
  namedWinners,
  stepDurationMs,
  transitionInto,
} from '../../src/domain/gala';
import type { AwardView } from '../../src/lib/protocol/AwardView';

const award = (kind: AwardView['kind'], winners: number[] = [1]): AwardView => ({
  kind,
  winners,
  figure: { type: 'count', count: 2 },
  card: null,
});

describe('gala steps', () => {
  it('plays the intro, each award in order and ends on the podium', () => {
    const awards = [award('pencilSharpener'), award('pinocchio'), award('siesta')];
    expect(galaSteps({ awards, podium: [{ player: 1, wonCents: 500 }] })).toEqual([
      { kind: 'intro' },
      ...awards.map((value) => ({ kind: 'award', award: value })),
      { kind: 'podium' },
    ]);
  });

  it('goes from the intro to the podium when there are no awards', () => {
    expect(galaSteps({ awards: [], podium: [] })).toEqual([{ kind: 'intro' }, { kind: 'podium' }]);
  });

  it('advances the intro and each award by itself, and keeps the podium', () => {
    expect(stepDurationMs({ kind: 'intro' })).toBe(GALA_INTRO_MS);
    expect(stepDurationMs({ kind: 'award', award: award('speedy') })).toBe(GALA_SCREEN_MS);
    expect(GALA_SCREEN_MS).toBe(8000);
    expect(stepDurationMs({ kind: 'podium' })).toBeNull();
  });
});

describe('gala transitions', () => {
  it('never uses the same transition twice in a row', () => {
    const transitions = Array.from({ length: 24 }, (_, index) => transitionInto(index + 1));
    transitions.slice(1).forEach((transition, index) => expect(transition).not.toBe(transitions[index]));
  });

  it('uses every cabaret transition', () => {
    const transitions = new Set(Array.from({ length: 4 }, (_, index) => transitionInto(index + 1)));
    expect(transitions).toEqual(new Set(['curtain', 'iris', 'marquee', 'drop']));
  });
});

describe('named winners', () => {
  it('names every winner when there are up to three', () => {
    expect(namedWinners([4])).toEqual({ named: [4], more: 0 });
    expect(namedWinners([4, 5, 6])).toEqual({ named: [4, 5, 6], more: 0 });
  });

  it('names three winners and counts the rest', () => {
    expect(namedWinners([1, 2, 3, 4, 5])).toEqual({ named: [1, 2, 3], more: 2 });
  });
});
