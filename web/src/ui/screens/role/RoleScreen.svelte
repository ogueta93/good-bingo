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
  import HostScreen from '../host/HostScreen.svelte';
  import PlayerScreen from '../player/PlayerScreen.svelte';
  import DisplayScreen from '../display/DisplayScreen.svelte';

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
    {:else if session.current && connection.access.role === 'player'}
      <PlayerScreen
        sender={connection}
        session={session.current}
        onleft={() => router.go({ name: 'entry', notice: null })}
        onleavedevice={() => (confirmingLeave = true)}
      />
    {:else if session.current}
      <DisplayScreen session={session.current} online={status.current.kind === 'connected'} />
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
    gap: var(--space-2) var(--space-4);
    padding: var(--space-2) var(--space-4) calc(var(--space-2) + 2 * var(--px));
    background: var(--ink-800);
    box-shadow:
      inset 0 var(--px) 0 var(--ink-700),
      inset 0 calc(-2 * var(--px)) 0 var(--ink-900),
      inset 0 calc(-3 * var(--px)) 0 var(--ink-700);
  }

  .code {
    color: var(--gold-500);
    font-family: var(--font-pixel);
    font-size: var(--text-l);
    font-weight: 700;
    letter-spacing: 0.08em;
  }

  .tools {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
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

  .display .content {
    width: min(120rem, 100%);
  }

  .loading {
    color: var(--text-muted);
  }
</style>
