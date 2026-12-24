import { NO_STATS } from '../domain/session-stats';
import type { PlayerStatsView } from '../lib/protocol/PlayerStatsView';
import type { StatsView } from '../lib/protocol/StatsView';
import type { SandboxPlayer } from './world';

interface MadeUpResult {
  readonly lines: number;
  readonly bingos: number;
  readonly wonCents: number;
  readonly biggestCents: number;
}

const RESULTS: readonly MadeUpResult[] = [
  { lines: 1, bingos: 2, wonCents: 2400, biggestCents: 1050 },
  { lines: 2, bingos: 0, wonCents: 900, biggestCents: 450 },
  { lines: 0, bingos: 1, wonCents: 900, biggestCents: 900 },
  { lines: 1, bingos: 0, wonCents: 300, biggestCents: 300 },
];

const PRICE_CENTS = 100;

/** Made-up but consistent statistics after `games` games, for previewing the statistics screens. */
export function madeUpStats(table: readonly SandboxPlayer[], games: number): StatsView {
  const players = table.map((player, index) => {
    const result = RESULTS[index] ?? { lines: 0, bingos: 0, wonCents: 0, biggestCents: 0 };
    const cards = player.cards.length * games;
    return { player, result, cards, spentCents: cards * PRICE_CENTS };
  });
  const ranking: PlayerStatsView[] = players
    .map(({ player, result, cards, spentCents }) => ({
      player: player.id,
      nickname: player.nickname,
      left: false,
      gamesPlayed: games,
      cardsPlayed: cards,
      totalSpentCents: spentCents,
      linesWon: result.lines,
      bingosWon: result.bingos,
      totalWonCents: result.wonCents,
      netBalanceCents: result.wonCents - spentCents,
      position: 0,
      biggestPrizeCents: result.wonCents > 0 ? result.biggestCents : null,
      bestCard: result.wonCents > 0 ? { card: player.cards[0]!.id, wonCents: result.wonCents } : null,
    }))
    .sort((a, b) => b.totalWonCents - a.totalWonCents || a.player - b.player);
  const positioned = ranking.map((entry) => ({
    ...entry,
    position: 1 + ranking.filter((other) => other.totalWonCents > entry.totalWonCents).length,
  }));
  const poolsCents = players.reduce((total, { spentCents }) => total + spentCents, 0);
  const prizesCents = positioned.reduce((total, entry) => total + entry.totalWonCents, 0);
  const cardRanking = positioned
    .filter((entry) => entry.bestCard)
    .map((entry) => ({
      card: entry.bestCard!.card,
      gamesPlayed: games,
      linesWon: entry.linesWon,
      bingosWon: entry.bingosWon,
      totalWonCents: entry.totalWonCents,
    }))
    .sort((a, b) => b.linesWon + b.bingosWon - (a.linesWon + a.bingosWon) || a.card - b.card);
  return {
    ...NO_STATS,
    gamesPlayed: games,
    totalPoolsCents: poolsCents,
    totalPrizesCents: prizesCents,
    hostShareCents: poolsCents - prizesCents,
    cardRanking,
    playerRanking: positioned,
    biggestPoolCents: Math.round((poolsCents / games) * 1.2),
    averagePoolCents: Math.round(poolsCents / games),
    fastestGame: { game: 2, balls: 41 },
    slowestGame: { game: 1, balls: 63 },
    averageLineBallsTenths: 143,
    averageBingoBallsTenths: 527,
    numberDraws: NO_STATS.numberDraws.map((_, index) => (index * 37 + 11) % (games + 1)),
    lineLeader: { player: 2, count: 2 },
    bingoLeader: { player: 1, count: 2 },
  };
}
