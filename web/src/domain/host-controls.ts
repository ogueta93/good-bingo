import type { SessionView } from '../lib/protocol/SessionView';
import { pendingClaims } from './host-selectors';

export const TOTAL_BALLS = 90;

export type HostAction =
  | 'changeSettings'
  | 'setExtraPot'
  | 'addSeries'
  | 'startDrawing'
  | 'drawBall'
  | 'pause'
  | 'resume'
  | 'autoDraw'
  | 'resolve'
  | 'claimForCard'
  | 'openNextGame'
  | 'abortGame'
  | 'closeSession'
  | 'closeSessionWithGala'
  | 'addPlayer'
  | 'renamePlayer'
  | 'setResting'
  | 'removePlayer'
  | 'releaseRestingCards'
  | 'setPaid'
  | 'addRandomCards'
  | 'generateLinkCode'
  | 'registerPaperCard'
  | 'releaseCard'
  | 'correctWinners'
  | 'regenerateHostCode'
  | 'setPlayerStage';

const ALWAYS: readonly HostAction[] = ['addPlayer', 'generateLinkCode', 'regenerateHostCode', 'setPlayerStage'];

const BY_PHASE: Record<SessionView['public']['game']['phase'], readonly HostAction[]> = {
  cardSelection: [
    'changeSettings',
    'setExtraPot',
    'addSeries',
    'startDrawing',
    'closeSession',
    'closeSessionWithGala',
    'setResting',
    'removePlayer',
    'releaseRestingCards',
    'setPaid',
    'addRandomCards',
    'registerPaperCard',
    'releaseCard',
    'renamePlayer',
  ],
  drawing: ['drawBall', 'pause', 'autoDraw', 'resolve', 'claimForCard', 'abortGame'],
  paused: ['resume', 'autoDraw', 'resolve', 'claimForCard', 'abortGame'],
  finished: ['openNextGame', 'closeSession', 'closeSessionWithGala', 'removePlayer', 'correctWinners', 'renamePlayer'],
};

export function allowedHostActions(view: SessionView): ReadonlySet<HostAction> {
  if (view.public.closed) {
    return new Set();
  }
  const game = view.public.game;
  const actions = new Set<HostAction>([...ALWAYS, ...BY_PHASE[game.phase]]);
  if (view.public.autoDraw.intervalSeconds === null) {
    actions.delete('pause');
  }
  if (pendingClaims(view).length > 0) {
    actions.delete('drawBall');
    actions.delete('pause');
    actions.delete('resume');
  }
  if (view.public.stats.gamesPlayed === 0) {
    actions.delete('closeSessionWithGala');
  }
  if (isDrumEmpty(view)) {
    actions.delete('drawBall');
    actions.delete('autoDraw');
  }
  return actions;
}

export function isDrumEmpty(view: SessionView): boolean {
  return view.public.game.drawn.length >= TOTAL_BALLS;
}
