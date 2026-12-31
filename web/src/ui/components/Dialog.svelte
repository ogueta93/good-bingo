<script lang="ts">
  import type { Snippet } from 'svelte';
  import Panel from './Panel.svelte';

  interface Props {
    open: boolean;
    title: string;
    sheet?: boolean;
    wide?: boolean;
    /** Fills the whole screen and lets the content grow into it, beside the actions on short landscape screens. */
    fullscreen?: boolean;
    children: Snippet;
    actions: Snippet;
  }

  let { open = $bindable(), title, sheet = false, wide = false, fullscreen = false, children, actions }: Props = $props();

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

<dialog class={{ sheet, wide, fullscreen }} bind:this={dialog} aria-labelledby={titleId} onclose={() => (open = false)}>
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

  /* Blocks, not grids: browsers lay out cards, which are size containers, again for every grid around them. */
  dialog:not(.fullscreen) > :global(.panel),
  dialog:not(.fullscreen) > :global(.panel) > :global(.content) {
    display: block;
  }

  dialog:not(.fullscreen) .actions {
    margin-top: var(--space-4);
  }

  dialog.fullscreen {
    width: 100%;
    height: 100%;
    max-width: none;
    max-height: none;
    margin: 0;
    padding: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);
    overflow: hidden;
  }

  dialog.fullscreen > :global(.panel) {
    display: flex;
    flex-direction: column;
    height: calc(100% - 4 * var(--px));
  }

  dialog.fullscreen > :global(.panel) > :global(.content) {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-height: 0;
  }

  .fullscreen .body {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-height: 0;
  }

  @media (orientation: landscape) and (max-height: 32rem) {
    dialog:not(.fullscreen) {
      width: min(40rem, calc(100% - 2 * var(--space-3)));
      max-height: calc(100dvh - 2 * var(--space-2));
      overflow: hidden;
    }

    dialog.wide:not(.fullscreen) {
      width: min(60rem, 96vw);
    }

    dialog:not(.fullscreen) > :global(.panel) {
      display: flex;
      flex-direction: column;
      max-height: calc(100dvh - 2 * var(--space-2) - 4 * var(--px));
    }

    dialog > :global(.panel) > :global(.band) {
      padding-block: var(--space-1);
    }

    dialog:not(.fullscreen) > :global(.panel) > :global(.content) {
      display: flex;
      flex-direction: row;
      min-height: 0;
      padding: var(--space-3);
    }

    dialog:not(.fullscreen) .body {
      flex: 1;
      min-width: 0;
      overflow-y: auto;
    }

    dialog:not(.fullscreen) .body > :global(* + *) {
      margin-top: var(--space-3);
    }

    dialog:not(.fullscreen) .actions {
      position: static;
      flex-direction: column-reverse;
      flex-wrap: nowrap;
      justify-content: flex-start;
      align-items: stretch;
      width: 12rem;
      margin: calc(-1 * var(--space-3)) calc(-1 * var(--space-3)) calc(-1 * var(--space-3)) var(--space-3);
      padding: var(--space-3);
      overflow-y: auto;
      border-top: 0;
      border-left: var(--px) solid var(--tone-deep);
      box-shadow: none;
    }

    dialog.fullscreen > :global(.panel) > :global(.content) {
      flex-direction: row;
    }

    .fullscreen .actions {
      position: static;
      flex-direction: column-reverse;
      justify-content: center;
      align-items: stretch;
      width: 13rem;
      margin: calc(-1 * var(--space-4)) calc(-1 * var(--space-4)) calc(-1 * var(--space-4)) 0;
      border-top: 0;
      border-left: var(--px) solid var(--tone-deep);
      box-shadow: none;
    }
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
