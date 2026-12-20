import type { Figure } from '../lib/protocol/Figure';
import type { SessionView } from '../lib/protocol/SessionView';

export function paidCards(view: SessionView): number {
  return view.public.players.filter((player) => player.paid).reduce((total, player) => total + player.cards, 0);
}

export function prizePoolCents(view: SessionView): number {
  const game = view.public.game;
  return game.phase === 'cardSelection' ? paidCards(view) * view.public.config.priceCents : game.prizePoolCents;
}

export function extraPotCents(view: SessionView): number {
  return view.public.game.phase === 'cardSelection' ? view.public.game.extraPotCents : 0;
}

export const ROUNDING_STEP_CENTS = 5;

export function figurePrizeCents(view: SessionView, figure: Figure): number {
  const { linePercentage, bingoPercentage, rounding } = view.public.config;
  const percentage = figure === 'line' ? linePercentage : bingoPercentage;
  const prize = Math.floor(((prizePoolCents(view) + extraPotCents(view)) * percentage) / 100);
  return rounding ? prize - (prize % ROUNDING_STEP_CENTS) : prize;
}

export function isLineClaimed(view: SessionView): boolean {
  const { claims, settlement } = view.public.game;
  return (
    claims.some((claim) => claim.figure === 'line' && claim.status === 'won') ||
    (settlement?.payouts.some((payout) => payout.figure === 'line') ?? false)
  );
}
