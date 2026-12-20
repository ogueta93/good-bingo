import { describe, expect, it } from 'vitest';
import type { SessionApi } from '../../src/application/ports';
import type { JoinRequest } from '../../src/lib/protocol/JoinRequest';
import { SessionEntry } from '../../src/application/session-entry';
import { FakeTimer, MemoryAccessStore } from '../support/fakes';

function setup() {
  const requests: JoinRequest[] = [];
  const api: SessionApi = {
    create: async () => ({ gameCode: 'new001', token: 'host-token', hostCode: 'HOSTCODE' }),
    join: async (request) => {
      requests.push(request);
      return { role: request.role, token: `${request.role}-token`, player: request.role === 'player' ? 4 : null };
    },
  };
  const timer = new FakeTimer();
  timer.advance(42);
  const accesses = new MemoryAccessStore();
  return { entry: new SessionEntry(api, accesses, timer), accesses, requests };
}

describe('SessionEntry', () => {
  it('remembers the host access of a created session', async () => {
    const { entry, accesses } = setup();
    const created = await entry.create({ priceCents: 100, linePercentage: 20, bingoPercentage: 70, series: 10, currency: 'eur', rounding: true });
    expect(created).toEqual({ gameCode: 'NEW001', role: 'host', token: 'host-token', player: null, savedAt: 42 });
    expect(accesses.all()).toEqual([created]);
  });

  it('sends normalized codes and a trimmed nickname', async () => {
    const { entry, requests } = setup();
    await entry.join({ role: 'player', gameCode: ' abc123 ', nickname: '  Ana ' });
    await entry.join({ role: 'host', gameCode: 'abc123', hostCode: ' hostcode ' });
    await entry.join({ role: 'player', gameCode: 'abc123', linkCode: 'link1' });
    await entry.join({ role: 'display', gameCode: 'abc123' });
    expect(requests).toEqual([
      { code: 'ABC123', role: 'player', nickname: 'Ana', hostCode: null, linkCode: null },
      { code: 'ABC123', role: 'host', nickname: null, hostCode: 'HOSTCODE', linkCode: null },
      { code: 'ABC123', role: 'player', nickname: null, hostCode: null, linkCode: 'LINK1' },
      { code: 'ABC123', role: 'display', nickname: null, hostCode: null, linkCode: null },
    ]);
  });

  it('keeps one access per role of the same game', async () => {
    const { entry } = setup();
    await entry.join({ role: 'player', gameCode: 'abc123', nickname: 'Ana' });
    const joined = await entry.join({ role: 'display', gameCode: 'abc123' });
    await entry.join({ role: 'display', gameCode: 'ABC123' });
    expect(entry.stored().map((stored) => stored.role)).toEqual(['display', 'player']);
    expect(joined.player).toBeNull();
  });
});
