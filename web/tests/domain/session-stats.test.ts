import { describe, expect, it } from 'vitest';
import {
  formatTenths,
  hasResults,
  leaderOf,
  leastDrawn,
  mostDrawn,
  playerStatsOf,
  topCards,
  topWinners,
} from '../../src/domain/session-stats';
import { numberDraws, playerStats, sessionStats } from '../support/stats';

const ANA = playerStats({ player: 1, nickname: 'Ana', totalWonCents: 900, position: 1 });
const LUIS = playerStats({ player: 2, nickname: 'Luis', totalWonCents: 300, position: 2 });
const RAQUEL = playerStats({ player: 3, nickname: 'Raquel', totalWonCents: 0, position: 3 });

describe('session statistics', () => {
  it('has results once a game has finished', () => {
    expect(hasResults(sessionStats())).toBe(false);
    expect(hasResults(sessionStats({ gamesPlayed: 1 }))).toBe(true);
  });

  it('orders the most drawn numbers by count, then by number', () => {
    const stats = sessionStats({ numberDraws: numberDraws({ 7: 4, 3: 2, 81: 2, 50: 1 }) });
    expect(mostDrawn(stats, 3)).toEqual([
      { number: 7, draws: 4 },
      { number: 3, draws: 2 },
      { number: 81, draws: 2 },
    ]);
  });

  it('includes never drawn numbers among the least drawn', () => {
    const neverDrawn = new Set([3, 81]);
    const counts = Object.fromEntries(Array.from({ length: 90 }, (_, index) => [index + 1, neverDrawn.has(index + 1) ? 0 : 1]));
    expect(leastDrawn(sessionStats({ numberDraws: numberDraws(counts) }), 2)).toEqual([
      { number: 3, draws: 0 },
      { number: 81, draws: 0 },
    ]);
  });

  it('leaves players who won nothing out of the top winners', () => {
    const stats = sessionStats({ playerRanking: [ANA, LUIS, RAQUEL] });
    expect(topWinners(stats, 3).map((entry) => entry.nickname)).toEqual(['Ana', 'Luis']);
  });

  it('leaves cards without prizes out of the top cards', () => {
    const stats = sessionStats({
      cardRanking: [
        { card: 12, gamesPlayed: 2, linesWon: 1, bingosWon: 1, totalWonCents: 800 },
        { card: 4, gamesPlayed: 2, linesWon: 0, bingosWon: 0, totalWonCents: 0 },
      ],
    });
    expect(topCards(stats, 5).map((card) => card.card)).toEqual([12]);
  });

  it('names the figure leaders', () => {
    const stats = sessionStats({ playerRanking: [ANA, LUIS], lineLeader: { player: 2, count: 3 }, bingoLeader: null });
    expect(leaderOf(stats, stats.lineLeader)).toEqual({ nickname: 'Luis', count: 3 });
    expect(leaderOf(stats, stats.bingoLeader)).toBeNull();
    expect(leaderOf(stats, { player: 9, count: 1 })).toBeNull();
  });

  it('finds a player statistics row', () => {
    const stats = sessionStats({ playerRanking: [ANA, LUIS] });
    expect(playerStatsOf(stats, 2)).toBe(LUIS);
    expect(playerStatsOf(stats, null)).toBeNull();
  });

  it('formats tenths of a ball with one decimal at most', () => {
    expect(formatTenths(523, 'es')).toBe('52,3');
    expect(formatTenths(480, 'en')).toBe('48');
  });
});
