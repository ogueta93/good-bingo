import { NO_STATS } from '../../src/domain/session-stats';
import type { PlayerStatsView } from '../../src/lib/protocol/PlayerStatsView';
import type { StatsView } from '../../src/lib/protocol/StatsView';

export function sessionStats(changes: Partial<StatsView> = {}): StatsView {
  return { ...NO_STATS, ...changes };
}

export function playerStats(entry: Pick<PlayerStatsView, 'player' | 'nickname'> & Partial<PlayerStatsView>): PlayerStatsView {
  return {
    left: false,
    gamesPlayed: 1,
    cardsPlayed: 1,
    totalSpentCents: 100,
    linesWon: 0,
    bingosWon: 0,
    totalWonCents: 0,
    netBalanceCents: -100,
    position: 1,
    biggestPrizeCents: null,
    bestCard: null,
    ...entry,
  };
}

export function numberDraws(counts: Readonly<Record<number, number>>): number[] {
  return NO_STATS.numberDraws.map((_, index) => counts[index + 1] ?? 0);
}
