import { describe, expect, it } from 'vitest';
import { formatRoute, parseRoute, type Route } from '../../src/ui/router/routes';

describe('routes', () => {
  it('read every kind of address', () => {
    expect(parseRoute('')).toEqual({ name: 'entry', notice: null });
    expect(parseRoute('#/?notice=lostAccess')).toEqual({ name: 'entry', notice: 'lostAccess' });
    expect(parseRoute('#/join/abc123')).toEqual({ name: 'join', gameCode: 'ABC123', role: 'player', linkCode: null });
    expect(parseRoute('#/join/abc123?as=host')).toMatchObject({ role: 'host' });
    expect(parseRoute('#/join/abc123?link=x7k')).toMatchObject({ linkCode: 'X7K' });
    expect(parseRoute('#/play/abc123')).toEqual({ name: 'role', role: 'player', gameCode: 'ABC123' });
    expect(parseRoute('#/display/abc123')).toMatchObject({ role: 'display' });
    expect(parseRoute('#/host/abc123')).toMatchObject({ role: 'host' });
  });

  it('send unknown addresses to the entry screen', () => {
    for (const hash of ['#/nowhere', '#/play', '#/join', '#/?notice=other']) {
      expect(parseRoute(hash)).toEqual({ name: 'entry', notice: null });
    }
  });

  it('treat an unknown join role as a player', () => {
    expect(parseRoute('#/join/abc123?as=admin')).toMatchObject({ role: 'player' });
  });

  it('write addresses that read back the same', () => {
    const routes: Route[] = [
      { name: 'entry', notice: null },
      { name: 'entry', notice: 'lostAccess' },
      { name: 'join', gameCode: 'ABC123', role: 'player', linkCode: null },
      { name: 'join', gameCode: 'ABC123', role: 'display', linkCode: null },
      { name: 'join', gameCode: 'ABC123', role: 'player', linkCode: 'X7K' },
      { name: 'role', role: 'player', gameCode: 'ABC123' },
      { name: 'role', role: 'host', gameCode: 'ABC123' },
    ];
    for (const route of routes) {
      expect(parseRoute(formatRoute(route))).toEqual(route);
    }
    expect(formatRoute({ name: 'role', role: 'player', gameCode: 'ABC123' })).toBe('#/play/ABC123');
  });
});
