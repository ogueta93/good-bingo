import { describe, expect, it } from 'vitest';
import { allowedHostActions, type HostAction } from '../../src/domain/host-controls';
import type { ClaimView } from '../../src/lib/protocol/ClaimView';
import { hostView } from '../support/host-view';
import { sessionStats } from '../support/stats';

const ALL_BALLS = Array.from({ length: 90 }, (_, index) => index + 1);
const AUTO_DRAW = { autoDraw: { intervalSeconds: 8, nextDrawAt: null } };
const PENDING: ClaimView = {
  id: 1,
  card: 11,
  player: 1,
  figure: 'line',
  position: 1,
  correct: true,
  status: 'pending',
  marks: [],
};

function allowed(...args: Parameters<typeof hostView>): HostAction[] {
  return [...allowedHostActions(hostView(...args))].sort();
}

describe('allowed host actions', () => {
  it('offers configuration, extra pot, payments, start and cards during card selection', () => {
    expect(allowed({ game: { phase: 'cardSelection' } })).toEqual(
      [
        'addPlayer',
        'addRandomCards',
        'addSeries',
        'changeSettings',
        'closeSession',
        'generateLinkCode',
        'regenerateHostCode',
        'registerPaperCard',
        'releaseCard',
        'releaseRestingCards',
        'removePlayer',
        'renamePlayer',
        'setExtraPot',
        'setPaid',
        'setPlayerStage',
        'setResting',
        'startDrawing',
      ].sort(),
    );
  });

  it.each(['cardSelection', 'drawing', 'paused', 'finished'] as const)('offers the switch of the players\' game box while %s', (phase) => {
    expect(allowed({ game: { phase } })).toContain('setPlayerStage');
  });

  it('does not offer the switch once the session is closed', () => {
    expect(allowed({ public: { closed: true } })).not.toContain('setPlayerStage');
  });

  it.each(['drawing', 'paused', 'finished'] as const)('does not offer changing the extra pot while %s', (phase) => {
    expect(allowed({ game: { phase, drawn: [5] } })).not.toContain('setExtraPot');
  });

  it('offers drawing, pausing, auto-draw and claims while drawing with auto-draw on', () => {
    const actions = allowed({ game: { phase: 'drawing', drawn: [5] }, public: AUTO_DRAW });
    expect(actions).toEqual(
      expect.arrayContaining(['drawBall', 'pause', 'autoDraw', 'resolve', 'claimForCard', 'addPlayer']),
    );
    expect(actions).not.toContain('removePlayer');
    expect(actions).not.toContain('renamePlayer');
    expect(actions).not.toContain('changeSettings');
    expect(actions).not.toContain('setPaid');
  });

  it('does not offer pausing with manual drawing', () => {
    expect(allowed({ game: { phase: 'drawing', drawn: [5] } })).not.toContain('pause');
  });

  it('does not offer drawing or pausing while a claim waits', () => {
    const actions = allowed({ game: { phase: 'drawing', drawn: [5], claims: [PENDING] }, public: AUTO_DRAW });
    expect(actions).not.toContain('drawBall');
    expect(actions).not.toContain('pause');
    expect(actions).toContain('resolve');
    expect(actions).toContain('autoDraw');
  });

  it('does not offer resuming while a claim waits', () => {
    const actions = allowed({ game: { phase: 'paused', drawn: [5], claims: [PENDING] }, public: AUTO_DRAW });
    expect(actions).not.toContain('resume');
    expect(actions).toContain('resolve');
  });

  it('offers resuming and resolving while paused', () => {
    const actions = allowed({ game: { phase: 'paused', drawn: [5] } });
    expect(actions).toEqual(expect.arrayContaining(['resume', 'autoDraw', 'resolve', 'claimForCard']));
    expect(actions).not.toContain('drawBall');
    expect(actions).not.toContain('removePlayer');
  });

  it('offers the next game, corrections, renaming and removals when finished', () => {
    const actions = allowed({ game: { phase: 'finished' } });
    expect(actions).toEqual(
      expect.arrayContaining(['openNextGame', 'correctWinners', 'removePlayer', 'renamePlayer', 'closeSession']),
    );
    expect(actions).not.toContain('setResting');
    expect(actions).not.toContain('registerPaperCard');
  });

  it.each(['drawing', 'paused'] as const)('offers aborting the game while %s', (phase) => {
    expect(allowed({ game: { phase, drawn: [5] } })).toContain('abortGame');
  });

  it.each(['cardSelection', 'finished'] as const)('does not offer aborting the game during %s', (phase) => {
    expect(allowed({ game: { phase } })).not.toContain('abortGame');
  });

  it.each(['cardSelection', 'finished'] as const)('offers the gala during %s only once a game has finished', (phase) => {
    expect(allowed({ game: { phase } })).not.toContain('closeSessionWithGala');
    expect(allowed({ game: { phase }, public: { stats: sessionStats({ gamesPlayed: 1 }) } })).toContain('closeSessionWithGala');
  });

  it.each(['drawing', 'paused'] as const)('does not offer closing in any way while %s', (phase) => {
    const actions = allowed({ game: { phase, drawn: [5] }, public: { stats: sessionStats({ gamesPlayed: 1 }) } });
    expect(actions).not.toContain('closeSession');
    expect(actions).not.toContain('closeSessionWithGala');
  });

  it('does not offer drawing with an empty drum', () => {
    const actions = allowed({ game: { phase: 'drawing', drawn: ALL_BALLS }, public: AUTO_DRAW });
    expect(actions).not.toContain('drawBall');
    expect(actions).not.toContain('autoDraw');
    expect(actions).toContain('pause');
  });

  it('offers nothing once the session is closed', () => {
    expect(allowed({ public: { closed: true } })).toEqual([]);
  });
});
