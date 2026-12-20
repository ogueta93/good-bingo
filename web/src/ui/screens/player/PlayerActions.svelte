<script lang="ts">
  import { m } from '../../../paraglide/messages';
  import { me } from '../../../domain/player-controls';
  import Button from '../../components/Button.svelte';
  import ConfirmDialog from '../../components/ConfirmDialog.svelte';
  import Dialog from '../../components/Dialog.svelte';
  import ErrorMessage from '../../components/ErrorMessage.svelte';
  import { Submission } from '../../submission.svelte';
  import { player } from './player-context';

  const context = player();
  const resting = $derived(me(context.view)?.resting ?? false);
  const restChange = new Submission();

  let restOpen = $state(false);
  let leaveOpen = $state(false);
  let confirmingLeaveSession = $state(false);

  function toggleRest() {
    restChange.run(async () => {
      await context.commands.setResting(!resting);
      restOpen = false;
    });
  }

  function leaveDevice() {
    leaveOpen = false;
    context.leaveDevice();
  }

  function askLeaveSession() {
    leaveOpen = false;
    confirmingLeaveSession = true;
  }

  async function leaveSession() {
    await context.commands.leaveSession();
    context.onleft();
  }
</script>

<div class="actions">
  <Button
    variant={resting ? 'claim' : 'secondary'}
    icon="rest"
    class="action"
    aria-haspopup="dialog"
    onclick={() => (restOpen = true)}
  >
    {resting ? m.resting_state() : m.resting_title()}
  </Button>
  <Button variant="secondary" icon="exit" class="action" aria-haspopup="dialog" onclick={() => (leaveOpen = true)}>
    {m.leave_title()}
  </Button>
</div>

<Dialog bind:open={restOpen} title={m.resting_title()}>
  {#if resting}
    <p class="notice">{m.resting_notice()}</p>
  {:else}
    <p>{m.rest_explain()}</p>
  {/if}
  {#if !context.can('rest')}
    <p class="hint">{m.rest_only_selection()}</p>
  {/if}
  <ErrorMessage failure={restChange.failure} />
  {#snippet actions()}
    <Button variant="secondary" onclick={() => (restOpen = false)}>{m.close_button()}</Button>
    {#if context.can('rest')}
      <Button variant={resting ? 'primary' : 'claim'} icon="rest" busy={restChange.busy} onclick={toggleRest}>
        {resting ? m.stop_rest_me_button() : m.rest_me_button()}
      </Button>
    {/if}
  {/snippet}
</Dialog>

<Dialog bind:open={leaveOpen} title={m.leave_title()}>
  <section class="choice">
    <p>{m.leave_device_hint()}</p>
    <Button variant="secondary" icon="exit" onclick={leaveDevice}>{m.leave_device_button()}</Button>
  </section>
  <section class="choice">
    <p>{m.leave_session_hint()}</p>
    {#if context.can('leaveSession')}
      <Button variant="danger" onclick={askLeaveSession}>{m.leave_session_button()}</Button>
    {:else}
      <p class="hint">{m.leave_session_unavailable()}</p>
    {/if}
  </section>
  {#snippet actions()}
    <Button variant="secondary" onclick={() => (leaveOpen = false)}>{m.cancel_button()}</Button>
  {/snippet}
</Dialog>

<ConfirmDialog
  bind:open={confirmingLeaveSession}
  title={m.leave_session_title()}
  text={m.leave_session_text()}
  confirmLabel={m.leave_session_button()}
  onconfirm={leaveSession}
/>

<style>
  .actions {
    display: flex;
    gap: var(--space-2);
  }

  .choice {
    display: grid;
    justify-items: start;
    gap: var(--space-2);
    padding-bottom: var(--space-3);
    border-bottom: var(--px) solid var(--border-subtle);
  }

  .choice:last-of-type {
    border-bottom: 0;
  }

  .hint {
    color: var(--text-muted);
  }

  .notice {
    color: var(--warning);
  }

  @media (max-width: 40rem) {
    .actions {
      gap: var(--space-1);
    }

    .actions :global(.action) {
      flex-direction: column;
      gap: 0;
      min-width: 3.5rem;
      padding: var(--space-1) var(--space-1);
      font-size: 0.6875rem;
      line-height: 1.1;
    }
  }

  @media (max-width: 21rem) {
    .actions :global(.action .label) {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }
  }
</style>
