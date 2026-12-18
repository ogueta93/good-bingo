<script lang="ts" module>
  const DECADE_TONES = ['#f7c531', '#2f80ed', '#3fa34d', '#8e4ec6', '#e2453c', '#f28c28', '#1fb5c9', '#e05fa3', '#5b6b8c'];

  export function toneOf(number: number): string {
    return DECADE_TONES[Math.min(Math.floor(number / 10), DECADE_TONES.length - 1)]!;
  }
</script>

<script lang="ts">
  import { BALL_GRID, BALL_SHADES } from './ball-art';
  import { digitRuns, digitsWidth, GLYPH_HEIGHT } from './pixel-digits';

  type Size = 'l' | 'xl';

  interface Props {
    number: number;
    size?: Size;
  }

  let { number, size = 'l' }: Props = $props();

  const text = $derived(String(number));
  const single = $derived(text.length === 1);
  const gap = $derived(single ? 1 : 2);
  const scale = $derived(single ? 2 : 1);
  const digits = $derived(digitRuns(text, gap));
  const x = $derived((BALL_GRID - digitsWidth(text, gap) * scale) / 2);
  const y = $derived(Math.floor((BALL_GRID - GLYPH_HEIGHT * scale) / 2));
</script>

<span class={['ball', size]} style:--tone={toneOf(number)}>
  <svg viewBox="0 0 {BALL_GRID} {BALL_GRID}" shape-rendering="crispEdges" aria-hidden="true">
    {#each BALL_SHADES as { shade, path } (shade)}
      <path class={shade} d={path} />
    {/each}
    <g class="digits" transform="translate({x} {y}) scale({scale})">
      {#each digits as run, index (index)}
        <rect x={run.x} y={run.y} width={run.width} height="1" />
      {/each}
    </g>
  </svg>
  <span class="text">{text}</span>
</span>

<style>
  .ball {
    display: inline-block;
    flex: none;
    width: var(--size);
    height: var(--size);
  }

  svg {
    display: block;
    width: 100%;
    height: 100%;
  }

  .edge { fill: color-mix(in srgb, var(--tone), #000 60%); }
  .deep { fill: color-mix(in srgb, var(--tone), #000 38%); }
  .shadow { fill: color-mix(in srgb, var(--tone), #000 18%); }
  .base { fill: var(--tone); }
  .light { fill: color-mix(in srgb, var(--tone), #fff 35%); }
  .shine { fill: color-mix(in srgb, var(--tone), #fff 80%); }
  .face { fill: #f4f4f4; }
  .faceShadow { fill: #c0cbdc; }
  .digits { fill: var(--ink-900); }

  .text {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  .l { --size: calc(36 * var(--art-px)); }
  .xl { --size: calc(60 * var(--art-px)); }
</style>
