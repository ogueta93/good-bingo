<script lang="ts">
  import { m } from '../../../paraglide/messages';
  import Button from '../../components/Button.svelte';
  import FullscreenButton from '../../components/FullscreenButton.svelte';
  import Panel from '../../components/Panel.svelte';

  interface Props {
    onleave: () => void;
  }

  let { onleave }: Props = $props();

  const MIN_WIDTH = 1024;
  const MIN_HEIGHT = 600;
</script>

<div class="too-small" role="alertdialog" aria-modal="true" aria-labelledby="screen-too-small-title">
  <Panel title={m.display_too_small_title()} titleId="screen-too-small-title" tone="gold">
    <div class="body">
      <p>{m.display_too_small_text({ width: MIN_WIDTH, height: MIN_HEIGHT })}</p>
      <div class="actions">
        <FullscreenButton labelled />
        <Button variant="danger" icon="exit" onclick={onleave}>{m.display_leave_button()}</Button>
      </div>
    </div>
  </Panel>
</div>

<style>
  .too-small {
    position: fixed;
    inset: 0;
    z-index: 50;
    display: none;
    place-items: center;
    padding: var(--space-4);
    background: rgb(10 7 22 / 94%);
    backdrop-filter: blur(4px);
  }

  /* Keep in step with MIN_WIDTH × MIN_HEIGHT: below it the TV layout no longer fits. */
  @media (orientation: portrait), (max-width: 63.99rem), (max-height: 37.49rem) {
    .too-small {
      display: grid;
    }

    :global(html:has(.too-small)) {
      overflow: hidden;
    }
  }

  .too-small > :global(*) {
    width: min(100%, 30rem);
  }

  .body {
    display: grid;
    gap: var(--space-4);
  }

  .body p {
    margin: 0;
    color: var(--text-strong);
  }

  .actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: var(--space-3);
  }
</style>
