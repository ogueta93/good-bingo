import { getContext } from 'svelte';
import type { StoredAccess } from '../domain/access';
import type { SessionConnection } from '../application/session-connection';
import type { SessionEntry } from '../application/session-entry';
import type { CommandSender, HostCommands } from '../application/host-commands';
import type { PlayerCommands, PlayerSender } from '../application/player-commands';
import type { DisplaySound } from '../application/display-sound';
import type { Camera, CardLocator, CardRecognizer, Fullscreen } from '../application/ports';
import type { Quad } from '../domain/card-geometry';

/** Development only: opens the card scanner of a player when the host screen starts. */
export interface ScanPreset {
  readonly player: number;
  readonly picture?: () => Promise<ImageBitmap>;
  readonly corners?: Quad;
  readonly read?: boolean;
  opened: boolean;
}

export interface Services {
  readonly entry: SessionEntry;
  readonly displaySound: DisplaySound;
  readonly camera: Camera;
  readonly fullscreen: Fullscreen;
  readonly recognizer: CardRecognizer;
  readonly locator: CardLocator;
  readonly scanPreset?: ScanPreset;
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
