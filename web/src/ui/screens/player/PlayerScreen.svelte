<script lang="ts">
  import { untrack } from 'svelte';
  import { m } from '../../../paraglide/messages';
  import type { PlayerSender } from '../../../application/player-commands';
  import type { SessionState } from '../../../domain/session-state';
  import { allowedPlayerActions } from '../../../domain/player-controls';
  import ClaimBar from './game/ClaimBar.svelte';
  import TabBar, { panelId, tabId } from '../../components/TabBar.svelte';
  import { router } from '../../router/router.svelte';
  import { services } from '../../services';
  import GameTab from './game/GameTab.svelte';
  import MeTab from './me/MeTab.svelte';
  import ResultsTab from './results/ResultsTab.svelte';
  import { providePlayer, type PlayerTab } from './player-context';

  const TABS: readonly PlayerTab[] = ['game', 'results', 'me'];

  interface Props {
    sender: PlayerSender;
    session: SessionState;
    onleft: () => void;
    onleavedevice: () => void;
  }

  let { sender, session, onleft, onleavedevice }: Props = $props();

  const view = $derived(session.view);
  const commands = services().playerCommands(
    untrack(() => sender),
    () => view.me,
  );
  const actions = $derived(allowedPlayerActions(view));
  const id = $props.id();

  function tabFromRoute(): PlayerTab {
    const current = router.current;
    const requested = current.name === 'role' ? current.tab : undefined;
    return TABS.find((tab) => tab === requested) ?? 'game';
  }

  let tab = $state<PlayerTab>(tabFromRoute());

  $effect(() => {
    const current = untrack(() => router.current);
    if (current.name === 'role' && current.tab !== tab) {
      router.replace({ ...current, tab });
    }
  });

  providePlayer({
    get view() {
      return view;
    },
    commands,
    can: (action) => actions.has(action),
    showTab: (next) => {
      tab = next;
    },
    onleft: () => onleft(),
    leaveDevice: () => onleavedevice(),
  });
</script>

<div class="player">
  <div class="panel" role="tabpanel" id={panelId(id, tab)} aria-labelledby={tabId(id, tab)}>
    {#if tab === 'game'}
      <GameTab />
    {:else if tab === 'results'}
      <ResultsTab />
    {:else}
      <MeTab />
    {/if}
  </div>

  <div class="dock">
    <ClaimBar />
    <div class="tab-bar">
    <TabBar
      {id}
      label={m.player_sections_label()}
      bind:value={tab}
      tabs={[
        { value: 'game', label: m.player_tab_game() },
        { value: 'results', label: m.player_tab_results() },
        { value: 'me', label: m.player_tab_me() },
      ]}
    />
    </div>
  </div>
</div>

<style>
  .player {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
  }

  .panel {
    display: grid;
    gap: var(--space-4);
  }

  .dock {
    position: sticky;
    bottom: 0;
    z-index: 1;
    display: grid;
    gap: var(--space-2);
    margin: 0 calc(-1 * var(--space-4));
  }

  .tab-bar {
    border-top: var(--border-width) solid var(--border-subtle);
  }

  @media (min-width: 64rem), (max-height: 30rem) {
    .dock {
      order: -1;
      top: 0;
      bottom: auto;
      margin: 0;
    }

    .tab-bar {
      order: -1;
      border: var(--border-width) solid var(--border-subtle);
      border-radius: var(--radius-m);
    }
  }

  @media (max-height: 30rem) {
    .dock {
      position: static;
    }
  }
</style>
