import type { ClientMessage } from '../../src/lib/protocol/ClientMessage';
import type { ServerMessage } from '../../src/lib/protocol/ServerMessage';
import type { SessionView } from '../../src/lib/protocol/SessionView';
import type {
  AccessStore,
  AudioPlayer,
  Fullscreen,
  MixPreference,
  NetworkSignals,
  RealtimeHandlers,
  RealtimeSocket,
  PlayingSound,
  RealtimeTransport,
  SoundCatalog,
  Timer,
  TimerHandle,
  VoicePreference,
} from '../../src/application/ports';
import { forgetAccess, rememberAccess, type StoredAccess } from '../../src/domain/access';
import { FULL_MIX, type Mix } from '../../src/domain/sounds';
import transcripts from '../fixtures/session-transcript.json';

interface Scheduled {
  readonly at: number;
  readonly callback: () => void;
}

export class FakeTimer implements Timer {
  private clock = 0;
  private nextHandle = 1;
  private readonly scheduled = new Map<number, Scheduled>();

  now(): number {
    return this.clock;
  }

  after(milliseconds: number, callback: () => void): TimerHandle {
    const handle = this.nextHandle++;
    this.scheduled.set(handle, { at: this.clock + milliseconds, callback });
    return handle;
  }

  cancel(handle: TimerHandle): void {
    this.scheduled.delete(handle as number);
  }

  get pending(): number {
    return this.scheduled.size;
  }

  advance(milliseconds: number): void {
    const target = this.clock + milliseconds;
    for (;;) {
      const due = [...this.scheduled.entries()]
        .filter(([, item]) => item.at <= target)
        .sort(([, a], [, b]) => a.at - b.at)[0];
      if (due === undefined) {
        break;
      }
      const [handle, item] = due;
      this.scheduled.delete(handle);
      this.clock = item.at;
      item.callback();
    }
    this.clock = target;
  }
}

export class FakeSocket implements RealtimeSocket {
  readonly sent: ClientMessage[] = [];
  closed = false;

  constructor(private readonly handlers: RealtimeHandlers) {}

  send(message: ClientMessage): void {
    this.sent.push(message);
  }

  close(): void {
    this.closed = true;
  }

  open(): void {
    this.handlers.onOpen();
  }

  receive(message: ServerMessage): void {
    this.handlers.onMessage(message);
  }

  drop(): void {
    this.handlers.onClose();
  }
}

export class FakeTransport implements RealtimeTransport {
  readonly sockets: FakeSocket[] = [];

  open(handlers: RealtimeHandlers): RealtimeSocket {
    const socket = new FakeSocket(handlers);
    this.sockets.push(socket);
    return socket;
  }

  get latest(): FakeSocket {
    const socket = this.sockets.at(-1);
    if (socket === undefined) {
      throw new Error('no socket was opened');
    }
    return socket;
  }
}

export class MemoryAccessStore implements AccessStore {
  constructor(private accesses: StoredAccess[] = []) {}

  all(): StoredAccess[] {
    return [...this.accesses];
  }

  save(access: StoredAccess): void {
    this.accesses = rememberAccess(this.accesses, access);
  }

  remove(gameCode: string, role: StoredAccess['role']): void {
    this.accesses = forgetAccess(this.accesses, gameCode, role);
  }
}

export class FakeSignals implements NetworkSignals {
  private listener: (() => void) | null = null;

  onRecovered(listener: () => void): () => void {
    this.listener = listener;
    return () => {
      this.listener = null;
    };
  }

  get listening(): boolean {
    return this.listener !== null;
  }

  recover(): void {
    this.listener?.();
  }
}

interface FixtureTranscript {
  readonly label: string;
  readonly messages: ServerMessage[];
}

