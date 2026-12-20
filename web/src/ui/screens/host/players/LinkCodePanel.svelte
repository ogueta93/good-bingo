<script lang="ts">
  import { m } from '../../../../paraglide/messages';
  import type { PlayerSummary } from '../../../../lib/protocol/PlayerSummary';
  import ActionButton from '../../../components/ActionButton.svelte';
  import Panel from '../../../components/Panel.svelte';
  import QrCode from '../../../components/QrCode.svelte';
  import Reveal from '../../../components/Reveal.svelte';
  import ShareLink from '../../../components/ShareLink.svelte';
  import { siteLink } from '../../../router/routes';
  import { host } from '../host-context';

  interface Props {
    player: PlayerSummary;
  }

  let { player }: Props = $props();

  const context = host();
  const code = $derived(context.view.host?.linkCodes.find((link) => link.player === player.id)?.code ?? null);
  const link = $derived(
    code === null
      ? null
      : siteLink({ name: 'join', gameCode: context.view.public.gameCode, role: 'player', linkCode: code }),
  );
  let shown = $state(false);

  async function generate() {
    await context.commands.generateLinkCode(player.id);
    shown = true;
  }
</script>

<Panel title={m.link_code_title()}>
  <p class="hint">{player.linked ? m.link_code_hint_linked() : m.link_code_hint()}</p>
  {#if code !== null && link !== null}
    <Reveal bind:shown showLabel={m.show_link_code_button()}>
      <div class="code">
        <QrCode value={link} label={m.link_code_qr_label({ nickname: player.nickname })} />
        <p class="text">{m.link_code_text({ gameCode: context.view.public.gameCode, code })}</p>
        <ShareLink url={link} message={m.share_message_link_code({ nickname: player.nickname, gameCode: context.view.public.gameCode })} />
      </div>
    </Reveal>
  {/if}
  <ActionButton variant={code === null ? 'primary' : 'secondary'} action={generate}>
    {code === null ? m.generate_link_code_button() : m.regenerate_link_code_button()}
  </ActionButton>
</Panel>

<style>
  .code {
    display: grid;
    justify-items: center;
    gap: var(--space-3);
  }

  .text {
    color: var(--text-strong);
    font-family: var(--font-code);
    font-size: calc(1.25 * var(--text-l));
    letter-spacing: 0.08em;
    text-align: center;
  }

  .hint {
    color: var(--text-muted);
  }
</style>
