import type { ClaimStatus } from '../lib/protocol/ClaimStatus';
import type { ClaimView } from '../lib/protocol/ClaimView';
import type { Figure } from '../lib/protocol/Figure';
import type { SessionView } from '../lib/protocol/SessionView';
import { isFigureComplete } from './figures';
import { winnerPrizes } from './display';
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
  readonly prizeCents: number;
}

export function wrongMarkCells(
  layout: readonly (readonly (number | null)[])[],
  marks: readonly number[],
  drawn: readonly number[],
): ReadonlySet<string> {
  const marked = new Set(marks);
  const out = new Set(drawn);
  return new Set(
    layout.flatMap((row, rowIndex) =>
      row.flatMap((number, column) =>
        number !== null && marked.has(number) && !out.has(number) ? [`${rowIndex}-${column}`] : [],
      ),
    ),
  );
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

export function cardsUnderReview(view: SessionView): ReadonlySet<number> {
  return new Set(
    view.public.game.claims
      .filter((claim) => claim.player === view.me && claim.status === 'pending')
      .map((claim) => claim.card),
  );
}

export function settledClaimKey(view: SessionView, claim: { readonly id: number }): string {
  return `${view.public.game.number}:${claim.id}`;
}

export function settledClaimKeys(view: SessionView): string[] {
  return view.public.game.claims
    .filter((claim) => claim.player === view.me && claim.status !== 'pending')
    .map((claim) => settledClaimKey(view, claim));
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
  const prizeCents = winnerPrizes(view, figure)
    .filter((prize) => prize.player === view.me)
    .reduce((total, prize) => total + prize.amountCents, 0);
  return { figure, won: ofFigure.some((claim) => claim.player === view.me), winners: ofFigure, prizeCents };
}