export function startingView(label: string): SessionView {
  const transcript = (transcripts as unknown as FixtureTranscript[]).find(
    (candidate) => candidate.label === label,
  );
  const first = transcript?.messages[0];
  if (first?.type !== 'snapshot') {
    throw new Error(`no starting view for ${label}`);
  }
  return first.view;
}

export function access(overrides: Partial<StoredAccess> = {}): StoredAccess {
  return {
    gameCode: 'ABC123',
    role: 'player',
    token: 'secret-token',
    player: 1,
    savedAt: 0,
    ...overrides,
  };
}

export class FakeSound implements PlayingSound {
  readonly finished: Promise<void>;
  readonly fades: { volume: number; fadeMs: number }[] = [];
  stopped = false;
  ended = false;
  private resolve = () => {};

  constructor(
    readonly url: string,
    readonly volume: number,
  ) {
    this.finished = new Promise((resolve) => (this.resolve = resolve));
  }

  fadeTo(volume: number, fadeMs: number): void {
    this.fades.push({ volume, fadeMs });
  }

  stop(): void {
    this.stopped = true;
    this.end();
  }

  end(): void {
    this.ended = true;
    this.resolve();
  }
}

/** Sounds keep playing until the test ends them, unless `endAtOnce` is set. */
export class FakeAudioPlayer implements AudioPlayer {
  readonly sounds: FakeSound[] = [];
  readonly preloaded: string[] = [];
  readonly loops: { url: string; volume: number }[] = [];
  readonly loopVolumes: number[] = [];
  readonly stoppedLoops: number[] = [];
  looping: string | null = null;
  stoppedAll = 0;
  activated: boolean;

  constructor(
    readonly available = true,
    activated = true,
    private readonly endAtOnce = false,
  ) {
    this.activated = activated;
  }

  get played(): string[] {
    return this.sounds.map((sound) => sound.url);
  }

  get playing(): FakeSound[] {
    return this.sounds.filter((sound) => !sound.ended);
  }

  sound(url: string): FakeSound | undefined {
    return this.sounds.find((sound) => sound.url === url);
  }

  needsActivation(): boolean {
    return !this.activated;
  }

  preload(urls: readonly string[]): void {
    this.preloaded.push(...urls);
  }

  play(url: string, volume = 1): FakeSound {
    const sound = new FakeSound(url, volume);
    this.sounds.push(sound);
    if (this.endAtOnce) sound.end();
    return sound;
  }

  loop(url: string, volume: number): void {
    this.loops.push({ url, volume });
    this.looping = url;
  }

  loopVolume(volume: number): void {
    this.loopVolumes.push(volume);
  }

  stopLoop(fadeMs: number): void {
    this.stoppedLoops.push(fadeMs);
    this.looping = null;
  }

  stopAll(): void {
    this.stoppedAll += 1;
    this.playing.forEach((sound) => sound.stop());
    this.looping = null;
  }
}

/** Every clip is found, as `<clip>.mp3`, except the missing ones. */
export class FakeSoundCatalog implements SoundCatalog {
  constructor(private readonly missing: readonly string[] = []) {}

  url(clip: string): string | undefined {
    return this.missing.includes(clip) ? undefined : `${clip}.mp3`;
  }
}

export class MemoryMixPreference implements MixPreference {
  constructor(public mix: Mix = FULL_MIX) {}

  load(): Mix {
    return this.mix;
  }

  save(mix: Mix): void {
    this.mix = mix;
  }
}

export class MemoryVoicePreference implements VoicePreference {
  constructor(public on = true) {}

  load(): boolean {
    return this.on;
  }

  save(on: boolean): void {
    this.on = on;
  }
}

export class FakeFullscreen implements Fullscreen {
  active = false;
  toggles = 0;
  private readonly listeners = new Set<() => void>();

  constructor(readonly available = true) {}

  async toggle(): Promise<void> {
    this.toggles += 1;
  }

  onChange(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  change(active: boolean): void {
    this.active = active;
    this.listeners.forEach((listener) => listener());
  }
}
