import { getContext, setContext } from 'svelte';
import type { PlayerCommands } from '../../../application/player-commands';
import type { PlayerAction } from '../../../domain/player-controls';
import type { SessionView } from '../../../lib/protocol/SessionView';

export type PlayerTab = 'game' | 'results' | 'me';

export interface PlayerContext {
  readonly view: SessionView;
  readonly commands: PlayerCommands;
  can(action: PlayerAction): boolean;
  showTab(tab: PlayerTab): void;
  onleft(): void;
  leaveDevice(): void;
}

const KEY = Symbol('player');

export function providePlayer(context: PlayerContext): void {
  setContext(KEY, context);
}

export function player(): PlayerContext {
  return getContext<PlayerContext>(KEY);
}
