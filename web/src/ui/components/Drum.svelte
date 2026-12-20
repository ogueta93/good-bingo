<script lang="ts" module>
  import { toneOf } from './Ball.svelte';

  const mix = (color: string, with_: string, percent: number) => `color-mix(in srgb, ${color}, ${with_} ${percent}%)`;
  const GLASS = 'var(--drum-glass)';
  const METAL = 'var(--drum-metal)';
  const STEEL = 'var(--drum-steel)';
  const BASE = 'var(--drum-base)';

  const FILLS: Record<string, string> = {
    outline: 'var(--ink-900)',
    glassDeep: mix(GLASS, '#000', 45),
    glassShade: mix(GLASS, '#000', 22),
    glass: GLASS,
    glassLight: mix(GLASS, '#fff', 30),
    glassShine: mix(GLASS, '#fff', 85),
    wire: mix(GLASS, '#fff', 45),
    metal: METAL,
    metalLight: mix(METAL, '#fff', 45),
    metalShade: mix(METAL, '#000', 45),
    steel: STEEL,
    steelLight: mix(STEEL, '#fff', 70),
    steelShade: mix(STEEL, '#000', 30),
    base: BASE,
    baseLight: mix(BASE, '#fff', 30),
    baseShade: mix(BASE, '#000', 30),
    signBody: mix(BASE, '#000', 50),
    signText: 'var(--neon-pink)',
    signShadow: 'var(--ink-900)',
    lightA: 'var(--gold-300)',
    lightB: 'var(--neon-cyan)',
    knob: 'var(--neon-pink)',
    knobLight: mix('var(--neon-pink)', '#fff', 60),
  };

  for (let decade = 0; decade < 9; decade += 1) {
    const tone = toneOf(decade * 10);
    FILLS[`t${decade}`] = tone;
    FILLS[`t${decade}l`] = mix(tone, '#fff', 55);
    FILLS[`t${decade}d`] = mix(tone, '#000', 30);
  }

  export const fillOf = (key: string): string => FILLS[key] ?? 'transparent';
</script>

<script lang="ts">
  import { BALL_SPRITE, DRUM_BACK, DRUM_FRAMES, DRUM_FRONT, DRUM_HEIGHT, DRUM_REST, DRUM_SIGN, DRUM_WIDTH, EXIT_PATH } from './drum-art';

  interface Props {
    size?: 'small' | 'large';
    spinning?: boolean;
    exiting?: number | null;
    mirrored?: boolean;
  }

  let { size = 'large', spinning = false, exiting = null, mirrored = false }: Props = $props();


  const exitCells = $derived(
    exiting === null
      ? []
      : BALL_SPRITE.flatMap((row, y) =>
          [...row].flatMap((cell, x) => {
            const tone = toneOf(exiting!);
            const fill = cell === 'h' ? mix(tone, '#fff', 55) : cell === 'd' ? mix(tone, '#000', 30) : cell === 'x' ? tone : null;
            return fill ? [{ x: EXIT_PATH.start[0] - 3 + x, y: EXIT_PATH.start[1] - 3 + y, fill }] : [];
          }),
        ),
  );
</script>

<svg
  class={['drum', size, { spinning, drawing: exiting !== null && !spinning }]}
  viewBox="0 0 {DRUM_WIDTH} {DRUM_HEIGHT}"
  shape-rendering="crispEdges"
  aria-hidden="true"
>
  <g transform={mirrored ? `matrix(-1 0 0 1 ${DRUM_WIDTH} 0)` : undefined}>
  {#each DRUM_BACK as { key, path } (key)}
    <path d={path} class={key} style:fill={fillOf(key)} />
  {/each}
  <g class="rest">
    {#each DRUM_REST as { key, path } (key)}
      <path d={path} style:fill={fillOf(key)} />
    {/each}
  </g>
  {#each DRUM_FRAMES as frame, index (index)}
    <g class="frame" style:--frame={index}>
      {#each frame as { key, path } (key)}
        <path d={path} style:fill={fillOf(key)} />
      {/each}
    </g>
  {/each}
  {#each DRUM_FRONT as { key, path } (key)}
    <path d={path} style:fill={fillOf(key)} />
  {/each}
  {#key exiting}
    {#if exiting !== null}
      <g class="exit" style:--drop="{EXIT_PATH.drop[1] - EXIT_PATH.start[1]}px"
        style:--run="{EXIT_PATH.end[0] - EXIT_PATH.drop[0]}px"
>
        {#each exitCells as cell, index (index)}
          <rect x={cell.x} y={cell.y} width="1" height="1" style:fill={cell.fill} />
        {/each}
      </g>
    {/if}
  {/key}
  </g>
  {#each DRUM_SIGN as { key, path } (key)}
    <path d={path} class={key} style:fill={fillOf(key)} />
  {/each}
</svg>

<style>
  .drum {
    --drum-glass: #2a3fd6;
    --drum-metal: var(--neon-cyan);
    --drum-steel: var(--neon-steel);
    --drum-base: var(--neon-violet-face);
    --spin: 0.4s;
    display: block;
    flex: none;
    width: calc(80 * var(--drum-px));
    height: calc(96 * var(--drum-px));
    overflow: visible;
  }

  .large {
    --drum-px: var(--art-px);
  }

  .small {
    --drum-px: max(1px, round(down, calc(var(--art-px) / 2), 1px));
  }

  .frame,
  .exit {
    visibility: hidden;
  }

  .lightA {
    animation: blink 1.2s steps(1, end) infinite;
  }

  .lightB {
    animation: blink 1.2s steps(1, end) infinite reverse;
  }

  .spinning .rest {
    visibility: hidden;
  }

  .spinning .frame {
    animation: frame var(--spin) steps(1, end) calc(var(--frame) * var(--spin) / 8) infinite;
  }

  .drawing .rest {
    animation: hide calc(3 * var(--spin)) steps(1, end) 1;
  }

  .drawing .frame {
    animation: frame var(--spin) steps(1, end) calc(var(--frame) * var(--spin) / 8) 3;
  }

  .drawing .exit {
    animation: exit 0.7s linear 1s 1;
  }

  @keyframes frame {
    0% {
      visibility: visible;
    }
    12.5%,
    100% {
      visibility: hidden;
    }
  }

  @keyframes hide {
    0%,
    100% {
      visibility: hidden;
    }
  }

  @keyframes exit {
    0% {
      visibility: visible;
      transform: translate(0, 0);
      animation-timing-function: steps(10, end);
    }
    20% {
      transform: translate(0, var(--drop));
      animation-timing-function: steps(40, end);
    }
    100% {
      visibility: visible;
      transform: translate(var(--run), var(--drop));
    }
  }

  @keyframes blink {
    50% {
      fill: var(--ink-700);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .lightA,
    .lightB,
    .spinning .frame,
    .drawing .frame,
    .drawing .rest,
    .drawing .exit {
      animation: none;
    }

    .spinning .rest {
      visibility: visible;
    }
  }
</style>
