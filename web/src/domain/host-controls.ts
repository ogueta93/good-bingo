import type { SessionView } from '../lib/protocol/SessionView';

export const TOTAL_BALLS = 90;

export type HostAction =
  | 'changeSettings'
  | 'addSeries'
  | 'startDrawing'
  | 'drawBall'
  | 'pause'
  | 'resume'
  | 'autoDraw'
  | 'resolve'
  | 'claimForCard'
  | 'openNextGame'
  | 'closeSession'
  | 'addPlayer'
  | 'renamePlayer'
  | 'setResting'
  | 'removePlayer'
  | 'releaseRestingCards'
  | 'generateLinkCode'
  | 'registerPaperCard'
  | 'registerLatePaperCard'
  | 'releasePaperCard'
  | 'correctWinners'
  | 'regenerateHostCode';

const ALWAYS: readonly HostAction[] = ['addPlayer', 'renamePlayer', 'generateLinkCode', 'regenerateHostCode'];

const BY_PHASE: Record<SessionView['public']['game']['phase'], readonly HostAction[]> = {
  cardSelection: [
    'changeSettings',
    'addSeries',
    'startDrawing',
    'closeSession',
    'setResting',
    'removePlayer',
    'releaseRestingCards',
    'registerPaperCard',
    'releasePaperCard',
  ],
  drawing: ['drawBall', 'pause', 'autoDraw', 'claimForCard'],
  paused: ['resume', 'autoDraw', 'resolve', 'claimForCard', 'registerLatePaperCard'],
  finished: ['openNextGame', 'closeSession', 'removePlayer', 'registerLatePaperCard', 'correctWinners'],
};

export function allowedHostActions(view: SessionView): ReadonlySet<HostAction> {
  if (view.public.closed) {
    return new Set();
  }
  const game = view.public.game;
  const actions = new Set<HostAction>([...ALWAYS, ...BY_PHASE[game.phase]]);
  if (isDrumEmpty(view)) {
    actions.delete('drawBall');
    actions.delete('autoDraw');
  }
  return actions;
}

export function isDrumEmpty(view: SessionView): boolean {
  return view.public.game.drawn.length >= TOTAL_BALLS;
}
