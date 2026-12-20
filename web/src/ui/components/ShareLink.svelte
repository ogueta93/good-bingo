<script lang="ts">
  import { m } from '../../paraglide/messages';
  import { canShareNatively, copyText, shareNatively, telegramShareUrl, whatsappShareUrl } from '../share/share-targets';
  import Button from './Button.svelte';

  interface Props {
    url: string;
    message: string;
  }

  let { url, message }: Props = $props();

  const COPIED_MS = 2500;
  const native = canShareNatively();
  let copied = $state(false);

  function open(target: string) {
    window.open(target, '_blank', 'noopener,noreferrer');
  }

  async function copy() {
    await copyText(url);
    copied = true;
    setTimeout(() => (copied = false), COPIED_MS);
  }

  async function share() {
    try {
      await shareNatively(message, url);
    } catch {
      await copy();
    }
  }
</script>

<div class="share" role="group" aria-label={m.share_label()}>
  {#if native}
    <Button size="small" variant="claim" icon="next" onclick={share}>{m.share_button()}</Button>
  {/if}
  <Button size="small" variant="primary" onclick={() => open(whatsappShareUrl(message, url))}>WhatsApp</Button>
  <Button size="small" variant="info" onclick={() => open(telegramShareUrl(message, url))}>Telegram</Button>
  <Button size="small" variant="secondary" onclick={copy}>{copied ? m.share_copied() : m.share_copy()}</Button>
</div>

<style>
  .share {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: var(--space-2);
  }
</style>
