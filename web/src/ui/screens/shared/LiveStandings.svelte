<script lang="ts" module>
  type Move = 'up' | 'down';

  const MOVE_SECONDS = 2.5;

  const ARROW = ['..#..', '.###.', '#####'];
</script>

<script lang="ts">
  import { untrack } from 'svelte';
  import { flip } from 'svelte/animate';
  import { backOut } from 'svelte/easing';
  import { m } from '../../../paraglide/messages';
  import type { SessionView } from '../../../lib/protocol/SessionView';
  import { chanceLabel, standings } from '../../../domain/display';
  import PixelNumber from '../../components/PixelNumber.svelte';
  import PositionBadge from '../../components/PositionBadge.svelte';
  import NeonFrame from '../../components/NeonFrame.svelte';
  import { fitRows } from '../../components/fit-rows';
  import { revealedBalls } from './revealed-balls.svelte';

  interface Props {
    view: SessionView;
  }

  let { view }: Props = $props();

  const revealed = revealedBalls(() => view.public.game.drawn);
  let shownView = $state.raw(untrack(() => view));
  $effect(() => {
    if (revealed.current.length === view.public.game.drawn.length) shownView = view;
  });

  let capacity = $state(Number.POSITIVE_INFINITY);
  const current = $derived(standings(shownView));
  const shown = $derived(current.rows.slice(0, capacity));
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
    <NeonFrame tone="cyan" fill="dark" class="header">
      <span class="caption">{m.display_standings_title()}</span>
      <span class="figure neon-text">{title}</span>
    </NeonFrame>
    <div class="fit" use:fitRows={(fitting) => (capacity = fitting)}>
    <NeonFrame tone="violet" as="ol" class="rows">
      {#each shown as row, index (row.player)}
        <li class={['row', moves[row.player]]} animate:flip={{ duration: reducedMotion ? 0 : 700, easing: backOut }}>
          <PositionBadge position={index + 1} />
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
          <span class="percent"><PixelNumber value={chanceLabel(row.chance)} /></span>
        </li>
      {/each}
    </NeonFrame>
    </div>
  </section>
{/if}

<style>
  .standings {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    height: 100%;
    min-height: 0;
  }

  .fit {
    flex: 1;
    min-height: 0;
    overflow: hidden;
  }

  .standings :global(.header) {
    display: grid;
    gap: var(--space-1);
    padding: var(--space-2) var(--space-3);
    color: var(--neon-cyan);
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
    letter-spacing: 0.08em;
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
    border-bottom: var(--px) solid var(--ink-700);
    --dot: var(--px);
  }

  .row:last-child {
    border-bottom: 0;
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
    filter: drop-shadow(0 0 var(--px) var(--neon-gold-glow));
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
      background: rgb(61 255 154 / 30%);
    }
  }

  @media (orientation: landscape) and (max-height: 32rem) {
    .standings {
      gap: var(--space-1);
    }

    .standings :global(.header) {
      display: flex;
      align-items: baseline;
      justify-content: center;
      gap: var(--space-2);
      padding: 2px var(--space-2);
    }

    .caption {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }

    .figure {
      font-size: var(--text-m);
    }

    .row {
      padding: 2px var(--space-2);
    }

    .name {
      font-size: var(--text-m);
    }

    .standings :global(.rows) {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      column-gap: var(--space-3);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .up {
      animation: none;
    }
  }
</style>
