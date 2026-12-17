import { getContext, setContext } from 'svelte';
import type { HostCommands } from '../../../application/host-commands';
import type { HostAction } from '../../../domain/host-controls';
import type { SessionView } from '../../../lib/protocol/SessionView';
import { playerById } from '../../../domain/host-selectors';

export interface HostContext {
  readonly view: SessionView;
  readonly commands: HostCommands;
  can(action: HostAction): boolean;
  openPlayer(player: number): void;
  showTab(tab: 'game' | 'players' | 'results' | 'access'): void;
}

const KEY = Symbol('host');

export function provideHost(context: HostContext): void {
  setContext(KEY, context);
}

export function host(): HostContext {
  return getContext<HostContext>(KEY);
}

export function nicknameOf(view: SessionView, player: number): string {
  return (
    playerById(view, player)?.nickname ??
    view.public.stats.playerRanking.find((entry) => entry.player === player)?.nickname ??
    `#${player}`
  );
}
