<script lang="ts">
  import { m } from '../../paraglide/messages';

  type Layout = readonly (readonly (number | null)[])[];

  interface Props {
    layout: Layout;
    label: string;
    drawn?: readonly number[];
    marks?: readonly number[];
    problemCells?: ReadonlySet<string>;
    problemColumns?: ReadonlySet<number>;
  }

  let { layout, label, drawn = [], marks = [], problemCells, problemColumns }: Props = $props();

  const drawnSet = $derived(new Set(drawn));
  const markSet = $derived(new Set(marks));
  const numbers = $derived(layout.flat().filter((number): number is number => number !== null));
  const description = $derived(
    `${label}. ${m.card_numbers({ numbers: numbers.join(', ') })}` +
      (drawn.length > 0 ? ` ${m.card_drawn_count({ count: numbers.filter((number) => drawnSet.has(number)).length })}` : ''),
  );
</script>

<div class="card" role="img" aria-label={description}>
  {#each layout as row, rowIndex (rowIndex)}
    {#each row as number, column (column)}
      <span
        aria-hidden="true"
        class={{
          cell: true,
          empty: number === null,
          drawn: number !== null && drawnSet.has(number),
          marked: number !== null && markSet.has(number),
          problem: problemCells?.has(`${rowIndex}-${column}`) || problemColumns?.has(column),
        }}>{number ?? ''}</span
      >
    {/each}
  {/each}
</div>

<style>
  .card {
    display: grid;
    grid-template-columns: repeat(9, 1fr);
    gap: 2px;
    padding: var(--space-1);
    border-radius: var(--radius-m);
    background: var(--sand-200);
  }

  .cell {
    display: grid;
    place-items: center;
    min-height: 2rem;
    border-radius: var(--radius-s);
    background: var(--ink-000);
    color: var(--ink-900);
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }

  .empty {
    background: transparent;
  }

  .drawn {
    background: var(--gold-300);
  }

  .marked {
    box-shadow: inset 0 0 0 3px var(--green-700);
  }

  .problem {
    background: var(--red-500);
    color: var(--ink-000);
  }

  .empty.problem {
    background: color-mix(in srgb, var(--red-500), transparent 50%);
  }
</style>
