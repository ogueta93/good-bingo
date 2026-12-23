<script lang="ts">
  import { untrack } from 'svelte';
  import { fly } from 'svelte/transition';
  import { m } from '../../../paraglide/messages';
  import type { HostChange } from '../../../lib/protocol/HostChange';
  import type { SessionNotice } from '../../../domain/session-state';
  import Button from '../../components/Button.svelte';
  import NeonFrame from '../../components/NeonFrame.svelte';
  import PixelIcon from '../../components/PixelIcon.svelte';
  import type { IconName } from '../../components/pixel-icons';
  import { formatMoney } from '../../i18n/format';
  import { locale } from '../../i18n/locale.svelte';

  interface Props {
    notice: SessionNotice | null;
    playing: boolean;
  }

  let { notice, playing }: Props = $props();

  const SHOWN_MS = 4000;

  interface Shown {
    readonly id: number;
    readonly text: string;
    readonly icon: IconName;
    /** Stays until the player closes it. */
    readonly sticky?: boolean;
  }

  let queue = $state<Shown[]>([]);
  let nextId = 0;
  let queued: SessionNotice | null = null;
  const shown = $derived(queue[0] ?? null);

  function describeNotice(shown: Exclude<SessionNotice, { kind: 'playerExpelled' }>): Omit<Shown, 'id'> {
    if (shown.kind === 'gameStarted') {
      return playing ? { text: m.game_started_notice(), icon: 'ball' } : { text: m.game_started_without_you_notice(), icon: 'rest' };
    }
    if (shown.kind === 'extraPotChanged') {
      if (shown.amountCents === 0) return { text: m.extra_pot_removed_notice(), icon: 'bag' };
      return { text: m.extra_pot_changed_notice({ amount: formatMoney(shown.amountCents, locale.current) }), icon: 'bag' };
    }
    if (shown.kind === 'sessionClosed') {
      return { text: shown.gala ? m.session_closed_gala_notice() : m.session_closed_notice(), icon: 'star', sticky: true };
    }
    if (shown.kind === 'gameAborted') {
      return { text: m.game_aborted_notice({ number: shown.game }), icon: 'cross', sticky: true };
    }
    return describe(shown.change);
  }

  function describe(change: HostChange): Omit<Shown, 'id'> {
    switch (change.type) {
      case 'renamed':
        return { text: m.host_change_renamed({ nickname: change.nickname }), icon: 'person' };
      case 'resting':
        return change.resting
          ? { text: m.host_change_resting(), icon: 'rest' }
          : { text: m.host_change_playing(), icon: 'ticket' };
      case 'paid':
        return change.paid
          ? { text: m.host_change_paid(), icon: 'coin' }
          : { text: m.host_change_unpaid(), icon: 'cross' };
      case 'cardsAdded':
        return { text: m.host_change_cards_added({ count: change.cards.length }), icon: 'ticket' };
      case 'cardsReleased':
        return { text: m.host_change_cards_released({ count: change.cards.length }), icon: 'cross' };
    }
  }

  $effect(() => {
    if (!notice || notice === queued || notice.kind === 'playerExpelled') return;
    queued = notice;
    const next = { id: nextId++, ...describeNotice(notice) };
    untrack(() => queue.push(next));
  });

  $effect(() => {
    if (!shown || shown.sticky) return;
    const timer = setTimeout(dismiss, SHOWN_MS);
    return () => clearTimeout(timer);
  });

  function dismiss() {
    queue.shift();
  }
</script>

{#if shown}
  {#key shown.id}
    <div class="host-change" in:fly={{ y: 16, duration: 200 }}>
      <NeonFrame tone="cyan" fill="dark" class="frame" role="status">
        <PixelIcon name={shown.icon} />
        <span class="text">{shown.text}</span>
        <Button variant="secondary" size="small" icon="cross" iconOnly class="close" onclick={dismiss}>{m.close_button()}</Button>
      </NeonFrame>
    </div>
  {/key}
{/if}

<style>
  .host-change {
    width: max-content;
    max-width: calc(100% - 2 * var(--space-4));
    margin: 0 auto;
    filter: drop-shadow(0 0 calc(3 * var(--px)) var(--ink-900));
    pointer-events: auto;
  }

  .host-change :global(.frame) {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    padding: var(--space-2) var(--space-2) var(--space-2) var(--space-3);
    color: var(--text-strong);
    font-size: var(--text-s);
    text-align: left;
  }

  .text {
    flex: 1;
  }
</style>
