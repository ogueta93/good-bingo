import { describe, expect, it } from 'vitest';
import { applyEvent, applyProbabilities, fromSnapshot, type SessionState } from '../../src/domain/session-state';
import type { GameView } from '../../src/lib/protocol/GameView';
import type { ProbabilitiesView } from '../../src/lib/protocol/ProbabilitiesView';
import { hostView } from '../support/host-view';

const PROBABILITIES: ProbabilitiesView = {
  line: [{ player: 1, percent: 60 }],
  bingo: [{ player: 1, percent: 40 }],
};

function stateWith(game: Partial<GameView> = {}): SessionState {
  return fromSnapshot(hostView({ game }));
}

describe('session state', () => {
  it('starts without a notice', () => {
    expect(stateWith().notice).toBeNull();
  });

  it('records a new extra pot and announces it', () => {
    const state = applyEvent(stateWith({ extraPotCents: 0 }), { type: 'extraPotChanged', amountCents: 150 });

    expect(state.view.public.game.extraPotCents).toBe(150);
    expect(state.notice).toEqual({ kind: 'extraPotChanged', amountCents: 150 });
  });

  it('merges the extra pot into the pool when the drawing starts', () => {
    const state = applyEvent(stateWith({ extraPotCents: 150 }), {
      type: 'drawingStarted',
      game: 1,
      prizePoolCents: 950,
    });

    expect(state.view.public.game).toMatchObject({ phase: 'drawing', prizePoolCents: 950, extraPotCents: 0 });
    expect(state.view.public.availableCards).toEqual([]);
    expect(state.notice).toEqual({ kind: 'gameStarted' });
  });

  it('carries the money left over into the next game extra pot', () => {
    const finished = stateWith({
      phase: 'finished',
      settlement: { poolCents: 1003, hostShareCents: 100, carryOverCents: 13, payouts: [] },
    });
    const withChances = { ...finished, view: { ...finished.view, public: { ...finished.view.public, probabilities: PROBABILITIES } } };

    const next = applyEvent(withChances, { type: 'nextGameOpened', game: 2 });

    expect(next.view.public.game).toMatchObject({
      number: 2,
      phase: 'cardSelection',
      prizePoolCents: 0,
      extraPotCents: 13,
      settlement: null,
    });
    expect(next.view.public.probabilities).toBeNull();
  });

  it('replays an aborted game from card selection with the same number', () => {
    const playing = stateWith({
      number: 3,
      phase: 'paused',
      prizePoolCents: 950,
      extraPotCents: 0,
      drawn: [4, 18, 33],
      lineOpen: false,
      claims: [{ id: 1, card: 11, player: 1, figure: 'line', position: 2, status: 'won', correct: true, marks: [] }],
    });

    const aborted = applyEvent(playing, { type: 'gameAborted', game: 3 });

    expect(aborted.view.public.game).toMatchObject({
      number: 3,
      phase: 'cardSelection',
      drawn: [],
      lineOpen: true,
      bingoOpen: true,
      claims: [],
      settlement: null,
    });
    expect(aborted.view.public.players).toEqual(playing.view.public.players);
    expect(aborted.notice).toEqual({ kind: 'gameAborted', game: 3 });
  });

  it('opens the next game without extra pot when nothing was left over', () => {
    const next = applyEvent(stateWith({ phase: 'finished', settlement: null }), { type: 'nextGameOpened', game: 2 });

    expect(next.view.public.game.extraPotCents).toBe(0);
  });

  it('closes the session with its gala and tells the players', () => {
    const gala = { awards: [], podium: [{ player: 1, wonCents: 300 }] };
    const state = applyEvent(stateWith({ phase: 'finished' }), { type: 'sessionClosed', gala });

    expect(state.view.public).toMatchObject({ closed: true, gala });
    expect(state.notice).toEqual({ kind: 'sessionClosed', gala: true });
  });

  it('closes the session without a gala', () => {
    const state = applyEvent(stateWith(), { type: 'sessionClosed', gala: null });

    expect(state.view.public).toMatchObject({ closed: true, gala: null });
    expect(state.notice).toEqual({ kind: 'sessionClosed', gala: false });
  });

  it('announces expelled players without changing the view', () => {
    const before = stateWith();
    const state = applyEvent(before, { type: 'playerExpelled', nickname: 'Ana' });

    expect(state.notice).toEqual({ kind: 'playerExpelled', nickname: 'Ana' });
    expect(state.view).toBe(before.view);
  });

  it('passes on changes made by the host', () => {
    const state = applyEvent(stateWith(), { type: 'changedByHost', change: { type: 'paid', paid: true } });

    expect(state.notice).toEqual({ kind: 'hostChange', change: { type: 'paid', paid: true } });
  });

  it('records payments and card styles of players', () => {
    const paid = applyEvent(stateWith(), { type: 'playerPaidChanged', player: 1, paid: true });
    const styled = applyEvent(paid, { type: 'cardStyleChanged', player: 1, style: 'arcade' });

    expect(styled.view.public.players.find((player) => player.id === 1)).toMatchObject({
      paid: true,
      cardStyle: 'arcade',
    });
  });
});

describe('win probabilities', () => {
  const drawing = stateWith({ number: 2, phase: 'drawing', drawn: [10, 20, 30] });

  it('are accepted for the current ball of the game in play', () => {
    const state = applyProbabilities(drawing, { game: 2, afterBall: 3, probabilities: PROBABILITIES });
    expect(state.view.public.probabilities).toEqual(PROBABILITIES);

    const paused = stateWith({ number: 2, phase: 'paused', drawn: [10, 20, 30] });
    expect(applyProbabilities(paused, { game: 2, afterBall: 3, probabilities: PROBABILITIES }).view.public.probabilities).toEqual(
      PROBABILITIES,
    );
  });

  it('are ignored outside the drawing', () => {
    for (const phase of ['cardSelection', 'finished'] as const) {
      const state = stateWith({ number: 2, phase, drawn: [10, 20, 30] });
      expect(applyProbabilities(state, { game: 2, afterBall: 3, probabilities: PROBABILITIES })).toBe(state);
    }
  });

  it('are ignored when they belong to another game or another ball', () => {
    expect(applyProbabilities(drawing, { game: 1, afterBall: 3, probabilities: PROBABILITIES })).toBe(drawing);
    expect(applyProbabilities(drawing, { game: 2, afterBall: 2, probabilities: PROBABILITIES })).toBe(drawing);
    expect(applyProbabilities(drawing, { game: 2, afterBall: 4, probabilities: PROBABILITIES })).toBe(drawing);
  });
});
