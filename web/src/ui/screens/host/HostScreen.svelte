<script lang="ts">
  import { untrack } from 'svelte';
  import { m } from '../../../paraglide/messages';
  import type { CommandSender } from '../../../application/host-commands';
  import type { SessionState } from '../../../domain/session-state';
  import { allowedHostActions } from '../../../domain/host-controls';
  import { hasClaimsToReview } from '../../../domain/host-selectors';
  import TabBar, { panelId, tabId } from '../../components/TabBar.svelte';
  import { router } from '../../router/router.svelte';
  import { services } from '../../services';
  import GameHud from '../shared/GameHud.svelte';
  import ClaimBanner from './ClaimBanner.svelte';
  import ClaimReview from './ClaimReview.svelte';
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

  let tab = $state<Tab>(services().scanPreset?.opened === false ? 'players' : tabFromRoute());
  const scanPreset = services().scanPreset;
  let selectedPlayer = $state<number | null>(scanPreset?.opened === false ? scanPreset.player : null);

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

  const claimsWaiting = $derived(hasClaimsToReview(view));
  const playing = $derived(view.public.game.phase !== 'cardSelection' && !view.public.closed);
  let hudHeight = $state(0);
  let tabBarHeight = $state(0);
  let reviewing = $state(false);
  let bannerHeight = $state(0);
</script>

<div
  class="host"
  style:--hud-height="{playing ? hudHeight : 0}px"
  style:--tab-bar-height="{tabBarHeight}px"
  style:padding-bottom={claimsWaiting ? `${bannerHeight}px` : null}
>
  {#if playing}
    <div class="hud" bind:clientHeight={hudHeight}>
      <GameHud {view} />
    </div>
  {/if}
  <ClaimBanner onreview={() => (reviewing = true)} bind:height={bannerHeight} />
  <ClaimReview bind:open={reviewing} />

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

  <div class="tab-bar" bind:clientHeight={tabBarHeight}>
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
    --floating-bottom: calc(var(--tab-bar-height) + var(--space-3));
    --sticky-bottom: var(--tab-bar-height);

    display: flex;
    flex-direction: column;
    gap: var(--space-4);
    padding-bottom: var(--tab-bar-height);
  }

  .hud {
    position: sticky;
    top: 0;
    z-index: 2;
    margin: 0 calc(-1 * var(--space-4));
  }

  .panel {
    display: grid;
    gap: var(--space-4);
  }

  .tab-bar {
    position: fixed;
    inset: auto 0 0;
    z-index: 2;
    padding-bottom: env(safe-area-inset-bottom);
    border-top: var(--border-width) solid var(--border-subtle);
    background: rgb(10 7 22 / 96%);
  }

  @media (min-width: 64rem) {
    .host {
      --floating-bottom: var(--space-4);
      --sticky-bottom: 0px;

      padding-bottom: 0;
    }

    .tab-bar {
      position: sticky;
      inset: auto;
      order: -1;
      top: var(--hud-height);
      bottom: auto;
      margin: 0;
      border: var(--border-width) solid var(--border-subtle);
      border-radius: var(--radius-m);
    }
  }

  @media (orientation: landscape) and (max-height: 32rem) {
    .host {
      --floating-bottom: var(--space-3);
      --sticky-bottom: 0px;
      --content-inset: var(--rail-edge);

      gap: var(--space-3);
      padding-bottom: 0;
    }

    .hud {
      display: contents;
    }

    .tab-bar {
      position: fixed;
      inset: 0 auto 0 0;
      width: var(--rail-edge);
      margin: 0;
      padding: env(safe-area-inset-top) 0 env(safe-area-inset-bottom) env(safe-area-inset-left);
      border: 0;
      background: rgb(10 7 22 / 96%);
    }
  }
</style>
