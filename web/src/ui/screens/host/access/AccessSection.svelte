<script lang="ts">
  import { m } from '../../../../paraglide/messages';
  import Button from '../../../components/Button.svelte';
  import ConfirmDialog from '../../../components/ConfirmDialog.svelte';
  import Panel from '../../../components/Panel.svelte';
  import QrCode from '../../../components/QrCode.svelte';
  import Reveal from '../../../components/Reveal.svelte';
  import ShareLink from '../../../components/ShareLink.svelte';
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

<div class="access">
  <Panel title={m.invite_title()}>
    <p class="hint">{m.invite_hint({ gameCode })}</p>
    <Reveal showLabel={m.show_invite_codes_button()}>
      <div class="links">
        <div class="link">
          <QrCode value={playerLink} label={m.invite_players_qr_label({ gameCode })} />
          <p>{m.invite_players()}</p>
          <ShareLink url={playerLink} message={m.share_message_players({ gameCode })} />
        </div>
        <div class="link">
          <QrCode value={displayLink} label={m.invite_display_qr_label({ gameCode })} />
          <p>{m.invite_display()}</p>
          <ShareLink url={displayLink} message={m.share_message_display({ gameCode })} />
        </div>
      </div>
    </Reveal>
  </Panel>

  <Panel title={m.host_access_title()}>
    <p class="hint">{m.host_access_hint()}</p>
    <Reveal bind:shown showLabel={m.show_host_code_button()}>
      <div class="link">
        <QrCode value={link} label={m.host_access_qr_label()} />
        <p class="code">{hostCode}</p>
        <ShareLink url={link} message={m.share_message_host({ gameCode })} />
      </div>
    </Reveal>
    {#if context.can('regenerateHostCode')}
      <Button variant="danger" onclick={() => (confirming = true)}>{m.regenerate_host_code_button()}</Button>
    {/if}
  </Panel>

  {#if context.can('regenerateHostCode')}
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
</div>

<style>
  .access {
    display: grid;
    gap: var(--space-4);
  }

  @media (orientation: landscape) and (min-width: 48rem) {
    .access {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: var(--space-3);
    }
  }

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
    font-family: var(--font-code);
    font-size: calc(1.25 * var(--text-xl));
    letter-spacing: 0.1em;
    overflow-wrap: anywhere;
  }

  .hint {
    color: var(--text-muted);
  }
</style>
