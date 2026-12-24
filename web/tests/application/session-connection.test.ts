import { describe, expect, it } from 'vitest';
import {
  FIRST_RETRY_MS,
  MAX_RETRY_MS,
  MAX_SILENCE_MS,
  REPLY_TIMEOUT_MS,
  SessionConnection,
} from '../../src/application/session-connection';
import { failureOf } from '../../src/application/failure';
import type { ConnectionStatus } from '../../src/application/session-connection';
import {
  FakeSignals,
  FakeTimer,
  FakeTransport,
  MemoryAccessStore,
  access,
  startingView,
} from '../support/fakes';

const PROTOCOL_VERSION = 7;
const ONLY_THE_SILENCE_WATCH = 1;

function setup() {
  const transport = new FakeTransport();
  const timer = new FakeTimer();
  const signals = new FakeSignals();
  const mine = access({ token: 'token-1' });
  const other = access({ gameCode: 'OTHER1', token: 'token-2' });
  const accesses = new MemoryAccessStore([mine, other]);
  const connection = new SessionConnection(mine, {
    transport,
    accesses,
    signals,
    timer,
    protocolVersion: PROTOCOL_VERSION,
  });
  const statuses: ConnectionStatus['kind'][] = [];
  connection.status.subscribe((status) => statuses.push(status.kind));
  return { transport, timer, signals, accesses, connection, statuses, other };
}

function authenticate(transport: FakeTransport): void {
  transport.latest.open();
  transport.latest.receive({ type: 'snapshot', view: startingView('diego') });
}

function connected() {
  const context = setup();
  context.connection.start();
  authenticate(context.transport);
  return context;
}

