import { getContext } from 'svelte';
import type { StoredAccess } from '../domain/access';
import type { SessionConnection } from '../application/session-connection';
import type { SessionEntry } from '../application/session-entry';
import type { CommandSender, HostCommands } from '../application/host-commands';
import type { PlayerCommands, PlayerSender } from '../application/player-commands';
import type { BallCaller } from '../application/ball-caller';

export interface Services {
  readonly entry: SessionEntry;
  readonly ballCaller: BallCaller;
  connect(access: StoredAccess): SessionConnection;
  hostCommands(sender: CommandSender): HostCommands;
  playerCommands(sender: PlayerSender, player: () => number | null): PlayerCommands;
}

const KEY = Symbol('services');

export function servicesContext(services: Services): Map<symbol, Services> {
  return new Map([[KEY, services]]);
}

export function services(): Services {
  return getContext<Services>(KEY);
}
