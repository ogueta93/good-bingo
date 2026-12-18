<script lang="ts">
  import PixelIcon from './PixelIcon.svelte';
  import { m } from '../../paraglide/messages';
  import PixelNumber from './PixelNumber.svelte';

  type Layout = readonly (readonly (number | null)[])[];

  interface Props {
    layout: Layout;
    label: string;
    drawn?: readonly number[];
    marks?: readonly number[];
    highlights?: readonly number[];
    problemCells?: ReadonlySet<string>;
    problemColumns?: ReadonlySet<number>;
    onnumber?: (number: number) => void;
  }

  let { layout, label, drawn = [], marks = [], highlights = [], problemCells, problemColumns, onnumber }: Props = $props();

  const drawnSet = $derived(new Set([...drawn, ...highlights]));
  const markSet = $derived(new Set(marks));
  const numbers = $derived(layout.flat().filter((number): number is number => number !== null));
  const description = $derived(
    `${label}. ${m.card_numbers({ numbers: numbers.join(', ') })}` +
      (drawn.length > 0 ? ` ${m.card_drawn_count({ count: numbers.filter((number) => drawn.includes(number)).length })}` : ''),
  );

  let focused = $state<number | null>(null);
  const tabStop = $derived(focused !== null && numbers.includes(focused) ? focused : numbers[0]);

  function cellClasses(number: number | null, row: number, column: number) {
    return {
      cell: true,
      empty: number === null,
      drawn: number !== null && drawnSet.has(number),
      marked: number !== null && markSet.has(number),
      problem: problemCells?.has(`${row}-${column}`) || problemColumns?.has(column),
    };
  }

  function neighbour(number: number, key: string): number | undefined {
    const row = layout.findIndex((cells) => cells.includes(number));
    const column = layout[row]?.indexOf(number) ?? 0;
    if (key === 'ArrowLeft') return numbers[numbers.indexOf(number) - 1];
    if (key === 'ArrowRight') return numbers[numbers.indexOf(number) + 1];
    if (key === 'Home') return numbers[0];
    if (key === 'End') return numbers.at(-1);
    const step = key === 'ArrowUp' ? -1 : key === 'ArrowDown' ? 1 : 0;
    if (step === 0) return undefined;
    for (const cells of step < 0 ? layout.slice(0, row).reverse() : layout.slice(row + 1)) {
      const nearest = closestInRow(cells, column);
      if (nearest !== undefined) return nearest;
    }
    return undefined;
  }

  function closestInRow(row: readonly (number | null)[], column: number): number | undefined {
    for (let distance = 0; distance < row.length; distance++) {
      const candidate = row[column - distance] ?? row[column + distance];
      if (candidate !== null && candidate !== undefined) return candidate;
    }
    return undefined;
  }

  function move(event: KeyboardEvent & { currentTarget: HTMLElement }, number: number) {
    const next = neighbour(number, event.key);
    if (next === undefined) return;
    event.preventDefault();
    focused = next;
    event.currentTarget.parentElement?.querySelector<HTMLButtonElement>(`[data-number="${next}"]`)?.focus();
  }
</script>

{#if onnumber}
  <div
    class="card interactive"
    role="group"
    aria-label={label}
  >
    {#each layout as row, rowIndex (rowIndex)}
      {#each row as number, column (column)}
        {#if number === null}
          <span aria-hidden="true" class={cellClasses(number, rowIndex, column)}></span>
        {:else}
          <button
            type="button"
            data-number={number}
            class={cellClasses(number, rowIndex, column)}
            aria-pressed={markSet.has(number)}
            aria-label={markSet.has(number) ? m.card_cell_marked({ number }) : m.card_cell({ number })}
            tabindex={number === tabStop ? 0 : -1}
            onfocus={() => (focused = number)}
            onkeydown={(event) => move(event, number)}
            onclick={() => onnumber(number)}
            ><PixelNumber value={number} />{#if markSet.has(number)}<PixelIcon name="mark" class="dauber" />{/if}</button
          >
        {/if}
      {/each}
    {/each}
  </div>
{:else}
  <div class="card" role="img" aria-label={description}>
    {#each layout as row, rowIndex (rowIndex)}
      {#each row as number, column (column)}
        <span aria-hidden="true" class={cellClasses(number, rowIndex, column)}
          >{#if number !== null}<PixelNumber value={number} />{#if markSet.has(number)}<PixelIcon
              name="mark"
              class="dauber"
            />{/if}{/if}</span
        >
      {/each}
    {/each}
  </div>
{/if}

<style>
  .card {
    display: grid;
    grid-template-columns: repeat(9, 1fr);
    gap: var(--px);
    padding: calc(2 * var(--px));
    border: var(--px) solid var(--neon-violet);
    background: var(--sand-200);
    box-shadow:
      0 0 0 var(--px) var(--neon-violet-deep),
      0 0 calc(5 * var(--px)) var(--neon-violet-glow),
      inset var(--px) var(--px) 0 var(--ink-000),
      inset calc(-1 * var(--px)) calc(-1 * var(--px)) 0 #c9b796;
  }

  .card.interactive {
    gap: 0;
    padding: var(--px);
  }

  .cell {
    position: relative;
    display: grid;
    place-items: center;
    min-height: 2rem;
    background: var(--ink-000);
    container-type: inline-size;
    color: var(--ink-900);
  }

  .cell > :global(.pixel-number) {
    --dot: max(1px, round(down, calc(100cqi / 16), 1px));
  }

  button.cell {
    min-width: 0;
    min-height: 44px;
    margin: 0;
    padding: 0;
    border: 0;
    box-shadow: inset 0 0 0 1px var(--sand-200);
    cursor: pointer;
    touch-action: manipulation;
  }

  button.cell:focus-visible {
    position: relative;
    z-index: 1;
    outline: 3px solid var(--focus-ring);
    outline-offset: -3px;
  }

  .interactive .empty {
    box-shadow: inset 0 0 0 1px var(--sand-200);
  }

  .empty {
    background: transparent;
  }

  .drawn {
    background-color: var(--gold-300);
  }

  .marked {
    color: var(--neon-violet-deep);
  }

  .cell :global(.dauber) {
    position: absolute;
    inset: 50% auto auto 50%;
    width: min(92%, 2.75rem);
    height: auto;
    aspect-ratio: 1;
    transform: translate(-50%, -50%);
    mix-blend-mode: multiply;
    filter: none;
    pointer-events: none;
  }

  .problem {
    background: var(--red-500);
    color: var(--ink-000);
  }

  .empty.problem {
    background: color-mix(in srgb, var(--red-500), transparent 50%);
  }
</style>
