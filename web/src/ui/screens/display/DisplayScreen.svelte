<script lang="ts">
  import { untrack } from 'svelte';
  import type { SessionState } from '../../../domain/session-state';
  import type { SessionView } from '../../../lib/protocol/SessionView';
  import { callouts } from '../../../domain/callouts';
  import type { Rejection } from './ClaimAnnouncement.svelte';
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
  const REJECTION_SHOWN_MS = 6000;

  let previous: SessionView | null = null;
  let rejections = $state.raw<Rejection[]>([]);

  $effect(() => {
    const next = view;
    if (!online) {
      previous = null;
      return;
    }
    const lang = locale.current;
    const fresh = callouts(previous, next);
    caller.call(fresh.map((callout) => phraseOf(callout, lang)));
    fresh.filter((callout): callout is Rejection => callout.kind === 'rejected').forEach(showRejection);
    previous = next;
  });

  function showRejection(rejection: Rejection) {
    rejections = [...untrack(() => rejections), rejection];
    setTimeout(() => {
      rejections = rejections.filter((shown) => shown !== rejection);
    }, REJECTION_SHOWN_MS);
  }

  const drawing = $derived(
    !view.public.closed && game.phase !== 'cardSelection' && !(game.phase === 'finished' && game.settlement),
  );
</script>

<div class="display">
  {#if !drawing}
    <VoiceControl />
  {/if}
  <ClaimAnnouncement {view} {rejections} />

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
