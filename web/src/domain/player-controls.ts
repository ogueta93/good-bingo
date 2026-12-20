import type { Figure } from '../lib/protocol/Figure';
import type { OwnCardView } from '../lib/protocol/OwnCardView';
import type { PlayerSummary } from '../lib/protocol/PlayerSummary';
import type { SessionView } from '../lib/protocol/SessionView';

export const MAX_CARDS_PER_PLAYER = 24;

export type PlayerAction =
  | 'reserve'
  | 'quickPick'
  | 'release'
  | 'mark'
  | 'claimLine'
  | 'claimBingo'
  | 'rest'
  | 'rename'
  | 'changeCardStyle'
  | 'leaveSession';

export function me(view: SessionView): PlayerSummary | undefined {
  return view.public.players.find((player) => player.id === view.me);
}

export function digitalCards(view: SessionView): OwnCardView[] {
  return view.ownCards.filter((card) => !card.onPaper);
}

export function quickPickMax(view: SessionView): number {
  return Math.max(0, Math.min(MAX_CARDS_PER_PLAYER - view.ownCards.length, view.public.availableCards.length));
}

export function isAtCardLimit(view: SessionView): boolean {
  return view.ownCards.length >= MAX_CARDS_PER_PLAYER;
}

export function owedCents(view: SessionView): number {
  const player = me(view);
  return !player || player.resting ? 0 : view.ownCards.length * view.public.config.priceCents;
}

export function isTakingPart(view: SessionView): boolean {
  const player = me(view);
  return Boolean(player?.paid) && view.ownCards.length > 0;
}

export function hasPaid(view: SessionView): boolean {
  return me(view)?.paid ?? false;
}

export function claimableFigure(view: SessionView): Figure | null {
  const game = view.public.game;
  if (game.lineOpen) return 'line';
  return game.bingoOpen ? 'bingo' : null;
}

export function allowedPlayerActions(view: SessionView): ReadonlySet<PlayerAction> {
  if (view.public.closed || !me(view)) {
    return new Set();
  }
  const game = view.public.game;
  const actions = new Set<PlayerAction>();
  switch (game.phase) {
    case 'cardSelection':
      actions.add('leaveSession').add('rename').add('changeCardStyle');
      if (hasPaid(view)) break;
      actions.add('release').add('rest');
      if (quickPickMax(view) > 0) {
        actions.add('reserve').add('quickPick');
      }
      break;
    case 'drawing':
    case 'paused':
      if (isTakingPart(view) && digitalCards(view).length > 0) {
        actions.add('mark');
        const figure = claimableFigure(view);
        if (figure === 'line') actions.add('claimLine');
        if (figure === 'bingo') actions.add('claimBingo');
      }
      break;
    case 'finished':
      actions.add('leaveSession').add('rename').add('changeCardStyle');
      break;
  }
  return actions;
}
