<script lang="ts">
  import type { Snippet } from 'svelte';
  import Panel from './Panel.svelte';

  interface Props {
    open: boolean;
    title: string;
    children: Snippet;
    actions: Snippet;
  }

  let { open = $bindable(), title, children, actions }: Props = $props();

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

<dialog bind:this={dialog} aria-labelledby={titleId} onclose={() => (open = false)}>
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

  dialog::backdrop {
    background: rgb(10 7 22 / 82%);
    backdrop-filter: blur(2px);
  }

  .actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: var(--space-3);
  }
</style>
