import type { ClaimStatus } from '../lib/protocol/ClaimStatus';
import type { ClaimView } from '../lib/protocol/ClaimView';
import type { Figure } from '../lib/protocol/Figure';
import type { SessionView } from '../lib/protocol/SessionView';

export interface CardClaim {
  readonly figure: Figure;
  readonly status: ClaimStatus;
}

export interface FigureAnnouncement {
  readonly figure: Figure;
  readonly won: boolean;
  readonly winners: readonly ClaimView[];
}

export function claimsOfCard(view: SessionView, card: number): CardClaim[] {
  return view.public.game.claims
    .filter((claim) => claim.card === card && claim.player === view.me)
    .map(({ figure, status }) => ({ figure, status }));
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
