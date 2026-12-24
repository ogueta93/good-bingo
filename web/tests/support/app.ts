import { render } from '@testing-library/svelte';
import type { SessionApi } from '../../src/application/ports';
import { SessionConnection } from '../../src/application/session-connection';
import { SessionEntry } from '../../src/application/session-entry';
import { HostCommands } from '../../src/application/host-commands';
import { PlayerCommands } from '../../src/application/player-commands';
import { DisplaySound } from '../../src/application/display-sound';
import type { StoredAccess } from '../../src/domain/access';
import type { JoinRequest } from '../../src/lib/protocol/JoinRequest';
import type { CreateSessionRequest } from '../../src/lib/protocol/CreateSessionRequest';
import App from '../../src/ui/App.svelte';
import { locale } from '../../src/ui/i18n/locale.svelte';
import { router } from '../../src/ui/router/router.svelte';
import type { Route } from '../../src/ui/router/routes';
import { servicesContext, type Services } from '../../src/ui/services';
import {
  FakeAudioPlayer,
  FakeSignals,
  FakeSoundCatalog,
  FakeTimer,
  FakeTransport,
  MemoryAccessStore,
  MemoryMixPreference,
  MemoryVoicePreference,
} from './fakes';

export class FakeApi implements SessionApi {
  readonly created: CreateSessionRequest[] = [];
  readonly joined: JoinRequest[] = [];
  failure: Error | null = null;

  async create(request: CreateSessionRequest) {
    this.created.push(request);
    this.throwFailure();
    return { gameCode: 'NEW001', hostCode: 'HOSTCODE', token: 'host-token' };
  }

  async join(request: JoinRequest) {
    this.joined.push(request);
    this.throwFailure();
    return { role: request.role, token: `${request.role}-token`, player: request.role === 'player' ? 1 : null };
  }

  private throwFailure(): void {
    if (this.failure) {
      throw this.failure;
    }
  }
}

export function currentAddress(): string {
  return window.location.pathname + window.location.search + window.location.hash;
}

export function renderApp(
  route: Route,
  stored: StoredAccess[] = [],
  prepare: (api: FakeApi) => void = () => {},
  audio = new FakeAudioPlayer(),
  voice = new MemoryVoicePreference(),
  overrides: Partial<Pick<Services, 'camera' | 'recognizer' | 'locator' | 'fullscreen'>> = {},
) {
  locale.change('es');
  router.replace(route);
  const api = new FakeApi();
  prepare(api);
  const accesses = new MemoryAccessStore(stored);
  const transport = new FakeTransport();
  const timer = new FakeTimer();
  const signals = new FakeSignals();
  const connections: SessionConnection[] = [];
  const entry = new SessionEntry(api, accesses, timer);
  const mix = new MemoryMixPreference();
  const displaySound = new DisplaySound(audio, new FakeSoundCatalog(), voice, mix, timer, () => 0);
  const view = render(App, {
    context: servicesContext({
      entry,
      displaySound,
      fullscreen: { available: false, active: false, toggle: async () => {}, onChange: () => () => {} },
      camera: { available: false, open: () => Promise.reject(new Error('No camera')) },
      recognizer: { read: () => Promise.reject(new Error('No recognizer')) },
      locator: { locate: () => null },
      ...overrides,
      connect: (access) => {
        const connection = new SessionConnection(access, {
          transport,
          accesses,
          signals,
          timer,
          protocolVersion: 3,
        });
        connections.push(connection);
        return connection;
      },
      hostCommands: (sender) => new HostCommands(sender),
      playerCommands: (sender, player) => new PlayerCommands(sender, player),
    }),
  });
  return { ...view, api, accesses, transport, timer, connections, audio, voice, mix, displaySound };
}
