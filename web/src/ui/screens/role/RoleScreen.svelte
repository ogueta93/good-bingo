<script lang="ts">
  import MusicControl from '../display/MusicControl.svelte';
  import VoiceControl from '../display/VoiceControl.svelte';
  import { m } from '../../../paraglide/messages';
  import type { SessionConnection } from '../../../application/session-connection';
  import Button from '../../components/Button.svelte';
  import Dialog from '../../components/Dialog.svelte';
  import ErrorMessage from '../../components/ErrorMessage.svelte';
  import LanguageSelector from '../../components/LanguageSelector.svelte';
  import { sessionCurrency } from '../../i18n/currency.svelte';
  import { reactive } from '../../reactive.svelte';
  import { router } from '../../router/router.svelte';
  import FullscreenButton from '../../components/FullscreenButton.svelte';
  import SessionBar from './SessionBar.svelte';
  import HostScreen from '../host/HostScreen.svelte';
  import PlayerScreen from '../player/PlayerScreen.svelte';
  import DisplayScreen from '../display/DisplayScreen.svelte';
  import ScreenTooSmall from '../display/ScreenTooSmall.svelte';

  interface Props {
    connection: SessionConnection;
  }

  let { connection }: Props = $props();

  const status = $derived(reactive(connection.status));
  const session = $derived(reactive(connection.state));
  const outdated = $derived(status.current.kind === 'ended' && status.current.reason === 'outdated');
  let confirmingLeave = $state(false);

  $effect(() => {
    const currency = session.current?.view.public.config.currency;
    if (currency) sessionCurrency.set(currency);
  });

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

{#if session.current && connection.access.role === 'player' && !outdated}
  <PlayerScreen
    gameCode={connection.access.gameCode}
    status={status.current}
    sender={connection}
    session={session.current}
    onleft={() => router.go({ name: 'entry', notice: null })}
    onleavedevice={leave}
  />
{:else}
  <div class={['shell', connection.access.role]}>
    <SessionBar code={connection.access.gameCode} status={status.current} compact={connection.access.role === 'host'}>
      {#if connection.access.role === 'display'}
        <VoiceControl />
        <MusicControl />
      {/if}
      <LanguageSelector compact />
      <FullscreenButton />
      <Button variant="secondary" icon="exit" title={m.leave_device_button()} onclick={() => (confirmingLeave = true)}>
        {m.leave_device_button()}
      </Button>
    </SessionBar>

    <main class="content">
      {#if outdated}
        <ErrorMessage message={m.notice_outdated()} />
        <Button onclick={() => window.location.reload()}>{m.reload_button()}</Button>
      {:else if session.current && connection.access.role === 'host'}
        <HostScreen sender={connection} session={session.current} />
      {:else if session.current && connection.access.role === 'display'}
        <DisplayScreen session={session.current} online={status.current.kind === 'connected'} />
        <ScreenTooSmall onleave={() => (confirmingLeave = true)} />
      {:else}
        <p class="loading">{m.loading()}</p>
      {/if}
    </main>
  </div>
{/if}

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

  .content {
    display: grid;
    align-content: start;
    gap: var(--space-4);
    width: min(60rem, 100%);
    margin: 0 auto;
    padding: var(--space-4);
  }

  .shell.display {
    height: 100dvh;
    overflow: hidden;
  }

  .display .content {
    width: min(120rem, 100%);
    min-height: 0;
    align-content: stretch;
    padding: var(--space-3) var(--space-4);
    overflow: hidden;
  }

  @media (orientation: landscape) and (max-height: 32rem) {
    .shell.host {
      padding-left: var(--rail-width);
    }

    .host .content {
      padding: var(--space-1) var(--space-3);
    }
  }

  .loading {
    color: var(--text-muted);
  }
</style>
