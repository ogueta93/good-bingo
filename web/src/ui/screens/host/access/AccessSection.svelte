<script lang="ts">
  import { m } from '../../../../paraglide/messages';
  import Button from '../../../components/Button.svelte';
  import ConfirmDialog from '../../../components/ConfirmDialog.svelte';
  import Panel from '../../../components/Panel.svelte';
  import QrCode from '../../../components/QrCode.svelte';
  import { siteLink } from '../../../router/routes';
  import { host } from '../host-context';

  const context = host();
  const gameCode = $derived(context.view.public.gameCode);
  const hostCode = $derived(context.view.host?.hostCode ?? '');
  const link = $derived(siteLink({ name: 'join', gameCode, role: 'host', linkCode: null, hostCode }));
  const displayLink = $derived(siteLink({ name: 'join', gameCode, role: 'display', linkCode: null }));
  const playerLink = $derived(siteLink({ name: 'join', gameCode, role: 'player', linkCode: null }));
  let shown = $state(false);
  let confirming = $state(false);
</script>

<Panel title={m.invite_title()}>
  <p class="hint">{m.invite_hint({ gameCode })}</p>
  <div class="links">
    <div class="link">
      <QrCode value={playerLink} label={m.invite_players_qr_label({ gameCode })} />
      <p>{m.invite_players()}</p>
    </div>
    <div class="link">
      <QrCode value={displayLink} label={m.invite_display_qr_label({ gameCode })} />
      <p>{m.invite_display()}</p>
    </div>
  </div>
</Panel>

<Panel title={m.host_access_title()}>
  <p class="hint">{m.host_access_hint()}</p>
  {#if shown}
    <div class="link">
      <QrCode value={link} label={m.host_access_qr_label()} />
      <p class="code">{hostCode}</p>
    </div>
    <Button variant="secondary" onclick={() => (shown = false)}>{m.hide_host_code_button()}</Button>
  {:else}
    <Button variant="info" onclick={() => (shown = true)}>{m.show_host_code_button()}</Button>
  {/if}
</Panel>

{#if context.can('regenerateHostCode')}
  <Panel title={m.regenerate_host_code_title()}>
    <p class="hint">{m.regenerate_host_code_hint()}</p>
    <Button variant="danger" onclick={() => (confirming = true)}>{m.regenerate_host_code_button()}</Button>
  </Panel>
  <ConfirmDialog
    bind:open={confirming}
    title={m.regenerate_host_code_title()}
    text={m.regenerate_host_code_confirm_text()}
    confirmLabel={m.regenerate_host_code_button()}
    onconfirm={async () => {
      await context.commands.regenerateHostCode();
      shown = true;
    }}
  />
{/if}

<style>
  .links {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr));
    gap: var(--space-4);
  }

  .link {
    display: grid;
    justify-items: center;
    gap: var(--space-2);
    text-align: center;
  }

  .code {
    color: var(--text-strong);
    font-family: var(--font-mono);
    font-size: var(--text-xl);
    letter-spacing: 0.1em;
    overflow-wrap: anywhere;
  }

  .hint {
    color: var(--text-muted);
  }
</style>
