<script lang="ts">
  import { m } from '../../paraglide/messages';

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

<div class="board" role="img" aria-label={description}>
  {#each NUMBERS as number (number)}
    <span class={{ cell: true, drawn: drawnSet.has(number), last: number === last }} aria-hidden="true">{number}</span>
  {/each}
</div>

<style>
  .board {
    display: grid;
    grid-template-columns: repeat(10, 1fr);
    gap: 2px;
  }

  .cell {
    display: grid;
    place-items: center;
    aspect-ratio: 1;
    border-radius: var(--radius-s);
    background: var(--surface-field);
    color: var(--text-muted);
    font-size: var(--text-s);
    font-variant-numeric: tabular-nums;
  }

  .drawn {
    background: var(--accent);
    color: var(--on-accent);
    font-weight: 700;
  }

  .last {
    outline: 3px solid var(--text-strong);
    outline-offset: -3px;
  }
</style>
