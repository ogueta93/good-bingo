<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    side: Snippet;
    cards: Snippet;
  }

  let { side, cards }: Props = $props();
</script>

<div class="play">
  <div class="side">{@render side()}</div>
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
    gap: var(--space-4);
    align-content: start;
  }

  @media (min-width: 40rem) and (orientation: landscape) {
    .play {
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(0, 1.2fr);
      column-gap: var(--space-6);
      align-items: start;
    }

    .play > :global(.my-cards.carousel) {
      align-self: stretch;
    }
  }
</style>
