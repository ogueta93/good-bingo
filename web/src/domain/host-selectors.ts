import type { ClaimView } from '../lib/protocol/ClaimView';
import type { Figure } from '../lib/protocol/Figure';
import type { HeldCardView } from '../lib/protocol/HeldCardView';
import type { PlayerSummary } from '../lib/protocol/PlayerSummary';
import type { SessionView } from '../lib/protocol/SessionView';
import { MAX_CARDS_PER_PLAYER } from './player-controls';

export function playerById(view: SessionView, id: number): PlayerSummary | undefined {
  return view.public.players.find((player) => player.id === id);
}

export function heldCardsOf(view: SessionView, player: number): HeldCardView[] {
  return (view.host?.heldCards ?? []).filter((held) => held.player === player);
}

export function cardsInGame(view: SessionView): HeldCardView[] {
  const playing = new Set(view.public.players.filter((player) => player.paid).map((player) => player.id));
  return (view.host?.heldCards ?? []).filter((held) => playing.has(held.player));
}

export function pendingClaims(view: SessionView, figure?: Figure): ClaimView[] {
  return view.public.game.claims.filter(
    (claim) => claim.status === 'pending' && (figure === undefined || claim.figure === figure),
  );
}

export function isFigureOpen(view: SessionView, figure: Figure): boolean {
  return figure === 'line' ? view.public.game.lineOpen : view.public.game.bingoOpen;
}

export function suggestedWinners(view: SessionView, figure: Figure): number[] {
  return (figure === 'line' ? view.host?.suggestedLine : view.host?.suggestedBingo) ?? [];
}

export function amountOwedCents(view: SessionView, player: PlayerSummary): number {
  return player.resting ? 0 : player.cards * view.public.config.priceCents;
}

export function figuresAwaitingResolution(view: SessionView): Figure[] {
  return (['line', 'bingo'] as const).filter((figure) => isFigureOpen(view, figure) && pendingClaims(view, figure).length > 0);
}

export function randomCardsMax(view: SessionView, player: PlayerSummary): number {
  return Math.max(0, Math.min(MAX_CARDS_PER_PLAYER - player.cards, view.public.availableCards.length));
}

export function paidPlayers(view: SessionView): PlayerSummary[] {
  return view.public.players.filter((player) => player.paid);
}

export function connectedFirst(players: readonly PlayerSummary[]): PlayerSummary[] {
  return players.toSorted((a, b) => Number(b.connected) - Number(a.connected));
}
