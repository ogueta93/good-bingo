import type { ClientMessage } from '../lib/protocol/ClientMessage';
import type { CreateSessionRequest } from '../lib/protocol/CreateSessionRequest';
import type { CreateSessionResponse } from '../lib/protocol/CreateSessionResponse';
import type { JoinRequest } from '../lib/protocol/JoinRequest';
import type { JoinResponse } from '../lib/protocol/JoinResponse';
import type { ServerMessage } from '../lib/protocol/ServerMessage';
import type { StoredAccess } from '../domain/access';

export interface SessionApi {
  create(request: CreateSessionRequest): Promise<CreateSessionResponse>;
  join(request: JoinRequest): Promise<JoinResponse>;
}

export interface RealtimeHandlers {
  onOpen(): void;
  onMessage(message: ServerMessage): void;
  onClose(): void;
}

export interface RealtimeSocket {
  send(message: ClientMessage): void;
  close(): void;
}

export interface RealtimeTransport {
  open(handlers: RealtimeHandlers): RealtimeSocket;
}

export interface AccessStore {
  all(): StoredAccess[];
  save(access: StoredAccess): void;
  remove(gameCode: string, role: StoredAccess['role']): void;
}

export interface NetworkSignals {
  onRecovered(listener: () => void): () => void;
}

export type TimerHandle = unknown;

export interface Timer {
  now(): number;
  after(milliseconds: number, callback: () => void): TimerHandle;
  cancel(handle: TimerHandle): void;
}

export interface Speaker {
  readonly available: boolean;
  needsActivation(): boolean;
  speak(text: string, lang: string): Promise<void>;
  cancel(): void;
}

export interface VoicePreference {
  load(): boolean;
  save(on: boolean): void;
}
