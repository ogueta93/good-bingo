import { describe, expect, it } from 'vitest';
import { callouts } from '../../src/domain/callouts';
import type { ClaimView } from '../../src/lib/protocol/ClaimView';
import { DIGITAL_ROWS, hostView, layoutOf, player } from '../support/host-view';

const PLAYERS = [player(1, 'Ana'), player(2, 'Leo')];
const CARD = { id: 11, origin: 'pool' as const, onPaper: false, series: 1, layout: layoutOf(DIGITAL_ROWS), marks: [] };

function claim(id: number, playerId: number, status: ClaimView['status']): ClaimView {
  return { id, card: 11, player: playerId, figure: 'line', position: 5, status, correct: status !== 'rejected', marks: [] };
}

function drawing(drawn: number[], claims: ClaimView[] = [], number = 1) {
  return hostView({
    public: { players: PLAYERS },
    game: { number, phase: 'drawing', drawn, claims, winningCards: claims.some((entry) => entry.status === 'won') ? [CARD] : [] },
  });
}

describe('callouts', () => {
  it('says nothing for the first snapshot, such as after a reconnection', () => {
    expect(callouts(null, drawing([4, 8, 15]))).toEqual([]);
  });

  it('calls each new ball in order', () => {
    expect(callouts(drawing([4]), drawing([4, 8, 15]))).toEqual([
      { kind: 'ball', number: 8 },
      { kind: 'ball', number: 15 },
    ]);
  });

  it('calls a new claim once', () => {
    const before = drawing([4]);
    const claimed = drawing([4], [claim(1, 2, 'pending')]);

    expect(callouts(before, claimed)).toEqual([{ kind: 'claim', nickname: 'Leo', figure: 'line' }]);
    expect(callouts(claimed, claimed)).toEqual([]);
  });

  it('calls a claim the host rejects, once', () => {
    const waiting = drawing([4], [claim(1, 1, 'pending')]);
    const rejected = drawing([4], [claim(1, 1, 'rejected')]);

    expect(callouts(waiting, rejected)).toEqual([{ kind: 'rejected', nickname: 'Ana', figure: 'line' }]);
    expect(callouts(rejected, rejected)).toEqual([]);
  });

  it('calls a figure once it is won, naming the winners', () => {
    const claimed = drawing([4], [claim(1, 1, 'pending')]);
    const won = drawing([4], [claim(1, 1, 'won')]);

    expect(callouts(claimed, won)).toEqual([{ kind: 'won', figure: 'line', nicknames: ['Ana'] }]);
    expect(callouts(won, won)).toEqual([]);
  });

  it('says nothing when the next game opens', () => {
    expect(callouts(drawing([4, 8]), drawing([], [], 2))).toEqual([]);
  });
});
