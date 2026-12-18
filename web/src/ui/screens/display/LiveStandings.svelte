<script lang="ts" module>
  import type { PlateColors } from '../../components/pixel-plate';

  type Move = 'up' | 'down';

  const OUTLINE = '#181425';
  const PANEL: PlateColors = { outline: OUTLINE, light: '#3a4466', body: '#1f2238', shade: '#181425' };
  const HEADER: PlateColors = { outline: OUTLINE, light: '#2ce8f5', body: '#0099db', shade: '#124e89' };
  const PODIUM: readonly PlateColors[] = [
    { outline: OUTLINE, light: '#fee761', body: '#feae34', shade: '#f77622' },
    { outline: OUTLINE, light: '#ffffff', body: '#c0cbdc', shade: '#8b9bb4' },
    { outline: OUTLINE, light: '#ead4aa', body: '#c28569', shade: '#8a4836' },
  ];
  const REST: PlateColors = { outline: OUTLINE, light: '#5a6988', body: '#3a4466', shade: '#262b44' };
  const MOVE_SECONDS = 2.5;

  function badgeColors(position: number): PlateColors {
    return PODIUM[position] ?? REST;
  }

  const ARROW = ['..#..', '.###.', '#####'];
</script>

<script lang="ts">
  import { untrack } from 'svelte';
  import { flip } from 'svelte/animate';
  import { backOut } from 'svelte/easing';
  import { m } from '../../../paraglide/messages';
  import type { SessionView } from '../../../lib/protocol/SessionView';
  import { standings } from '../../../domain/display';
  import PixelNumber from '../../components/PixelNumber.svelte';
  import PixelPlate from '../../components/PixelPlate.svelte';

  interface Props {
    view: SessionView;
  }

  let { view }: Props = $props();

  const current = $derived(standings(view));
  const title = $derived(current.figure === 'line' ? m.figure_line() : m.figure_bingo());
  const reducedMotion = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  let moves = $state<Record<number, Move>>({});
  let positions = new Map<number, number>();
  let figure = untrack(() => current.figure);
  const timers = new Set<ReturnType<typeof setTimeout>>();

  $effect(() => {
    const { rows, figure: next } = current;
    untrack(() => {
      const changed: Record<number, Move> = {};
      if (next === figure) {
        rows.forEach((row, index) => {
          const before = positions.get(row.player);
          if (before !== undefined && before !== index) {
            changed[row.player] = before > index ? 'up' : 'down';
          }
        });
      }
      figure = next;
      positions = new Map(rows.map((row, index) => [row.player, index]));
      const players = Object.keys(changed).map(Number);
      if (players.length === 0) {
        return;
      }
      moves = { ...moves, ...changed };
      const timer = setTimeout(() => {
        timers.delete(timer);
        moves = Object.fromEntries(Object.entries(moves).filter(([player]) => !players.includes(Number(player))));
      }, MOVE_SECONDS * 1000);
      timers.add(timer);
    });
  });

  $effect(() => () => timers.forEach(clearTimeout));
</script>

{#if current.rows.length > 0}
  <section class="standings" aria-label={m.display_standings_label({ figure: title })}>
    <PixelPlate colors={HEADER} class="header">
      <span class="caption">{m.display_standings_title()}</span>
      <span class="figure">{title}</span>
    </PixelPlate>
    <PixelPlate colors={PANEL} as="ol" class="rows">
      {#each current.rows as row, index (row.player)}
        <li class={['row', moves[row.player]]} animate:flip={{ duration: reducedMotion ? 0 : 700, easing: backOut }}>
          <PixelPlate colors={badgeColors(index)} class="position"><PixelNumber value={index + 1} /></PixelPlate>
          <span class="name">{row.nickname}</span>
          <span class="move" aria-hidden="true">
            {#if moves[row.player]}
              <svg viewBox="0 0 5 3" shape-rendering="crispEdges">
                {#each ARROW as line, y (y)}
                  {#each [...line] as cell, x (x)}
                    {#if cell === '#'}<rect {x} {y} width="1" height="1" />{/if}
                  {/each}
                {/each}
              </svg>
            {/if}
          </span>
          <span class="percent"><PixelNumber value={`${row.percent}%`} /></span>
        </li>
      {/each}
    </PixelPlate>
  </section>
{/if}

<style>
  .standings {
    display: grid;
    gap: var(--px);
    filter: drop-shadow(0 calc(3 * var(--px)) 0 rgb(0 0 0 / 45%));
  }

  .standings :global(.header) {
    display: grid;
    gap: var(--space-1);
    padding: var(--space-1) var(--space-3);
    color: var(--ink-000);
    text-align: center;
  }

  .caption {
    font-family: var(--font-pixel);
    font-size: var(--text-s);
    text-transform: uppercase;
    letter-spacing: 0.08em;
  }

  .figure {
    font-family: var(--font-pixel);
    font-size: var(--text-xl);
    font-weight: 700;
    text-shadow: var(--px) var(--px) 0 var(--ink-900);
    text-transform: uppercase;
  }

  .standings :global(.rows) {
    display: grid;
    margin: 0;
    padding: var(--space-1);
    list-style: none;
  }

  .row {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) calc(5 * var(--px)) auto;
    align-items: center;
    gap: var(--space-2);
    padding: var(--space-1) var(--space-2);
    border-bottom: var(--px) solid var(--ink-800);
    --dot: var(--px);
  }

  .row:last-child {
    border-bottom: 0;
  }

  .row :global(.position) {
    display: grid;
    place-items: center;
    min-width: calc(17 * var(--px));
    padding: var(--px) var(--px);
    color: var(--ink-900);
  }

  .name {
    overflow: hidden;
    color: var(--text-strong);
    font-family: var(--font-pixel);
    font-size: var(--text-l);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .percent {
    color: var(--gold-300);
  }

  .move svg {
    display: block;
    width: calc(5 * var(--px));
    height: calc(3 * var(--px));
    fill: currentColor;
  }

  .up {
    animation: climb 2.5s ease-out 1;
  }

  .up .move {
    color: var(--green-500);
  }

  .down .move {
    color: var(--red-500);
  }

  .down .move svg {
    transform: rotate(180deg);
  }

  @keyframes climb {
    from {
      background: rgb(99 199 77 / 35%);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .up {
      animation: none;
    }
  }
</style>
