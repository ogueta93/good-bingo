import type { CardStatsView } from '../lib/protocol/CardStatsView';
import type { FigureLeaderView } from '../lib/protocol/FigureLeaderView';
import type { PlayerStatsView } from '../lib/protocol/PlayerStatsView';
import type { StatsView } from '../lib/protocol/StatsView';

export const NUMBERS = 90;

export const NO_STATS: StatsView = {
  gamesPlayed: 0,
  totalPoolsCents: 0,
  totalPrizesCents: 0,
  hostShareCents: 0,
  cardRanking: [],
  playerRanking: [],
  biggestPoolCents: 0,
  averagePoolCents: 0,
  fastestGame: null,
  slowestGame: null,
  averageLineBallsTenths: null,
  averageBingoBallsTenths: null,
  numberDraws: Array.from({ length: NUMBERS }, () => 0),
  lineLeader: null,
  bingoLeader: null,
};

export interface NumberDraws {
  readonly number: number;
  readonly draws: number;
}

export interface Leader {
  readonly nickname: string;
  readonly count: number;
}

export function hasResults(stats: StatsView): boolean {
  return stats.gamesPlayed > 0;
}

function numbersWithDraws(stats: StatsView): NumberDraws[] {
  return stats.numberDraws.map((draws, index) => ({ number: index + 1, draws }));
}

export function mostDrawn(stats: StatsView, limit: number): NumberDraws[] {
  return numbersWithDraws(stats)
    .sort((a, b) => b.draws - a.draws || a.number - b.number)
    .slice(0, limit);
}

export function leastDrawn(stats: StatsView, limit: number): NumberDraws[] {
  return numbersWithDraws(stats)
    .sort((a, b) => a.draws - b.draws || a.number - b.number)
    .slice(0, limit);
}

/** The players who won the most money, leaving out those who won nothing. */
export function topWinners(stats: StatsView, limit: number): PlayerStatsView[] {
  return stats.playerRanking.filter((entry) => entry.totalWonCents > 0).slice(0, limit);
}

export function topCards(stats: StatsView, limit: number): CardStatsView[] {
  return stats.cardRanking.filter((card) => card.linesWon + card.bingosWon > 0).slice(0, limit);
}

export function playerStatsOf(stats: StatsView, player: number | null): PlayerStatsView | null {
  return stats.playerRanking.find((entry) => entry.player === player) ?? null;
}

export function leaderOf(stats: StatsView, leader: FigureLeaderView | null): Leader | null {
  if (!leader) return null;
  const nickname = playerStatsOf(stats, leader.player)?.nickname;
  return nickname === undefined ? null : { nickname, count: leader.count };
}

export function formatTenths(tenths: number, locale: string): string {
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(tenths / 10);
}
