import type { ClaimStatus } from '../lib/protocol/ClaimStatus';
import type { ClaimView } from '../lib/protocol/ClaimView';
import type { Figure } from '../lib/protocol/Figure';
import type { SessionView } from '../lib/protocol/SessionView';
import { isFigureComplete } from './figures';
import { claimableFigure, digitalCards } from './player-controls';

export interface CardClaim {
  readonly id: number;
  readonly figure: Figure;
  readonly status: ClaimStatus;
}

export interface ClaimOffer {
  readonly card: number;
  readonly figure: Figure;
}

export interface FigureAnnouncement {
  readonly figure: Figure;
  readonly won: boolean;
  readonly winners: readonly ClaimView[];
}

export function claimsOfCard(view: SessionView, card: number): CardClaim[] {
  return view.public.game.claims
    .filter((claim) => claim.card === card && claim.player === view.me)
    .map(({ id, figure, status, correct }) => ({
      id,
      figure,
      status: status === 'discarded' && !correct ? 'rejected' : status,
    }));
}

export function claimOffers(view: SessionView): ClaimOffer[] {
  const figure = claimableFigure(view);
  if (figure === null) {
    return [];
  }
  const waiting = new Set(
    view.public.game.claims
      .filter((claim) => claim.figure === figure && claim.status === 'pending')
      .map((claim) => claim.card),
  );
  return digitalCards(view)
    .filter((card) => !waiting.has(card.id) && isFigureComplete(figure, card.layout, card.marks))
    .map((card) => ({ card: card.id, figure }));
}

export function lastAnnouncement(view: SessionView): FigureAnnouncement | null {
  const winners = view.public.game.claims.filter((claim) => claim.status === 'won');
  const figure: Figure | null = winners.some((claim) => claim.figure === 'bingo')
    ? 'bingo'
    : winners.some((claim) => claim.figure === 'line')
      ? 'line'
      : null;
  if (figure === null) {
    return null;
  }
  const ofFigure = winners.filter((claim) => claim.figure === figure);
  return { figure, won: ofFigure.some((claim) => claim.player === view.me), winners: ofFigure };
}
