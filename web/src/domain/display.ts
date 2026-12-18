import type { CardView } from '../lib/protocol/CardView';
import type { ClaimView } from '../lib/protocol/ClaimView';
import type { Figure } from '../lib/protocol/Figure';
import type { SessionView } from '../lib/protocol/SessionView';
import { nicknameOf } from './nickname';

export const STANDINGS_SIZE = 10;

export interface Claimant {
  readonly claim: ClaimView;
  readonly nickname: string;
}

export interface WinningCard {
  readonly card: CardView;
  readonly player: number;
  readonly nickname: string;
}

export interface FigureWinners {
  readonly figure: Figure;
  readonly cards: readonly WinningCard[];
}

const FIGURES: readonly Figure[] = ['line', 'bingo'];

export interface StandingRow {
  readonly player: number;
  readonly nickname: string;
  readonly percent: number;
}

export interface Standings {
  readonly figure: Figure;
  readonly rows: readonly StandingRow[];
}

export function standings(view: SessionView, limit = STANDINGS_SIZE): Standings {
  const figure: Figure = view.public.game.lineOpen ? 'line' : 'bingo';
  const other: Figure = figure === 'line' ? 'bingo' : 'line';
  const rows = view.public.players
    .filter((player) => !player.resting && player.cards > 0)
    .sort(
      (a, b) =>
        b.progress[figure] - a.progress[figure] ||
        b.progress[other] - a.progress[other] ||
        a.nickname.localeCompare(b.nickname),
    )
    .slice(0, limit)
    .map((player) => ({ player: player.id, nickname: player.nickname, percent: Math.round(player.progress[figure]) }));
  return { figure, rows };
}

export function pendingClaimants(view: SessionView): Claimant[] {
  return view.public.game.claims
    .filter((claim) => claim.status === 'pending')
    .map((claim) => ({ claim, nickname: nicknameOf(view, claim.player) }));
}

export function winningCardsByFigure(view: SessionView): FigureWinners[] {
  const game = view.public.game;
  const winners = (figure: Figure): { card: number; player: number }[] =>
    game.settlement
      ? game.settlement.payouts.filter((payout) => payout.figure === figure)
      : game.claims.filter((claim) => claim.figure === figure && claim.status === 'won');
  return FIGURES.map((figure) => ({
    figure,
    cards: winners(figure).flatMap(({ card, player }) => {
      const found = game.winningCards.find((winning) => winning.id === card);
      return found ? [{ card: found, player, nickname: nicknameOf(view, player) }] : [];
    }),
  })).filter((entry) => entry.cards.length > 0);
}
