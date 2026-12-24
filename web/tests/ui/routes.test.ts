import { act } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import { router } from '../../src/ui/router/router.svelte';
import { formatRoute, parseRoute, siteLink, type Route } from '../../src/ui/router/routes';
import { currentAddress } from '../support/app';

const SITE = 'https://user.github.io';
const PROJECT = '/good-bingo/';

const read = (address: string, base?: string) => parseRoute(new URL(address, SITE), base);

const ROUTES: Route[] = [
  { name: 'entry', notice: null },
  { name: 'entry', notice: 'lostAccess' },
  { name: 'join', gameCode: 'ABC123', role: 'player', linkCode: null },
  { name: 'join', gameCode: 'ABC123', role: 'display', linkCode: null },
  { name: 'join', gameCode: 'ABC123', role: 'player', linkCode: 'X7K' },
  { name: 'join', gameCode: 'ABC123', role: 'host', linkCode: null, hostCode: 'HOSTCODE' },
  { name: 'role', role: 'player', gameCode: 'ABC123' },
  { name: 'role', role: 'host', gameCode: 'ABC123', tab: 'players' },
];

describe('routes', () => {
  it('read every kind of address', () => {
    expect(read('/')).toEqual({ name: 'entry', notice: null });
    expect(read('/?notice=lostAccess')).toEqual({ name: 'entry', notice: 'lostAccess' });
    expect(read('/join/abc123')).toEqual({ name: 'join', gameCode: 'ABC123', role: 'player', linkCode: null });
    expect(read('/join/abc123?as=host')).toMatchObject({ role: 'host' });
    expect(read('/join/abc123#link=x7k')).toMatchObject({ linkCode: 'X7K' });
    expect(read('/play/abc123')).toEqual({ name: 'role', role: 'player', gameCode: 'ABC123' });
    expect(read('/display/abc123')).toMatchObject({ role: 'display' });
    expect(read('/host/abc123/?tab=players')).toMatchObject({ role: 'host', tab: 'players' });
  });

  it('send unknown addresses to the entry screen', () => {
    for (const address of ['/nowhere', '/play', '/join', '/?notice=other', '/index.html']) {
      expect(read(address)).toEqual({ name: 'entry', notice: null });
    }
    expect(read('/host/ABC123', PROJECT)).toEqual({ name: 'entry', notice: null });
  });

  it('treat an unknown join role as a player', () => {
    expect(read('/join/abc123?as=admin')).toMatchObject({ role: 'player' });
  });

  it.each(['/', PROJECT])('write addresses under %s that read back the same', (base) => {
    for (const route of ROUTES) {
      expect(read(formatRoute(route, base), base)).toEqual(route);
    }
    expect(formatRoute({ name: 'role', role: 'host', gameCode: 'ABC123' }, base)).toBe(`${base}host/ABC123`);
  });

  it('still read the former addresses', () => {
    expect(read('/#/join/abc123?as=host&host=hostcode')).toMatchObject({ role: 'host', hostCode: 'HOSTCODE' });
    expect(read('/good-bingo/#/join/abc123?link=x7k', PROJECT)).toMatchObject({ gameCode: 'ABC123', linkCode: 'X7K' });
    expect(read('/#/host/abc123?tab=game')).toMatchObject({ name: 'role', role: 'host', tab: 'game' });
  });

  it('keep secret codes out of what the web server receives', () => {
    const links = [
      siteLink({ name: 'join', gameCode: 'ABC123', role: 'player', linkCode: 'X7K' }, { origin: SITE }),
      siteLink({ name: 'join', gameCode: 'ABC123', role: 'host', linkCode: null, hostCode: 'HOSTCODE' }, { origin: SITE }),
    ];
    expect(links).toEqual([`${SITE}/join/ABC123#link=X7K`, `${SITE}/join/ABC123?as=host#host=HOSTCODE`]);
  });
});

describe('router', () => {
  afterEach(() => router.replace({ name: 'entry', notice: null }));

  const visit = (address: string) =>
    act(() => {
      window.history.pushState(null, '', address);
      window.dispatchEvent(new PopStateEvent('popstate'));
    });

  it('shows a former address in the new form without adding to the history', async () => {
    const before = window.history.length;
    await visit('/#/host/ABC123?tab=players');
    expect(currentAddress()).toBe('/host/ABC123?tab=players');
    expect(router.current).toMatchObject({ name: 'role', role: 'host', tab: 'players' });
    expect(window.history.length).toBe(before + 1);
  });

  it('adds to the history when going and not when replacing', () => {
    const before = window.history.length;
    router.go({ name: 'role', role: 'display', gameCode: 'ABC123' });
    expect(currentAddress()).toBe('/display/ABC123');
    expect(window.history.length).toBe(before + 1);
    router.replace({ name: 'role', role: 'player', gameCode: 'ABC123' });
    expect(currentAddress()).toBe('/play/ABC123');
    expect(window.history.length).toBe(before + 1);
  });
});
