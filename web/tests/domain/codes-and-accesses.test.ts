import { describe, expect, it } from 'vitest';
import { normalizeCode } from '../../src/domain/codes';
import {
  findAccess,
  forgetAccess,
  isRole,
  newestFirst,
  rememberAccess,
} from '../../src/domain/access';
import { access } from '../support/fakes';

describe('codes', () => {
  it('ignores surrounding spaces and letter case', () => {
    expect(normalizeCode('  abc12x ')).toBe('ABC12X');
  });
});

describe('stored accesses', () => {
  it('keeps one access per game and role, replacing the older one', () => {
    const first = access({ token: 'old', savedAt: 1 });
    const replaced = rememberAccess([first], access({ gameCode: 'abc123', token: 'new', savedAt: 2 }));
    expect(replaced).toEqual([access({ token: 'new', savedAt: 2 })]);
  });

  it('keeps accesses to the same game with other roles', () => {
    const stored = rememberAccess([access()], access({ role: 'display', player: null }));
    expect(stored).toHaveLength(2);
    expect(findAccess(stored, ' abc123', 'display')?.role).toBe('display');
    expect(findAccess(stored, 'ABC123', 'host')).toBeUndefined();
  });

  it('forgets only the access of the given game and role', () => {
    const stored = [access(), access({ role: 'host', player: null }), access({ gameCode: 'ZZZ999' })];
    expect(forgetAccess(stored, 'abc123', 'player')).toEqual([stored[1], stored[2]]);
  });

  it('lists the most recently saved first', () => {
    const older = access({ gameCode: 'OLD111', savedAt: 1 });
    const newer = access({ gameCode: 'NEW222', savedAt: 5 });
    expect(newestFirst([older, newer])).toEqual([newer, older]);
  });

  it('recognises only the three roles', () => {
    expect(['display', 'host', 'player'].every(isRole)).toBe(true);
    expect(isRole('admin')).toBe(false);
    expect(isRole(3)).toBe(false);
  });
});
