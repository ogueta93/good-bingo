import type { Command } from '../lib/protocol/Command';
import type { ServerMessage } from '../lib/protocol/ServerMessage';
import type { StoredAccess } from '../domain/access';
import {
  applyEvent,
  applyProbabilities,
  fromSnapshot,
  type SessionState,
} from '../domain/session-state';
import { connectionFailure, serverFailure } from './failure';
import { Store, type Observable } from './observable';
import type {
  AccessStore,
  NetworkSignals,
  RealtimeSocket,
  RealtimeTransport,
  Timer,
  TimerHandle,
} from './ports';

export type EndReason = 'lostAccess' | 'outdated' | 'left';

export type ConnectionStatus =
  | { readonly kind: 'connecting' }
  | { readonly kind: 'connected' }
  | { readonly kind: 'reconnecting' }
  | { readonly kind: 'ended'; readonly reason: EndReason };

export interface ConnectionDependencies {
  readonly transport: RealtimeTransport;
  readonly accesses: AccessStore;
  readonly signals: NetworkSignals;
  readonly timer: Timer;
  readonly protocolVersion: number;
}

export const REPLY_TIMEOUT_MS = 10_000;
export const MAX_SILENCE_MS = 60_000;
export const FIRST_RETRY_MS = 1_000;
export const MAX_RETRY_MS = 30_000;

const LOST_ACCESS_CODES = new Set(['invalid_token', 'token_revoked']);

interface PendingRequest {
  readonly resolve: () => void;
  readonly reject: (error: Error) => void;
  readonly timeout: TimerHandle;
}

export class SessionConnection {
  private readonly statusStore = new Store<ConnectionStatus>({ kind: 'connecting' });
  private readonly stateStore = new Store<SessionState | null>(null);
  private readonly pending = new Map<number, PendingRequest>();
  private socket: RealtimeSocket | null = null;
  private authenticated = false;
  private failedAttempts = 0;
  private retry: TimerHandle | null = null;
  private silence: TimerHandle | null = null;
  private nextRequestId = 1;
  private stopListening: (() => void) | null = null;
  private leaving = false;

  constructor(
    readonly access: StoredAccess,
    private readonly deps: ConnectionDependencies,
  ) {}

  get status(): Observable<ConnectionStatus> {
    return this.statusStore;
  }

  get state(): Observable<SessionState | null> {
    return this.stateStore;
  }

  start(): void {
    this.stopListening = this.deps.signals.onRecovered(() => this.retryNow());
    this.open();
  }

  send(command: Command): Promise<void> {
    const socket = this.socket;
    if (socket === null || this.statusStore.current.kind !== 'connected') {
      return Promise.reject(connectionFailure());
    }
    const requestId = this.nextRequestId++;
    return new Promise<void>((resolve, reject) => {
      const timeout = this.deps.timer.after(REPLY_TIMEOUT_MS, () => this.abandonSocket());
      this.pending.set(requestId, { resolve, reject, timeout });
      socket.send({ type: 'command', requestId, command });
    });
  }

  leave(): void {
    this.deps.accesses.remove(this.access.gameCode, this.access.role);
    this.end('left');
  }

  async leaveSession(command: Command): Promise<void> {
    this.leaving = true;
    try {
      await this.send(command);
    } catch (error) {
      if (this.hasLeft()) {
        return;
      }
      this.leaving = false;
      throw error;
    }
    if (!this.hasLeft()) {
      this.leave();
    }
  }

  private hasLeft(): boolean {
    const status = this.statusStore.current;
    return status.kind === 'ended' && status.reason === 'left';
  }

  dispose(): void {
    this.stopListening?.();
    this.stopListening = null;
    this.cancelRetry();
    this.closeSocket();
  }

  private open(): void {
    this.retry = null;
    this.authenticated = false;
    const socket = this.deps.transport.open({
      onOpen: () => {
        if (this.socket === socket) {
          socket.send({
            type: 'hello',
            protocolVersion: this.deps.protocolVersion,
            token: this.access.token,
          });
        }
      },
      onMessage: (message) => {
        if (this.socket === socket) {
          this.receive(message);
        }
      },
      onClose: () => {
        if (this.socket === socket) {
          this.socket = null;
          this.cancelSilence();
          this.connectionLost();
        }
      },
    });
    this.socket = socket;
    this.expectMessage();
  }

  private receive(message: ServerMessage): void {
    this.expectMessage();
    switch (message.type) {
      case 'snapshot':
        this.stateStore.set(fromSnapshot(message.view));
        if (!this.authenticated) {
          this.authenticated = true;
          this.failedAttempts = 0;
          this.statusStore.set({ kind: 'connected' });
        }
        return;
      case 'event':
        this.updateState((state) => applyEvent(state, message.event));
        return;
      case 'probabilities':
        this.updateState((state) => applyProbabilities(state, message));
        return;
      case 'heartbeat':
        return;
      case 'accepted':
        this.settle(message.requestId, null);
        return;
      case 'rejected':
        if (message.requestId !== null) {
          this.settle(message.requestId, serverFailure(message.code));
        } else if (LOST_ACCESS_CODES.has(message.code)) {
          this.deps.accesses.remove(this.access.gameCode, this.access.role);
          this.end(this.leaving ? 'left' : 'lostAccess');
        } else if (message.code === 'unsupported_version') {
          this.end('outdated');
        } else {
          this.abandonSocket();
        }
        return;
    }
  }

  private updateState(change: (state: SessionState) => SessionState): void {
    const state = this.stateStore.current;
    if (state !== null) {
      this.stateStore.set(change(state));
    }
  }

  private settle(requestId: number, error: Error | null): void {
    const request = this.pending.get(requestId);
    if (request === undefined) {
      return;
    }
    this.pending.delete(requestId);
    this.deps.timer.cancel(request.timeout);
    if (error === null) {
      request.resolve();
    } else {
      request.reject(error);
    }
  }

  private failPending(): void {
    for (const requestId of [...this.pending.keys()]) {
      this.settle(requestId, connectionFailure());
    }
  }

  private connectionLost(): void {
    this.failPending();
    if (this.statusStore.current.kind === 'ended') {
      return;
    }
    const delay = Math.min(FIRST_RETRY_MS * 2 ** this.failedAttempts, MAX_RETRY_MS);
    this.failedAttempts += 1;
    this.statusStore.set({ kind: 'reconnecting' });
    this.retry = this.deps.timer.after(delay, () => this.open());
  }

  private retryNow(): void {
    if (this.retry === null) {
      return;
    }
    this.cancelRetry();
    this.open();
  }

  private cancelRetry(): void {
    if (this.retry !== null) {
      this.deps.timer.cancel(this.retry);
      this.retry = null;
    }
  }

  private expectMessage(): void {
    this.cancelSilence();
    this.silence = this.deps.timer.after(MAX_SILENCE_MS, () => this.abandonSocket());
  }

  private cancelSilence(): void {
    if (this.silence !== null) {
      this.deps.timer.cancel(this.silence);
      this.silence = null;
    }
  }

  private abandonSocket(): void {
    this.closeSocket();
    this.connectionLost();
  }

  private closeSocket(): void {
    this.cancelSilence();
    const socket = this.socket;
    this.socket = null;
    socket?.close();
    this.failPending();
  }

  private end(reason: EndReason): void {
    this.statusStore.set({ kind: 'ended', reason });
    this.dispose();
  }
}
