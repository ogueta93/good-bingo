import type { CardView } from '../lib/protocol/CardView';
import type { ClaimView } from '../lib/protocol/ClaimView';
import type { Figure } from '../lib/protocol/Figure';
import type { SessionView } from '../lib/protocol/SessionView';
import { nicknameOf } from './nickname';
import { prizesByPlayer, type CardPrize } from './payouts';
import { ROUNDING_STEP_CENTS } from './prize-pool';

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
  readonly chance: number | null;
}

export interface Standings {
  readonly figure: Figure;
  readonly rows: readonly StandingRow[];
}

export function standings(view: SessionView, limit = STANDINGS_SIZE): Standings {
  const figure: Figure = view.public.game.lineOpen ? 'line' : 'bingo';
  const other: Figure = figure === 'line' ? 'bingo' : 'line';
  const probabilities = view.public.probabilities;
  const chances = probabilities ? (figure === 'line' ? probabilities.line : probabilities.bingo) : null;
  const chanceOf = (player: number) => chances?.find((entry) => entry.player === player)?.percent ?? null;
  const rows = view.public.players
    .filter((player) => player.paid && player.cards > 0)
    .map((player) => ({ player, chance: chanceOf(player.id) }))
    .sort(
      (a, b) =>
        (b.chance ?? -1) - (a.chance ?? -1) ||
        b.player.progress[figure] - a.player.progress[figure] ||
        b.player.progress[other] - a.player.progress[other] ||
        a.player.nickname.localeCompare(b.player.nickname),
    )
    .slice(0, limit)
    .map(({ player, chance }) => ({ player: player.id, nickname: player.nickname, chance }));
  return { figure, rows };
}

export function chanceLabel(chance: number | null): string {
  if (chance === null) return '-';
  if (chance > 0 && chance < 1) return '<1%';
  return `${Math.round(chance)}%`;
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

export function winningMarks(view: SessionView, card: CardView, figure: Figure): number[] {
  const game = view.public.game;
  const claim = game.claims.find((known) => known.card === card.id && known.figure === figure && known.status === 'won');
  const drawn = new Set(claim ? game.drawn.slice(0, claim.position) : game.drawn);
  const rows = card.layout.map((row) => row.filter((number): number is number => number !== null));
  if (figure === 'bingo') return rows.flat().filter((number) => drawn.has(number));
  return rows.filter((row) => row.every((number) => drawn.has(number))).flat();
}

export interface ClaimCall {
  readonly figure: Figure;
  readonly nicknames: readonly string[];
}

export interface WinnerPrize {
  readonly player: number;
  readonly nickname: string;
  readonly cards: readonly number[];
  readonly amountCents: number;
}

export function claimCalls(view: SessionView): ClaimCall[] {
  const pending = pendingClaimants(view);
  return FIGURES.map((figure) => ({
    figure,
    nicknames: unique(pending.filter(({ claim }) => claim.figure === figure).map(({ nickname }) => nickname)),
  })).filter((call) => call.nicknames.length > 0);
}

export function winnerPrizes(view: SessionView, figure: Figure): WinnerPrize[] {
  return prizesByPlayer(cardPrizes(view, figure)).map(({ cards, player, amountCents }) => ({
    player,
    nickname: nicknameOf(view, player),
    cards,
    amountCents,
  }));
}

function cardPrizes(view: SessionView, figure: Figure): CardPrize[] {
  const game = view.public.game;
  return game.settlement
    ? game.settlement.payouts.filter((payout) => payout.figure === figure)
    : wonClaimsWithShare(view, figure);
}

export function cardPrizeCents(view: SessionView, figure: Figure): ReadonlyMap<number, number> {
  return new Map(cardPrizes(view, figure).map(({ card, amountCents }) => [card, amountCents]));
}

export function isPaidPerCard(prizes: readonly WinnerPrize[]): boolean {
  return prizes.length > 1 && prizes.some((prize) => prize.amountCents !== prizes[0]?.amountCents);
}

function wonClaimsWithShare(view: SessionView, figure: Figure) {
  const { game, config } = view.public;
  const won = game.claims.filter((claim) => claim.figure === figure && claim.status === 'won');
  const percentage = figure === 'line' ? config.linePercentage : config.bingoPercentage;
  const prize = Math.floor((game.prizePoolCents * percentage) / 100);
  const share = won.length > 0 ? Math.floor(prize / won.length) : 0;
  const shares = won.map(({ card, player }) => ({ figure, card, player, amountCents: share }));
  return config.rounding ? roundedPerPlayer(shares) : shares;
}

function roundedPerPlayer(shares: readonly CardPrize[]): CardPrize[] {
  const byPlayer = new Map<number, CardPrize[]>();
  for (const share of [...shares].sort((a, b) => a.card - b.card)) {
    byPlayer.set(share.player, [...(byPlayer.get(share.player) ?? []), share]);
  }
  return [...byPlayer.values()].flatMap((cards) => {
    const earned = cards.reduce((total, card) => total + card.amountCents, 0);
    const rounded = earned - (earned % ROUNDING_STEP_CENTS);
    const each = Math.floor(rounded / cards.length);
    const remainder = rounded - each * cards.length;
    return cards.map((card, index) => ({ ...card, amountCents: index === 0 ? each + remainder : each }));
  });
}

export function unique(names: readonly string[]): string[] {
  return [...new Set(names)];
}
