import { mount } from 'svelte';
import type { AccessStore, NetworkSignals, Timer } from '../application/ports';
import { SessionConnection } from '../application/session-connection';
import { SandboxTransport } from '../adapters/sandbox-transport';
import type { StoredAccess } from '../domain/access';
import { PROTOCOL_VERSION } from '../lib/protocol/protocolVersion';
import type { ViewRole } from '../lib/protocol/ViewRole';
import SandboxApp from './SandboxApp.svelte';
import { ACTIVE_SCENARIO, SCENARIO_GROUPS, SCENARIOS } from './scenarios';

const ROLES: readonly ViewRole[] = ['display', 'host', 'player'];

const noAccesses: AccessStore = { all: () => [], save: () => {}, remove: () => {} };

export function startSandbox(
  target: HTMLElement,
  context: Map<unknown, unknown>,
  params: URLSearchParams,
  deps: { readonly timer: Timer; readonly signals: NetworkSignals },
): void {
  const requestedName = params.get('sandbox') ?? '';
  const name = requestedName in SCENARIOS ? requestedName : ACTIVE_SCENARIO;
  const scenario = SCENARIOS[name]!();
  const requested = params.get('role') as ViewRole | null;
  const role = requested && ROLES.includes(requested) ? requested : scenario.role;
  const access: StoredAccess = { gameCode: 'SANDBX', role, token: 'sandbox', player: role === 'player' ? 1 : null, savedAt: Date.now() };
  const connection = new SessionConnection(access, {
    transport: new SandboxTransport(scenario, role),
    accesses: noAccesses,
    signals: deps.signals,
    timer: deps.timer,
    protocolVersion: PROTOCOL_VERSION,
  });
  connection.start();
  const picker = params.get('picker') === 'off' ? null : { groups: Object.entries(SCENARIO_GROUPS).map(([title, items]) => ({ title, names: Object.keys(items) })), scenario: name, roles: ROLES, role };
  mount(SandboxApp, { target, context, props: { connection, picker } });
}
