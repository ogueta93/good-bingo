<script lang="ts">
  import { m } from '../../paraglide/messages';
  import KitFrame from './KitFrame.svelte';

  interface Props {
    drawn: readonly number[];
  }

  let { drawn }: Props = $props();

  const NUMBERS = Array.from({ length: 90 }, (_, index) => index + 1);
  const drawnSet = $derived(new Set(drawn));
  const last = $derived(drawn.at(-1));
  const description = $derived(
    drawn.length === 0 ? m.board_empty() : m.board_drawn({ count: drawn.length, numbers: [...drawn].sort((a, b) => a - b).join(', ') }),
  );
</script>

<KitFrame piece="main_keno_table" tone="felt" class="board-frame">
  <div class="board" role="img" aria-label={description}>
    {#each NUMBERS as number (number)}
      <span class={{ cell: true, drawn: drawnSet.has(number), last: number === last }} aria-hidden="true">{number}</span>
    {/each}
  </div>
</KitFrame>

<style>
  .board {
    display: grid;
    grid-template-columns: repeat(10, 1fr);
    gap: var(--px);
    padding: var(--px);
    background: #3e8948;
  }

  :global(.board-frame.drawn) {
    padding: calc(2 * var(--px));
  }

  .cell {
    display: grid;
    place-items: center;
    aspect-ratio: 1;
    background: #265c42;
    color: var(--ink-200);
    font-family: var(--font-pixel);
    font-size: var(--text-s);
    font-variant-numeric: tabular-nums;
  }

  .drawn {
    background: var(--gold-500);
    box-shadow:
      inset var(--px) var(--px) 0 var(--gold-300),
      inset calc(-1 * var(--px)) calc(-1 * var(--px)) 0 var(--orange-500);
    color: var(--ink-900);
    font-weight: 700;
  }

  .last {
    outline: var(--px) solid var(--ink-000);
    outline-offset: calc(-1 * var(--px));
    background: var(--ink-000);
  }
</style>
