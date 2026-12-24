import { describe, expect, it } from 'vitest';
import { cleanNickname, isValidNickname, MAX_NICKNAME_LENGTH, nicknameOf } from '../../src/domain/nickname';
import { playerView } from '../support/player-view';
import { playerStats, sessionStats } from '../support/stats';

describe('nicknames', () => {
  it('accepts 1 to 20 characters after trimming', () => {
    expect(cleanNickname('  Ana  ')).toBe('Ana');
    expect(isValidNickname('   ')).toBe(false);
    expect(isValidNickname('x'.repeat(MAX_NICKNAME_LENGTH))).toBe(true);
    expect(isValidNickname('x'.repeat(MAX_NICKNAME_LENGTH + 1))).toBe(false);
  });

  it('counts characters, not code units', () => {
    expect(isValidNickname('🎱'.repeat(MAX_NICKNAME_LENGTH))).toBe(true);
  });

  it('names current players, players who left, and unknown players', () => {
    const view = playerView({
      public: {
        stats: sessionStats({
          gamesPlayed: 1,
          playerRanking: [playerStats({ player: 9, nickname: 'Leo', left: true })],
        }),
      },
    });
    expect(nicknameOf(view, 3)).toBe('Ana');
    expect(nicknameOf(view, 9)).toBe('Leo');
    expect(nicknameOf(view, 42)).toBe('#42');
  });
});
