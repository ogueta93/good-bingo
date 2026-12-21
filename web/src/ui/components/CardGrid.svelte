<script lang="ts">
  import type { Snippet } from 'svelte';
  import PixelIcon from './PixelIcon.svelte';
  import { m } from '../../paraglide/messages';
  import PixelNumber from './PixelNumber.svelte';
  import CardFrame from './CardFrame.svelte';
  import CardSprite from './CardSprite.svelte';
  import { fillerFor, OUTLINED_FILLERS } from './card-sprites';
  import type { CardStyle } from '../../lib/protocol/CardStyle';
  import { DEFAULT_CARD_STYLE } from '../../domain/card-styles';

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
    cardStyle?: CardStyle;
    compact?: boolean;
    touchSized?: boolean;
    corner?: Snippet;
  }

  let {
    layout,
    label,
    drawn = [],
    marks = [],
    highlights = [],
    problemCells,
    problemColumns,
    onnumber,
    cardStyle = DEFAULT_CARD_STYLE,
    compact = false,
    touchSized,
    corner,
  }: Props = $props();

  const touch = $derived(touchSized ?? onnumber !== undefined);

  const drawnSet = $derived(new Set([...drawn, ...highlights]));
  const markSet = $derived(new Set(marks));
  const numbers = $derived(layout.flat().filter((number): number is number => number !== null));
  const description = $derived(
    `${label}. ${m.card_numbers({ numbers: numbers.join(', ') })}` +
      (drawn.length > 0 ? ` ${m.card_drawn_count({ count: numbers.filter((number) => drawn.includes(number)).length })}` : ''),
  );

  const seed = $derived(numbers.reduce((sum, number) => sum + number, 0));
  const outlineColors = $derived(OUTLINED_FILLERS[cardStyle]);

  function emptyIndex(row: number, column: number): number {
    return layout.slice(0, row).flat().filter((number) => number === null).length +
      layout[row]!.slice(0, column).filter((number) => number === null).length;
  }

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

<CardFrame {cardStyle} {compact} {corner}>
{#if onnumber}
  <div
    class={['card', { touch }]}
    role="group"
    aria-label={label}
  >
    {#each layout as row, rowIndex (rowIndex)}
      {#each row as number, column (column)}
        {#if number === null}
          {@const index = emptyIndex(rowIndex, column)}<span
              aria-hidden="true"
              class={cellClasses(number, rowIndex, column)}
              style:color={outlineColors?.[(index + seed) % outlineColors.length]}
              ><CardSprite name={fillerFor(cardStyle, index, seed)} outline={outlineColors !== undefined} class="filler" /></span
            >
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
  <div class={['card', { touch }]} role="img" aria-label={description}>
    {#each layout as row, rowIndex (rowIndex)}
      {#each row as number, column (column)}
        {#if number === null}
          {@const index = emptyIndex(rowIndex, column)}<span
              aria-hidden="true"
              class={cellClasses(number, rowIndex, column)}
              style:color={outlineColors?.[(index + seed) % outlineColors.length]}
              ><CardSprite name={fillerFor(cardStyle, index, seed)} outline={outlineColors !== undefined} class="filler" /></span
            >
        {:else}
          <span aria-hidden="true" class={cellClasses(number, rowIndex, column)}
            ><PixelNumber value={number} />{#if markSet.has(number)}<PixelIcon name="mark" class="dauber" />{/if}</span
          >
        {/if}
      {/each}
    {/each}
  </div>
{/if}
</CardFrame>

<style>
  .card {
    position: relative;
    display: grid;
    grid-template-columns: repeat(9, 1fr);
    gap: var(--px);
    padding: var(--px);
    background: var(--card-grid-bg);
  }

  .card.touch {
    gap: 0;
  }

  .touch .cell {
    min-height: 44px;
    box-shadow:
      inset 0 0 0 1px var(--card-grid-bg),
      inset 0 0 0 var(--px) var(--card-cell-ring);
  }

  @media (orientation: landscape) and (max-height: 32rem) {
    .touch .cell {
      min-height: 1.75rem;
    }
  }

  .cell {
    position: relative;
    display: grid;
    place-items: center;
    min-height: 2rem;
    background: var(--card-cell-bg);
    box-shadow: inset 0 0 0 var(--px) var(--card-cell-ring);
    container-type: inline-size;
    color: var(--ink-900);
  }

  .cell > :global(.pixel-number) {
    --dot: max(1px, round(down, calc(100cqi / 20), 1px));
  }

  button.cell {
    min-width: 0;
    margin: 0;
    padding: 0;
    border: 0;
    cursor: pointer;
    touch-action: manipulation;
  }

  button.cell:focus-visible {
    position: relative;
    z-index: 1;
    outline: 3px solid var(--focus-ring);
    outline-offset: -3px;
  }

  .touch .empty {
    box-shadow: inset 0 0 0 1px var(--card-grid-bg);
  }

  .empty {
    background: var(--card-empty-bg);
  }

  .card:not(.touch) .empty {
    box-shadow: none;
  }

  .empty :global(.filler) {
    width: 62%;
    max-width: 2.5rem;
    height: auto;
    aspect-ratio: 1;
    filter: var(--card-filler-filter);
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
