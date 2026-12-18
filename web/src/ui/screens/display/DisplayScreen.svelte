<script lang="ts">
  import type { SessionState } from '../../../domain/session-state';
  import type { SessionView } from '../../../lib/protocol/SessionView';
  import { callouts } from '../../../domain/callouts';
  import { m } from '../../../paraglide/messages';
  import SettlementPanel from '../shared/SettlementPanel.svelte';
  import { nicknameOf } from '../../../domain/nickname';
  import { locale } from '../../i18n/locale.svelte';
  import { services } from '../../services';
  import ClaimAnnouncement from './ClaimAnnouncement.svelte';
  import DrawView from './DrawView.svelte';
  import InviteView from './InviteView.svelte';
  import VoiceControl from './VoiceControl.svelte';
  import WinningCards from './WinningCards.svelte';
  import { phraseOf } from './voice-phrases';

  interface Props {
    session: SessionState;
    online: boolean;
  }

  let { session, online }: Props = $props();

  const caller = services().ballCaller;
  const view = $derived(session.view);
  const game = $derived(view.public.game);
  let previous: SessionView | null = null;

  $effect(() => {
    const next = view;
    if (!online) {
      previous = null;
      return;
    }
    const lang = locale.current;
    caller.call(callouts(previous, next).map((callout) => phraseOf(callout, lang)));
    previous = next;
  });
  const drawing = $derived(
    !view.public.closed && game.phase !== 'cardSelection' && !(game.phase === 'finished' && game.settlement),
  );
</script>

<div class="display">
  {#if !drawing}
    <VoiceControl />
  {/if}
  <ClaimAnnouncement {view} />

  {#if view.public.closed}
    <p class="closed">{m.session_closed()}</p>
  {:else if game.phase === 'cardSelection'}
    <InviteView {view} />
  {:else}
    {#if game.phase === 'finished' && game.settlement}
      <WinningCards {view} />
      <SettlementPanel
        settlement={game.settlement}
        gameNumber={game.number}
        nicknameOf={(player) => nicknameOf(view, player)}
      />
    {:else}
      <DrawView {view}>
        {#snippet controls()}<VoiceControl />{/snippet}
      </DrawView>
    {/if}
  {/if}
</div>

<style>
  .display {
    display: grid;
    gap: var(--space-4);
  }

  .closed {
    color: var(--text-muted);
    font-size: var(--text-xl);
  }
</style>
