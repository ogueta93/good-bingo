<script lang="ts">
  import type { Snippet } from 'svelte';
  import Panel from './Panel.svelte';

  interface Props {
    open: boolean;
    title: string;
    sheet?: boolean;
    wide?: boolean;
    children: Snippet;
    actions: Snippet;
  }

  let { open = $bindable(), title, sheet = false, wide = false, children, actions }: Props = $props();

  let dialog: HTMLDialogElement | undefined = $state();
  const titleId = $props.id();

  $effect(() => {
    if (!dialog) {
      return;
    }
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  });
</script>

<dialog class={{ sheet, wide }} bind:this={dialog} aria-labelledby={titleId} onclose={() => (open = false)}>
  <Panel {title} {titleId}>
    <div class="body">{@render children()}</div>
    <div class="actions">{@render actions()}</div>
  </Panel>
</dialog>

<style>
  dialog {
    width: min(32rem, calc(100% - 2 * var(--space-4)));
    max-height: calc(100dvh - 2 * var(--space-4));
    overflow-y: auto;
    padding: 0;
    border: 0;
    background: none;
    color: var(--text-normal);
  }

  dialog.wide {
    width: min(44rem, calc(100% - 2 * var(--space-4)));
  }

  dialog::backdrop {
    background: rgb(10 7 22 / 82%);
    backdrop-filter: blur(2px);
  }

  .actions {
    position: sticky;
    bottom: 0;
    z-index: 1;
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    align-items: center;
    gap: var(--space-3);
    margin: 0 calc(-1 * var(--space-4)) calc(-1 * var(--space-4));
    padding: var(--space-3) var(--space-4);
    border-top: var(--px) solid var(--tone-deep);
    background: rgb(21 16 48);
    box-shadow: 0 calc(-4 * var(--px)) calc(8 * var(--px)) rgb(5 3 16 / 60%);
  }

  .actions > :global(.slot) {
    flex-basis: 100%;
  }

  .actions > :global(.slot:not(:has(.error))) {
    display: none;
  }

  @media (max-width: 40rem) {
    dialog.sheet {
      width: 100%;
      max-width: none;
      max-height: 85dvh;
      margin: auto 0 0;
      padding-bottom: env(safe-area-inset-bottom);
    }
  }

  @media (max-width: 30rem) {
    .actions {
      flex-direction: column-reverse;
      align-items: stretch;
    }
  }
</style>
