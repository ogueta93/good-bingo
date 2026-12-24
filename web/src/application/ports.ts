import type { Mix } from '../domain/sounds';
import type { ClientMessage } from '../lib/protocol/ClientMessage';
import type { CreateSessionRequest } from '../lib/protocol/CreateSessionRequest';
import type { CreateSessionResponse } from '../lib/protocol/CreateSessionResponse';
import type { JoinRequest } from '../lib/protocol/JoinRequest';
import type { JoinResponse } from '../lib/protocol/JoinResponse';
import type { ServerMessage } from '../lib/protocol/ServerMessage';
import type { StoredAccess } from '../domain/access';
import type { Quad } from '../domain/card-geometry';
import type { CellReading } from '../domain/card-reading';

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

export interface AudioPlayer {
  readonly available: boolean;
  needsActivation(): boolean;
  preload(urls: readonly string[]): void;
  play(url: string, volume?: number): PlayingSound;
  /** Repeats one track, replacing the one looping before. */
  loop(url: string, volume: number): void;
  loopVolume(volume: number): void;
  stopLoop(fadeMs: number): void;
  stopAll(): void;
}

export interface PlayingSound {
  /** Resolves when the sound ends, fails or is stopped. */
  readonly finished: Promise<void>;
  fadeTo(volume: number, fadeMs: number): void;
  stop(): void;
}

export interface SoundCatalog {
  url(clip: string): string | undefined;
}

export interface MixPreference {
  load(): Mix;
  save(mix: Mix): void;
}

export interface VoicePreference {
  load(): boolean;
  save(on: boolean): void;
}

export type ReadingStage = 'preparing' | 'reading';

export interface CardRecognizer {
  read(picture: ImageBitmap, corners: Quad, onStage: (stage: ReadingStage) => void): Promise<CellReading[][]>;
}

export interface CardLocator {
  /** Proposes the corners of the card's grid, looking near `around` when given; null when no grid stands out. */
  locate(picture: ImageBitmap, around: Quad | null): Quad | null;
}

export interface Fullscreen {
  /** False where the browser cannot put the page in fullscreen, such as Safari on iPhone. */
  readonly available: boolean;
  readonly active: boolean;
  toggle(): Promise<void>;
  onChange(listener: () => void): () => void;
}

export interface Camera {
  readonly available: boolean;
  open(): Promise<MediaStream>;
}
