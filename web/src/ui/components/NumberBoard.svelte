<script lang="ts" module>
  const mix = (color: string, with_: string, percent: number) => `color-mix(in srgb, ${color}, ${with_} ${percent}%)`;
  const TONE = 'var(--tone)';

  const FILLS: Record<string, string> = {
    outline: 'var(--ink-900)',
    cabinet: 'var(--board-cabinet)',
    cabinetLight: mix('var(--board-cabinet)', '#fff', 30),
    cabinetShade: mix('var(--board-cabinet)', '#000', 40),
    trim: mix('var(--board-trim)', '#fff', 35),
    trimShade: mix('var(--board-trim)', '#000', 45),
    sign: mix('var(--board-cabinet)', '#000', 45),
    title: 'var(--board-title)',
    titleLight: mix('var(--board-title)', '#fff', 60),
    titleShadow: 'var(--ink-900)',
    panel: 'var(--board-panel)',
    socket: mix('var(--board-panel)', '#fff', 8),
    socketShade: mix('var(--board-panel)', '#000', 45),
    socketEdge: mix('var(--board-panel)', '#000', 60),
    socketRim: mix('var(--board-panel)', '#fff', 20),
    halo: 'var(--board-halo)',
    edge: mix(TONE, '#000', 60),
    deep: mix(TONE, '#000', 38),
    shadow: mix(TONE, '#000', 18),
    base: TONE,
    light: mix(TONE, '#fff', 35),
    shine: mix(TONE, '#fff', 80),
    face: '#f4f4f4',
    faceShadow: '#c0cbdc',
  };

  const fillOf = (key: string) => FILLS[key] ?? 'transparent';
  const NEON_KEYS = new Set(['trim', 'title', 'titleLight']);
</script>

<script lang="ts">
  import { m } from '../../paraglide/messages';
  import { toneOf } from './Ball.svelte';
  import {
    BOARD_BULBS,
    BOARD_CABINET,
    BOARD_CELLS,
    BOARD_HEIGHT,
    BOARD_WIDTH,
    CELL,
    HALO,
    LIT_BALL,
    SOCKET,
  } from './board-art';

  interface Props {
    drawn: readonly number[];
  }

  let { drawn }: Props = $props();

  const id = $props.id();
  const drawnSet = $derived(new Set(drawn));
  const last = $derived(drawn.at(-1));
  const lastCell = $derived(last === undefined ? undefined : BOARD_CELLS[last - 1]);
  const description = $derived(
    drawn.length === 0 ? m.board_empty() : m.board_drawn({ count: drawn.length, numbers: [...drawn].sort((a, b) => a - b).join(', ') }),
  );
</script>

<svg class="board" viewBox="0 0 {BOARD_WIDTH} {BOARD_HEIGHT}" shape-rendering="crispEdges" role="img" aria-label={description}>
  <defs>
    <filter id="{id}-glow" x="-5%" y="-5%" width="110%" height="110%">
      <feGaussianBlur stdDeviation="1.2" result="blur" />
      <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
    </filter>
    <symbol id="{id}-socket" viewBox="0 0 {CELL} {CELL}" width={CELL} height={CELL}>
      {#each SOCKET as { key, path } (key)}<path d={path} style:fill={fillOf(key)} />{/each}
    </symbol>
    <symbol id="{id}-ball" viewBox="0 0 {CELL} {CELL}" width={CELL} height={CELL}>
      {#each LIT_BALL as { key, path } (key)}<path d={path} style:fill={fillOf(key)} />{/each}
    </symbol>
  </defs>

  {#each BOARD_CABINET as { key, path } (key)}
    {#if !NEON_KEYS.has(key)}<path d={path} style:fill={fillOf(key)} />{/if}
  {/each}
  <g filter="url(#{id}-glow)">
    {#each BOARD_CABINET as { key, path } (key)}
      {#if NEON_KEYS.has(key)}<path d={path} style:fill={fillOf(key)} />{/if}
    {/each}
  </g>

  {#each BOARD_BULBS as bulb, index (index)}
    <rect class="bulb" x={bulb.x} y={bulb.y} width="3" height="3" style:--phase={bulb.phase} />
  {/each}

  <g filter="url(#{id}-glow)">
  {#each BOARD_CELLS as cell (cell.number)}
    {@const lit = drawnSet.has(cell.number)}
    <g class={['cell', { drawn: lit, last: cell.number === last }]} data-number={cell.number}>
      <use href="#{id}-{lit ? 'ball' : 'socket'}" x={cell.x} y={cell.y} style:--tone={lit ? toneOf(cell.number) : undefined} />
      {#if lit}<path class="outline" d={cell.outline} transform="translate({cell.x} {cell.y})" />{/if}
      <path class="digits" d={cell.digits} transform="translate({cell.x} {cell.y})" />
    </g>
  {/each}
  </g>

  {#if lastCell}
    {#key lastCell.number}
      <g class="pop" style:--tone={toneOf(lastCell.number)}>
 <use href="#{id}-ball" x={lastCell.x} y={lastCell.y} />
        <path class="outline" d={lastCell.outline} transform="translate({lastCell.x} {lastCell.y})" />
        <path class="digits lit-digits" d={lastCell.digits} transform="translate({lastCell.x} {lastCell.y})" />
      </g>
      <g class="halo" transform="translate({lastCell.x - 2} {lastCell.y - 2})">
        {#each HALO as { key, path } (key)}<path d={path} style:fill={fillOf(key)} />{/each}
      </g>
    {/key}
  {/if}
</svg>

<style>
  .board {
    --board-cabinet: #1a0f3d;
    --board-trim: var(--neon-pink);
    --board-title: var(--neon-cyan);
    --board-panel: #0c0820;
    --board-halo: var(--neon-cyan);
    --bulb-on: var(--gold-300);
    --bulb-off: #3d2a0c;
    display: block;
    width: 100%;
    height: auto;
  }

  .bulb {
    fill: var(--bulb-off);
    animation: chase 0.9s steps(1, end) infinite;
    animation-delay: calc(var(--phase) * 0.3s - 0.9s);
  }

  .digits {
    fill: #6a5fae;
  }

  .drawn .digits,
  .lit-digits {
    fill: var(--ink-000);
  }

  .outline {
    fill: var(--ink-900);
  }

  .last {
    visibility: hidden;
  }

  .pop {
    transform-box: fill-box;
    transform-origin: center;
    animation: pop 0.5s cubic-bezier(0.2, 0.8, 0.3, 1.4) 1;
  }

  .halo {
    animation: glow 0.8s steps(1, end) infinite;
  }

  @keyframes chase {
    0% {
      fill: var(--bulb-on);
    }
    33.33%,
    100% {
      fill: var(--bulb-off);
    }
  }

  @keyframes pop {
    from {
      transform: scale(1.8);
    }
  }

  @keyframes glow {
    50% {
      opacity: 0;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .bulb,
    .pop,
    .halo {
      animation: none;
    }
  }
</style>
