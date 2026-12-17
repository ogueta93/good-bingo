import { getContext } from 'svelte';
import type { StoredAccess } from '../domain/access';
import type { SessionConnection } from '../application/session-connection';
import type { SessionEntry } from '../application/session-entry';
import type { CommandSender, HostCommands } from '../application/host-commands';

export interface Services {
  readonly entry: SessionEntry;
  connect(access: StoredAccess): SessionConnection;
  hostCommands(sender: CommandSender): HostCommands;
}

const KEY = Symbol('services');

export function servicesContext(services: Services): Map<symbol, Services> {
  return new Map([[KEY, services]]);
}

export function services(): Services {
  return getContext<Services>(KEY);
}
