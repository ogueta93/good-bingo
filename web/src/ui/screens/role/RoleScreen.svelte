<script lang="ts">
  import { m } from '../../../paraglide/messages';
  import type { SessionConnection } from '../../../application/session-connection';
  import Button from '../../components/Button.svelte';
  import Dialog from '../../components/Dialog.svelte';
  import ErrorMessage from '../../components/ErrorMessage.svelte';
  import LanguageSelector from '../../components/LanguageSelector.svelte';
  import { reactive } from '../../reactive.svelte';
  import { router } from '../../router/router.svelte';
  import ConnectionBadge from './ConnectionBadge.svelte';
  import SessionSummary from './SessionSummary.svelte';
  import HostScreen from '../host/HostScreen.svelte';

  interface Props {
    connection: SessionConnection;
  }

  let { connection }: Props = $props();

  const status = $derived(reactive(connection.status));
  const session = $derived(reactive(connection.state));
  let confirmingLeave = $state(false);

  $effect(() => {
    if (status.current.kind === 'ended' && status.current.reason === 'lostAccess') {
      router.go({ name: 'entry', notice: 'lostAccess' });
    }
  });

  function leave() {
    connection.leave();
    router.go({ name: 'entry', notice: null });
  }
</script>

<div class={['shell', connection.access.role]}>
  <header class="bar">
    <p class="code">{m.shell_game_code({ code: connection.access.gameCode })}</p>
    <ConnectionBadge status={status.current} />
    <div class="tools">
      <LanguageSelector />
      <Button variant="secondary" onclick={() => (confirmingLeave = true)}>
        {m.leave_device_button()}
      </Button>
    </div>
  </header>

  <main class="content">
    {#if status.current.kind === 'ended' && status.current.reason === 'outdated'}
      <ErrorMessage message={m.notice_outdated()} />
      <Button onclick={() => window.location.reload()}>{m.reload_button()}</Button>
    {:else if session.current && connection.access.role === 'host'}
      <HostScreen sender={connection} session={session.current} />
    {:else if session.current}
      <SessionSummary role={connection.access.role} state={session.current} />
    {:else}
      <p class="loading">{m.loading()}</p>
    {/if}
  </main>
</div>

<Dialog bind:open={confirmingLeave} title={m.leave_device_title()}>
  <p>{m.leave_device_text()}</p>
  {#snippet actions()}
    <Button variant="secondary" onclick={() => (confirmingLeave = false)}>{m.cancel_button()}</Button>
    <Button variant="danger" onclick={leave}>{m.leave_device_confirm()}</Button>
  {/snippet}
</Dialog>

<style>
  .shell {
    display: grid;
    flex: 1;
    grid-template-rows: auto 1fr;
  }

  .bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-3) var(--space-4);
    padding: var(--space-3) var(--space-4);
    border-bottom: var(--border-width) solid var(--border-subtle);
    background: var(--surface-panel);
  }

  .code {
    color: var(--text-strong);
    font-family: var(--font-mono);
    font-size: var(--text-l);
    font-weight: 700;
    letter-spacing: 0.08em;
  }

  .tools {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
    margin-left: auto;
  }

  .content {
    display: grid;
    align-content: start;
    gap: var(--space-4);
    width: min(60rem, 100%);
    margin: 0 auto;
    padding: var(--space-5) var(--space-4);
  }

  .loading {
    color: var(--text-muted);
  }
</style>
