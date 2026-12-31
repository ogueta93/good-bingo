import type { ProbabilitiesView } from '../lib/protocol/ProbabilitiesView';
import type { CardStyle } from '../lib/protocol/CardStyle';
import type { CardView } from '../lib/protocol/CardView';
import type { ClaimView } from '../lib/protocol/ClaimView';
import type { Currency } from '../lib/protocol/Currency';
import type { Figure } from '../lib/protocol/Figure';
import type { GamePhase } from '../lib/protocol/GamePhase';
import type { SessionView } from '../lib/protocol/SessionView';
import type { GalaView } from '../lib/protocol/GalaView';
import type { StatsView } from '../lib/protocol/StatsView';
import type { ViewRole } from '../lib/protocol/ViewRole';
import { NO_STATS } from '../domain/session-stats';
import { card } from './builders';

export interface SandboxPlayer {
  readonly id: number;
  readonly nickname: string;
  readonly cardStyle: CardStyle;
  readonly cards: readonly CardView[];
  readonly resting?: boolean;
  readonly connected?: boolean;
  readonly paid?: boolean;
}

export interface World {
  readonly gameNumber: number;
  readonly phase: GamePhase;
  readonly drawn: readonly number[];
  readonly lineOpen: boolean;
  readonly bingoOpen: boolean;
  readonly claims: readonly ClaimView[];
  readonly players: readonly SandboxPlayer[];
  readonly priceCents: number;
  readonly linePercentage: number;
  readonly bingoPercentage: number;
  readonly currency: Currency;
  readonly rounding?: boolean;
  readonly extraPotCents?: number;
  readonly carryOverCents?: number;
  readonly autoDrawSeconds: number | null;
  readonly playerStageVisible?: boolean;
  readonly me: number;
  readonly stats?: StatsView;
  readonly gala?: GalaView;
  readonly closed?: boolean;
}

export const BASE_WORLD: World = {
  gameNumber: 1,
  phase: 'drawing',
  drawn: [],
  lineOpen: true,
  bingoOpen: true,
  claims: [],
  players: [],
  priceCents: 100,
  linePercentage: 20,
  bingoPercentage: 70,
  currency: 'eur',
  autoDrawSeconds: null,
  me: 1,
};

function hits(numbers: readonly (number | null)[], drawn: ReadonlySet<number>): number {
  return numbers.filter((number) => number !== null && drawn.has(number)).length;
}

function madeUpChances(world: World, drawn: ReadonlySet<number>): ProbabilitiesView {
  const playing = world.players.filter((player) => !player.resting && player.cards.length > 0);
  const chances = (figure: 'line' | 'bingo') => {
    const weights = playing.map((player) => ({ player: player.id, weight: Math.exp(progressOf(player.cards, drawn)[figure] / 12) }));
    const total = weights.reduce((sum, entry) => sum + entry.weight, 0) || 1;
    return weights.map(({ player, weight }) => ({ player, percent: (weight * 100) / total }));
  };
  return { line: world.lineOpen ? chances('line') : null, bingo: chances('bingo') };
}

function progressOf(cards: readonly CardView[], drawn: ReadonlySet<number>): { line: number; bingo: number } {
  const line = Math.max(0, ...cards.flatMap((card) => card.layout.map((row) => (hits(row, drawn) / 5) * 100)));
  const bingo = Math.max(0, ...cards.map((card) => (hits(card.layout.flat(), drawn) / 15) * 100));
  return { line, bingo };
}

const POOL_SIZE = 48;

function availableCards(world: World): CardView[] {
  const held = new Set(cardsOf(world).map((card) => card.id));
  return Array.from({ length: POOL_SIZE }, (_, index) => card(index + 1)).filter((pooled) => !held.has(pooled.id));
}

function cardsOf(world: World): CardView[] {
  return world.players.flatMap((player) => player.cards);
}

function poolOf(world: World): number {
  return cardsOf(world).length * world.priceCents;
}

