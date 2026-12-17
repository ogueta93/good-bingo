import { describe, expect, it } from 'vitest';
import { allowedHostActions, type HostAction } from '../../src/domain/host-controls';
import { hostView } from '../support/host-view';

const ALL_BALLS = Array.from({ length: 90 }, (_, index) => index + 1);

function allowed(...args: Parameters<typeof hostView>): HostAction[] {
  return [...allowedHostActions(hostView(...args))].sort();
}

describe('allowed host actions', () => {
  it('offers configuration, start, resting and paper cards during card selection', () => {
    expect(allowed({ game: { phase: 'cardSelection' } })).toEqual(
      [
        'addPlayer',
        'addSeries',
        'changeSettings',
        'closeSession',
        'generateLinkCode',
        'regenerateHostCode',
        'registerPaperCard',
        'releasePaperCard',
        'releaseRestingCards',
        'removePlayer',
        'renamePlayer',
        'setResting',
        'startDrawing',
      ].sort(),
    );
  });

  it('offers drawing, pausing, auto-draw and claims while drawing', () => {
    const actions = allowed({ game: { phase: 'drawing', drawn: [5] } });
    expect(actions).toEqual(
      expect.arrayContaining(['drawBall', 'pause', 'autoDraw', 'claimForCard', 'addPlayer', 'renamePlayer']),
    );
    expect(actions).not.toContain('removePlayer');
    expect(actions).not.toContain('registerLatePaperCard');
    expect(actions).not.toContain('changeSettings');
  });

  it('offers resuming, resolving and late paper cards while paused', () => {
    const actions = allowed({ game: { phase: 'paused', drawn: [5] } });
    expect(actions).toEqual(
      expect.arrayContaining(['resume', 'autoDraw', 'resolve', 'claimForCard', 'registerLatePaperCard']),
    );
    expect(actions).not.toContain('drawBall');
    expect(actions).not.toContain('removePlayer');
  });

  it('offers the next game, corrections, removals and late paper cards when finished', () => {
    const actions = allowed({ game: { phase: 'finished' } });
    expect(actions).toEqual(
      expect.arrayContaining(['openNextGame', 'correctWinners', 'removePlayer', 'registerLatePaperCard', 'closeSession']),
    );
    expect(actions).not.toContain('setResting');
    expect(actions).not.toContain('registerPaperCard');
  });

  it('does not offer drawing with an empty drum', () => {
    const actions = allowed({ game: { phase: 'drawing', drawn: ALL_BALLS } });
    expect(actions).not.toContain('drawBall');
    expect(actions).not.toContain('autoDraw');
    expect(actions).toContain('pause');
  });

  it('offers nothing once the session is closed', () => {
    expect(allowed({ public: { closed: true } })).toEqual([]);
  });
});
