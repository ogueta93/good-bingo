<script lang="ts">
  import { untrack } from 'svelte';
  import { m } from '../../../paraglide/messages';
  import type { CommandSender } from '../../../application/host-commands';
  import type { SessionState } from '../../../domain/session-state';
  import { allowedHostActions } from '../../../domain/host-controls';
  import { pendingClaims } from '../../../domain/host-selectors';
  import TabBar, { panelId, tabId } from '../../components/TabBar.svelte';
  import { router } from '../../router/router.svelte';
  import { services } from '../../services';
  import ClaimBanner from './ClaimBanner.svelte';
  import GameSection from './game/GameSection.svelte';
  import PlayersSection from './players/PlayersSection.svelte';
  import ResultsSection from './results/ResultsSection.svelte';
  import AccessSection from './access/AccessSection.svelte';
  import { provideHost } from './host-context';

  type Tab = 'game' | 'players' | 'results' | 'access';
  const TABS: readonly Tab[] = ['game', 'players', 'results', 'access'];

  interface Props {
    sender: CommandSender;
    session: SessionState;
  }

  let { sender, session }: Props = $props();

  const commands = services().hostCommands(untrack(() => sender));
  const view = $derived(session.view);
  const actions = $derived(allowedHostActions(view));
  const id = $props.id();

  function tabFromRoute(): Tab {
    const current = router.current;
    const requested = current.name === 'role' ? current.tab : undefined;
    return TABS.find((tab) => tab === requested) ?? 'game';
  }

  let tab = $state<Tab>(tabFromRoute());
  let selectedPlayer = $state<number | null>(null);

  $effect(() => {
    const current = untrack(() => router.current);
    if (current.name === 'role' && current.tab !== tab) {
      router.replace({ ...current, tab });
    }
  });

  provideHost({
    get view() {
      return view;
    },
    commands,
    can: (action) => actions.has(action),
    openPlayer: (player) => {
      selectedPlayer = player;
      tab = 'players';
    },
    showTab: (next) => {
      tab = next;
    },
  });

  const claimsWaiting = $derived(pendingClaims(view).length > 0);
</script>

<div class="host">
  <ClaimBanner onreview={() => (tab = 'game')} />

  <div class="panel" role="tabpanel" id={panelId(id, tab)} aria-labelledby={tabId(id, tab)}>
    {#if tab === 'game'}
      <GameSection />
    {:else if tab === 'players'}
      <PlayersSection bind:selected={selectedPlayer} />
    {:else if tab === 'results'}
      <ResultsSection />
    {:else}
      <AccessSection />
    {/if}
  </div>

  <div class="tab-bar">
    <TabBar
      {id}
      label={m.host_sections_label()}
      bind:value={tab}
      tabs={[
        { value: 'game', label: m.host_tab_game(), alert: claimsWaiting && tab !== 'game' },
        { value: 'players', label: m.host_tab_players() },
        { value: 'results', label: m.host_tab_results() },
        { value: 'access', label: m.host_tab_access() },
      ]}
    />
  </div>
</div>

<style>
  .host {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
  }

  .panel {
    display: grid;
    gap: var(--space-4);
  }

  .tab-bar {
    position: sticky;
    bottom: 0;
    z-index: 1;
    margin: 0 calc(-1 * var(--space-4));
    border-top: var(--border-width) solid var(--border-subtle);
  }

  @media (min-width: 64rem), (max-height: 30rem) {
    .tab-bar {
      order: -1;
      top: 0;
      bottom: auto;
      margin: 0;
      border: var(--border-width) solid var(--border-subtle);
      border-radius: var(--radius-m);
    }
  }

  @media (max-height: 30rem) {
    .tab-bar {
      position: static;
    }
  }
</style>