describe('SessionConnection', () => {
  it('introduces itself with the protocol version and the stored token', () => {
    const { transport, connection } = setup();
    connection.start();
    transport.latest.open();
    expect(transport.latest.sent).toEqual([
      { type: 'hello', protocolVersion: PROTOCOL_VERSION, token: 'token-1' },
    ]);
    expect(connection.status.current.kind).toBe('connecting');
  });

  it('is connected once the first view arrives and then follows events', () => {
    const { transport, connection } = connected();
    expect(connection.status.current.kind).toBe('connected');
    expect(connection.state.current?.view).toEqual(startingView('diego'));
    transport.latest.receive({ type: 'event', event: { type: 'sessionClosed', gala: null } });
    expect(connection.state.current?.view.public.closed).toBe(true);
  });

  it('resolves and rejects commands by their request id', async () => {
    const { transport, connection, timer } = connected();
    const accepted = connection.send({ type: 'drawBall' });
    const rejected = connection.send({ type: 'pause' });
    const [first, second] = transport.latest.sent.slice(1);
    expect(first).toEqual({ type: 'command', requestId: 1, command: { type: 'drawBall' } });
    expect(second).toMatchObject({ requestId: 2 });

    transport.latest.receive({ type: 'rejected', requestId: 2, code: 'forbidden', message: '' });
    transport.latest.receive({ type: 'accepted', requestId: 1 });

    await expect(accepted).resolves.toBeUndefined();
    await expect(rejected.catch(failureOf)).resolves.toEqual({ kind: 'server', code: 'forbidden' });
    expect(timer.pending).toBe(ONLY_THE_SILENCE_WATCH);
  });

  it('fails a command that gets no reply in time', async () => {
    const { connection, timer } = connected();
    const command = connection.send({ type: 'drawBall' });
    timer.advance(REPLY_TIMEOUT_MS);
    await expect(command.catch(failureOf)).resolves.toEqual({ kind: 'connection' });
  });

  it('reconnects when a command gets no reply', async () => {
    const { transport, connection, timer } = connected();
    const command = connection.send({ type: 'drawBall' });
    timer.advance(REPLY_TIMEOUT_MS);
    await expect(command).rejects.toBeDefined();
    expect(connection.status.current.kind).toBe('reconnecting');
    timer.advance(FIRST_RETRY_MS);
    expect(transport.sockets).toHaveLength(2);
    authenticate(transport);
    expect(connection.status.current.kind).toBe('connected');
  });

  it('reconnects when the server goes silent', () => {
    const { transport, connection, timer } = connected();
    timer.advance(MAX_SILENCE_MS - 1);
    expect(connection.status.current.kind).toBe('connected');
    timer.advance(1);
    expect(connection.status.current.kind).toBe('reconnecting');
    timer.advance(FIRST_RETRY_MS);
    authenticate(transport);
    expect(connection.status.current.kind).toBe('connected');
  });

  it('stays connected while heartbeats arrive', () => {
    const { transport, connection, timer } = connected();
    const before = connection.state.current;
    for (let beat = 0; beat < 10; beat++) {
      timer.advance(25_000);
      transport.latest.receive({ type: 'heartbeat' });
    }
    expect(connection.status.current.kind).toBe('connected');
    expect(connection.state.current).toBe(before);
    expect(transport.sockets).toHaveLength(1);
  });

  it('stops watching once disposed', () => {
    const { transport, connection, timer } = connected();
    connection.dispose();
    timer.advance(MAX_SILENCE_MS * 2);
    expect(timer.pending).toBe(0);
    expect(transport.sockets).toHaveLength(1);
  });

  it('fails commands at once while not connected', async () => {
    const { connection } = setup();
    connection.start();
    await expect(connection.send({ type: 'drawBall' }).catch(failureOf)).resolves.toEqual({
      kind: 'connection',
    });
  });

  it('fails pending commands when the connection drops', async () => {
    const { transport, connection } = connected();
    const command = connection.send({ type: 'drawBall' });
    transport.latest.drop();
    await expect(command.catch(failureOf)).resolves.toEqual({ kind: 'connection' });
  });

  it('waits longer after each failed attempt, up to a limit', () => {
    const { transport, timer, connection } = setup();
    connection.start();
    const waits: number[] = [];
    for (let attempt = 0; attempt < 7; attempt++) {
      const opened = transport.sockets.length;
      transport.latest.drop();
      let waited = 0;
      while (transport.sockets.length === opened) {
        timer.advance(1_000);
        waited += 1_000;
      }
      waits.push(waited);
    }
    expect(waits).toEqual([
      FIRST_RETRY_MS,
      2_000,
      4_000,
      8_000,
      16_000,
      MAX_RETRY_MS,
      MAX_RETRY_MS,
    ]);
    expect(connection.status.current.kind).toBe('reconnecting');
  });

  it('starts waiting from the shortest delay again after reconnecting', () => {
    const { transport, timer, connection } = connected();
    transport.latest.drop();
    timer.advance(FIRST_RETRY_MS);
    transport.latest.drop();
    timer.advance(2_000);
    authenticate(transport);
    expect(connection.status.current.kind).toBe('connected');

    const opened = transport.sockets.length;
    transport.latest.drop();
    timer.advance(FIRST_RETRY_MS);
    expect(transport.sockets.length).toBe(opened + 1);
  });

  it('retries at once when the network or the page comes back', () => {
    const { transport, timer, signals, connection } = connected();
    transport.latest.drop();
    transport.latest.drop();
    const opened = transport.sockets.length;
    signals.recover();
    expect(transport.sockets.length).toBe(opened + 1);
    expect(timer.pending).toBe(ONLY_THE_SILENCE_WATCH);
    signals.recover();
    expect(transport.sockets.length).toBe(opened + 1);
    expect(connection.status.current.kind).toBe('reconnecting');
  });

  it('forgets only its own access when the token is no longer valid', () => {
    for (const code of ['invalid_token', 'token_revoked'] as const) {
      const { transport, accesses, connection, timer, other } = setup();
      connection.start();
      transport.latest.open();
      transport.latest.receive({ type: 'rejected', requestId: null, code, message: '' });
      expect(connection.status.current).toEqual({ kind: 'ended', reason: 'lostAccess' });
      expect(accesses.all()).toEqual([other]);
      expect(transport.latest.closed).toBe(true);
      timer.advance(MAX_RETRY_MS);
      expect(transport.sockets).toHaveLength(1);
    }
  });

  it('stops when the site is older than the server', () => {
    const { transport, accesses, connection } = setup();
    connection.start();
    transport.latest.open();
    transport.latest.receive({ type: 'rejected', requestId: null, code: 'unsupported_version', message: '' });
    expect(connection.status.current).toEqual({ kind: 'ended', reason: 'outdated' });
    expect(accesses.all()).toHaveLength(2);
  });

  it('reconnects when the greeting fails for another reason', () => {
    const { transport, connection } = setup();
    connection.start();
    transport.latest.open();
    transport.latest.receive({ type: 'rejected', requestId: null, code: 'internal_error', message: '' });
    expect(connection.status.current.kind).toBe('reconnecting');
  });

  it('forgets its access and stops when leaving', () => {
    const { transport, accesses, connection, signals, statuses, other } = connected();
    connection.leave();
    expect(connection.status.current).toEqual({ kind: 'ended', reason: 'left' });
    expect(statuses).toEqual(['connecting', 'connected', 'ended']);
    expect(accesses.all()).toEqual([other]);
    expect(transport.latest.closed).toBe(true);
    expect(signals.listening).toBe(false);
  });

  it('leaves the session after the acknowledgement', async () => {
    const { transport, accesses, connection, other } = connected();
    const leaving = connection.leaveSession({ type: 'removePlayer', player: 3 });
    expect(transport.latest.sent.at(-1)).toEqual({
      type: 'command',
      requestId: 1,
      command: { type: 'removePlayer', player: 3 },
    });
    transport.latest.receive({ type: 'accepted', requestId: 1 });
    await leaving;
    expect(connection.status.current).toEqual({ kind: 'ended', reason: 'left' });
    expect(accesses.all()).toEqual([other]);
  });

  it('ends as left when the revocation arrives before the acknowledgement', async () => {
    const { transport, accesses, connection, other } = connected();
    const leaving = connection.leaveSession({ type: 'removePlayer', player: 3 });
    transport.latest.receive({ type: 'rejected', requestId: null, code: 'token_revoked', message: '' });
    await expect(leaving).resolves.toBeUndefined();
    expect(connection.status.current).toEqual({ kind: 'ended', reason: 'left' });
    expect(accesses.all()).toEqual([other]);
  });

  it('stays connected when leaving the session is refused', async () => {
    const { transport, accesses, connection } = connected();
    const leaving = connection.leaveSession({ type: 'removePlayer', player: 3 });
    transport.latest.receive({ type: 'rejected', requestId: 1, code: 'forbidden', message: '' });
    await expect(leaving).rejects.toBeDefined();
    expect(connection.status.current.kind).toBe('connected');
    expect(accesses.all()).toHaveLength(2);
    transport.latest.receive({ type: 'rejected', requestId: null, code: 'token_revoked', message: '' });
    expect(connection.status.current).toEqual({ kind: 'ended', reason: 'lostAccess' });
  });

  it('ignores a socket it already replaced', () => {
    const { transport, timer, connection } = connected();
    const old = transport.latest;
    transport.latest.drop();
    timer.advance(FIRST_RETRY_MS);
    old.receive({ type: 'event', event: { type: 'sessionClosed', gala: null } });
    old.drop();
    expect(connection.state.current?.view.public.closed).toBe(false);
    expect(timer.pending).toBe(ONLY_THE_SILENCE_WATCH);
  });
});
