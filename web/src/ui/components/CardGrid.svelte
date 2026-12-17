<script lang="ts">
  import { kitPiece } from '../../adapters/asset-kit';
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

  const marker = kitPiece('sym_pick_marker');
  const drawnSet = $derived(new Set(drawn));
  const markSet = $derived(new Set(marks));
  const numbers = $derived(layout.flat().filter((number): number is number => number !== null));
  const description = $derived(
    `${label}. ${m.card_numbers({ numbers: numbers.join(', ') })}` +
      (drawn.length > 0 ? ` ${m.card_drawn_count({ count: numbers.filter((number) => drawnSet.has(number)).length })}` : ''),
  );
</script>

<div class="card" role="img" aria-label={description} style:--marker={marker ? `url(${marker})` : undefined}>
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
    gap: var(--px);
    padding: calc(2 * var(--px));
    border: var(--px) solid var(--ink-900);
    background: var(--sand-200);
    box-shadow:
      inset var(--px) var(--px) 0 var(--ink-000),
      inset calc(-1 * var(--px)) calc(-1 * var(--px)) 0 #c28569;
  }

  .cell {
    display: grid;
    place-items: center;
    min-height: 2rem;
    background: var(--ink-000) no-repeat center / contain;
    color: var(--ink-900);
    font-family: var(--font-pixel);
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }

  .empty {
    background: transparent;
  }

  .drawn {
    background-color: var(--gold-300);
  }

  .marked {
    box-shadow: inset 0 0 0 var(--px) var(--green-700);
  }

  .card[style*='--marker'] .marked {
    background-image: var(--marker);
    box-shadow: none;
  }

  .problem {
    background: var(--red-500);
    color: var(--ink-000);
  }

  .empty.problem {
    background: color-mix(in srgb, var(--red-500), transparent 50%);
  }
</style>
