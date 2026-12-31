<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    /** Left out, the cards take the whole width. */
    side?: Snippet;
    cards: Snippet;
    /** Keeps the side as a narrow column on short landscape screens, leaving the cards most of the width. */
    slim?: boolean;
    /** On short landscape screens, stacks the side as a thin bar above the cards so they take the whole width. */
    collapsed?: boolean;
    /** In portrait, keeps the side pinned under the top bar while the cards scroll beneath it. */
    pinned?: boolean;
  }

  let { side, cards, slim = false, collapsed = false, pinned = false }: Props = $props();
  let sideWidth = $state(0);
  let sideHeight = $state(0);
</script>

<div
  class={['play', { slim, collapsed, pinned, full: !side }]}
  style:--collapsed-side-width="{sideWidth}px"
  style:--collapsed-side-height="{sideHeight}px"
>
  {#if side}
    <div class="side" bind:clientWidth={sideWidth} bind:clientHeight={sideHeight}>{@render side()}</div>
  {/if}
  {@render cards()}
</div>

<style>
  .play {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
    min-height: 0;
  }

  .side {
    display: grid;
    flex: none;
    min-width: 0;
    gap: var(--space-4);
    align-content: start;
  }

  @media (orientation: portrait) {
    .pinned > .side {
      position: sticky;
      top: var(--bar-height, 0px);
      z-index: 1;
      margin: calc(-1 * var(--space-4)) calc(-1 * var(--space-4)) 0;
      padding: var(--space-3) var(--space-4);
      background: var(--surface-page);
      box-shadow: 0 var(--space-2) var(--space-3) var(--surface-page);
    }
  }

  @media (min-width: 40rem) and (orientation: landscape) {
    .play {
      display: grid;
      grid-template-columns: minmax(16rem, 0.65fr) minmax(0, 1.35fr);
      column-gap: var(--space-5);
      align-items: start;
    }

    .play.full {
      grid-template-columns: minmax(0, 1fr);
    }

    .side {
      view-transition-name: play-side;
      position: sticky;
      top: calc(var(--bar-height, 0px) + var(--space-3));
    }

    .play > :global(.my-cards.carousel) {
      align-self: stretch;
    }

    .play.full > :global(.my-cards.carousel) {
      width: min(100%, 58rem);
      margin-inline: auto;
    }

    .play > :global(:not(.side)) {
      view-transition-name: play-cards;
    }
  }

  @media (orientation: landscape) and (max-height: 32rem) {
    .play {
      --cards-height: var(--play-height);
      --play-height: calc(100dvh - var(--bar-height, 0px) - var(--dock-height, 0px) - 2 * var(--space-2));

      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
      grid-template-rows: minmax(0, 1fr);
      gap: var(--space-2) var(--space-3);
      align-items: stretch;
      height: var(--play-height);
    }

    .play.slim {
      grid-template-columns: minmax(0, var(--side-width, 16.5rem)) minmax(0, 1fr);
    }

    .play.full {
      grid-template-columns: minmax(0, 1fr);
    }

    .play.collapsed {
      --heading-inset: calc(var(--collapsed-side-width) + var(--space-3));
      --heading-min-height: var(--collapsed-side-height);

      position: relative;
      grid-template-columns: minmax(0, 1fr);
    }

    .side,
    .play > :global(:not(.side)) {
      position: static;
      min-height: 0;
      overflow-y: auto;
      overscroll-behavior: contain;
      scrollbar-width: thin;
    }

    .side {
      gap: var(--space-2);
      align-content: safe center;
    }

    .collapsed > .side {
      position: absolute;
      top: 0;
      left: 0;
      z-index: 1;
      width: max-content;
      overflow: visible;
    }

    .play > :global(:not(.side)) {
      align-content: start;
    }
  }
</style>
