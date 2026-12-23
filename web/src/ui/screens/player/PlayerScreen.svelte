<script lang="ts">
  import { untrack } from 'svelte';
  import { m } from '../../../paraglide/messages';
  import type { PlayerSender } from '../../../application/player-commands';
  import type { ConnectionStatus } from '../../../application/session-connection';
  import type { SessionState } from '../../../domain/session-state';
  import { allowedPlayerActions, isTakingPart } from '../../../domain/player-controls';
  import LanguageSelector from '../../components/LanguageSelector.svelte';
  import StatusBadge from '../../components/StatusBadge.svelte';
  import TabBar, { panelId, tabId } from '../../components/TabBar.svelte';
  import FullscreenButton from '../../components/FullscreenButton.svelte';
  import { router } from '../../router/router.svelte';
  import { services } from '../../services';
  import SessionBar from '../role/SessionBar.svelte';
  import ClaimBar from './game/ClaimBar.svelte';
  import { settledClaimKeys } from '../../../domain/claim-outcomes';
  import { flash, markSeen } from './game/claim-flash.svelte';
  import FigureBanner from './game/FigureBanner.svelte';
  import GameHud from '../shared/GameHud.svelte';
  import GameTab from './game/GameTab.svelte';
  import MeTab from './me/MeTab.svelte';
  import PlayerNotice from './PlayerNotice.svelte';
  import PlayerActions from './PlayerActions.svelte';
  import ResultsTab from './results/ResultsTab.svelte';
  import { providePlayer, type CardFocus, type PlayerTab } from './player-context';

  const TABS: readonly PlayerTab[] = ['game', 'results', 'me'];

  interface Props {
    gameCode: string;
    status: ConnectionStatus;
    sender: PlayerSender;
    session: SessionState;
    onleft: () => void;
    onleavedevice: () => void;
  }

  let { gameCode, status, sender, session, onleft, onleavedevice }: Props = $props();

  const view = $derived(session.view);
  const commands = services().playerCommands(
    untrack(() => sender),
    () => view.me,
  );
  const actions = $derived(allowedPlayerActions(view));
  const playing = $derived(view.public.game.phase !== 'cardSelection' && !view.public.closed);
  const paused = $derived(playing && view.public.game.phase === 'paused');
  const reviewing = $derived(view.public.game.claims.some((claim) => claim.status === 'pending'));
  const id = $props.id();

  function tabFromRoute(): PlayerTab {
    const current = router.current;
    const requested = current.name === 'role' ? current.tab : undefined;
    return TABS.find((tab) => tab === requested) ?? 'game';
  }

  let tab = $state<PlayerTab>(tabFromRoute());
  let dockHeight = $state(0);
  let barHeight = $state(0);
  let cardFocus = $state<CardFocus | null>(null);

  $effect(() => {
    const current = untrack(() => router.current);
    if (current.name === 'role' && current.tab !== tab) {
      router.replace({ ...current, tab });
    }
  });

  let claimsSeeded = false;
  $effect(() => {
    const settled = settledClaimKeys(view);
    untrack(() => {
      if (claimsSeeded) {
        flash(settled);
      } else {
        markSeen(settled);
        claimsSeeded = true;
      }
    });
  });

  let shownTab = untrack(() => tab);
  $effect(() => {
    if (tab !== shownTab) {
      shownTab = tab;
      window.scrollTo({ top: 0 });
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
    get cardFocus() {
      return cardFocus;
    },
    showCard: (card) => {
      tab = 'game';
      cardFocus = { card };
    },
    onleft: () => onleft(),
    leaveDevice: () => onleavedevice(),
  });
</script>

<div class="player" style:--dock-height="{dockHeight}px" style:--bar-height="{barHeight}px">
  <div class="bar" bind:clientHeight={barHeight}>
    <SessionBar code={gameCode} {status} compact>
      <LanguageSelector compact />
      <FullscreenButton />
      <PlayerActions />
    </SessionBar>
    {#if playing}
      <GameHud {view} />
    {/if}
  </div>

  <main class="content">
    <div class="panel" role="tabpanel" id={panelId(id, tab)} aria-labelledby={tabId(id, tab)}>
      {#if tab === 'game'}
        <GameTab />
      {:else if tab === 'results'}
        <ResultsTab />
      {:else}
        <MeTab />
      {/if}
    </div>
  </main>

  <div class="dock" bind:clientHeight={dockHeight}>
    <div class="notices">
      <PlayerNotice notice={session.notice} playing={isTakingPart(view)} />
      {#if playing}
        <FigureBanner />
      {/if}
      {#if paused}
        <p class="paused"><StatusBadge tone="warning" label={reviewing ? m.paused_notice() : m.paused_plain_notice()} /></p>
      {/if}
    </div>
    <ClaimBar />
    <div class="tab-bar">
      <TabBar
        {id}
        label={m.player_sections_label()}
        bind:value={tab}
        tabs={[
          { value: 'game', label: m.player_tab_game(), icon: 'ticket' },
          { value: 'results', label: m.player_tab_results(), icon: 'winner' },
          { value: 'me', label: m.player_tab_me(), icon: 'person' },
        ]}
      />
    </div>
  </div>
</div>

<style>
  .player {
    display: flex;
    flex: 1;
    flex-direction: column;
    padding-bottom: var(--dock-height);
  }

  .bar {
    position: sticky;
    top: 0;
    z-index: 2;
  }

  .paused {
    width: max-content;
    max-width: calc(100% - 2 * var(--space-4));
    margin: 0 auto;
    filter: drop-shadow(0 0 calc(3 * var(--px)) var(--ink-900));
    text-align: center;
  }

  .paused :global(.badge) {
    white-space: normal;
  }

  .content {
    width: min(60rem, 100%);
    margin: 0 auto;
    padding: var(--space-4);
  }

  .panel {
    display: grid;
    gap: var(--space-4);
  }

  @media (orientation: landscape) and (min-width: 64rem) {
    .content {
      width: min(90rem, 100%);
    }
  }

  .dock {
    position: fixed;
    inset: auto 0 0;
    z-index: 2;
    display: grid;
    gap: var(--space-2);
    pointer-events: none;
  }

  .dock > :global(*) {
    pointer-events: auto;
  }

  .dock > .notices {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-2);
    pointer-events: none;
  }

  .notices:empty {
    display: none;
  }

  .notices :global(button) {
    pointer-events: auto;
  }

  .dock > :global(.claim-bar) {
    width: min(40rem, 100%);
    margin: 0 auto;
  }

  .tab-bar {
    padding-bottom: env(safe-area-inset-bottom);
    border-top: var(--px) solid var(--neon-violet-deep);
    background: rgb(10 7 22 / 96%);
  }

  .tab-bar :global(.tabs) {
    width: min(40rem, 100%);
    margin: 0 auto;
    border-top: 0;
    background: none;
  }

  @media (orientation: landscape) and (max-height: 32rem) {
    .player {
      padding-left: var(--rail-width);
    }

    .content {
      padding: var(--space-2) var(--space-3);
    }

    .dock {
      left: var(--rail-edge);
      padding: 0 var(--space-3) calc(var(--space-2) + env(safe-area-inset-bottom));
    }

    .dock > :global(.claim-bar) {
      width: 100%;
    }

    .tab-bar {
      position: fixed;
      inset: 0 auto 0 0;
      width: var(--rail-edge);
      padding: env(safe-area-inset-top) 0 env(safe-area-inset-bottom) env(safe-area-inset-left);
      border-top: 0;
      border-right: var(--px) solid var(--neon-violet-deep);
    }

    .tab-bar :global(.tabs) {
      width: 100%;
      border-right: 0;
    }
  }
</style>
