import type { ClaimView } from '../lib/protocol/ClaimView';
import type { Figure } from '../lib/protocol/Figure';
import type { HeldCardView } from '../lib/protocol/HeldCardView';
import type { PlayerSummary } from '../lib/protocol/PlayerSummary';
import type { SessionView } from '../lib/protocol/SessionView';

export interface RankedPlayer {
  readonly player: PlayerSummary;
  readonly linePercent: number | null;
  readonly bingoPercent: number | null;
}

export function playerById(view: SessionView, id: number): PlayerSummary | undefined {
  return view.public.players.find((player) => player.id === id);
}

export function heldCardsOf(view: SessionView, player: number): HeldCardView[] {
  return (view.host?.heldCards ?? []).filter((held) => held.player === player);
}

export function cardsInGame(view: SessionView): HeldCardView[] {
  const playing = new Set(view.public.players.filter((player) => !player.resting).map((player) => player.id));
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

export function playersByCloseness(view: SessionView): RankedPlayer[] {
  const probabilities = view.public.probabilities;
  const percentOf = (list: { player: number; percent: number }[] | null | undefined, id: number) =>
    list?.find((entry) => entry.player === id)?.percent ?? null;
  return view.public.players
    .filter((player) => !player.resting && player.cards > 0)
    .map((player) => ({
      player,
      linePercent: percentOf(probabilities?.line, player.id),
      bingoPercent: percentOf(probabilities?.bingo, player.id),
    }))
    .sort(
      (a, b) =>
        b.player.progress.bingo - a.player.progress.bingo ||
        b.player.progress.line - a.player.progress.line ||
        (b.bingoPercent ?? 0) - (a.bingoPercent ?? 0) ||
        a.player.nickname.localeCompare(b.player.nickname),
    );
}