function payouts(world: World): { card: number; player: number; figure: Figure; amountCents: number }[] {
  const pool = poolOf(world);
  const won = (figure: Figure) => world.claims.filter((claim) => claim.figure === figure && claim.status === 'won');
  const lineWon = won('line');
  const linePrize = Math.floor((pool * world.linePercentage) / 100);
  const lineShare = lineWon.length > 0 ? Math.floor(linePrize / lineWon.length) : 0;
  const lineLeftover = linePrize - lineShare * lineWon.length;
  const bingoWon = won('bingo');
  const bingoPrize = Math.floor((pool * world.bingoPercentage) / 100) + lineLeftover;
  const bingoShare = bingoWon.length > 0 ? Math.floor(bingoPrize / bingoWon.length) : 0;
  const paid = (claims: typeof lineWon, figure: Figure, amountCents: number) =>
    claims.map((claim) => ({ card: claim.card, player: claim.player, figure, amountCents }));
  return [...paid(lineWon, 'line', lineShare), ...paid(bingoWon, 'bingo', bingoShare)];
}

export function viewFor(world: World, role: ViewRole): SessionView {
  const drawn = new Set(world.drawn);
  const finished = world.phase === 'finished';
  const paid = payouts(world);
  const prizes = paid.reduce((sum, payout) => sum + payout.amountCents, 0);
  const wonCards = new Set(world.claims.filter((claim) => claim.status === 'won').map((claim) => claim.card));
  const me = world.players.find((player) => player.id === world.me);
  const ownCard = (card: CardView) => ({
    id: card.id,
    origin: 'pool' as const,
    onPaper: false,
    series: card.series,
    layout: card.layout,
    marks: card.layout.flat().filter((number): number is number => number !== null && drawn.has(number)),
  });
  return {
    role,
    me: role === 'player' ? world.me : null,
    ownCards: role === 'player' && me ? me.cards.map(ownCard) : [],
    host:
      role === 'host'
        ? {
            hostCode: 'SANDBOX00000',
            heldCards: world.players.flatMap((player) => player.cards.map((card) => ({ player: player.id, card: ownCard(card) }))),
            suggestedLine: [],
            suggestedBingo: [],
            linkCodes: world.players.filter((player) => player.id % 2 === 0).map((player) => ({ player: player.id, code: `LINK${player.id}` })),
          }
        : null,
    public: {
      gameCode: 'SANDBX',
      closed: world.closed ?? world.gala !== undefined,
      gala: world.gala ?? null,
      config: {
        priceCents: world.priceCents,
        linePercentage: world.linePercentage,
        bingoPercentage: world.bingoPercentage,
        currency: world.currency,
        rounding: world.rounding ?? false,
      },
      game: {
        number: world.gameNumber,
        phase: world.phase,
        prizePoolCents: poolOf(world),
        extraPotCents: world.phase === 'cardSelection' ? (world.extraPotCents ?? 0) : 0,
        drawn: [...world.drawn],
        lineOpen: world.lineOpen,
        bingoOpen: world.bingoOpen,
        claims: [...world.claims],
        settlement: finished ? { poolCents: poolOf(world), payouts: paid, hostShareCents: poolOf(world) - prizes - (world.carryOverCents ?? 0), carryOverCents: world.carryOverCents ?? 0 } : null,
        winningCards: cardsOf(world).filter((card) => wonCards.has(card.id)),
      },
      autoDraw: {
        intervalSeconds: world.autoDrawSeconds,
        nextDrawAt: world.autoDrawSeconds === null ? null : Date.now() + world.autoDrawSeconds * 1000,
      },
      playerStageVisible: world.playerStageVisible ?? true,
      players: world.players.map((player) => ({
        id: player.id,
        nickname: player.nickname,
        cards: player.cards.length,
        connected: player.connected ?? true,
        resting: player.resting ?? false,
        paid: player.paid ?? (world.phase !== 'cardSelection' && !player.resting),
        linked: true,
        progress: progressOf(player.cards, drawn),
        cardStyle: player.cardStyle,
      })),
      availableCards: world.phase === 'cardSelection' ? availableCards(world) : [],
      probabilities: world.phase === 'drawing' || world.phase === 'paused' ? madeUpChances(world, drawn) : null,
      stats: world.stats ?? { ...NO_STATS, gamesPlayed: world.gameNumber - 1 },
    },
  };
}
