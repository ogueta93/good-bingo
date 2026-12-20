<script lang="ts">
  import { digitRuns, digitsWidth, GLYPH_HEIGHT, hasGlyphs } from './pixel-digits';

  interface Props {
    value: number | string;
  }

  let { value }: Props = $props();

  const text = $derived(String(value));
  const width = $derived(digitsWidth(text));
</script>

{#if hasGlyphs(text)}
<span class="pixel-number" style:--columns={width} style:--rows={GLYPH_HEIGHT}>
  <svg viewBox="0 0 {width} {GLYPH_HEIGHT}" shape-rendering="crispEdges" aria-hidden="true">
    {#each digitRuns(text) as cell, index (index)}
      <rect x={cell.x} y={cell.y} width={cell.width} height="1" />
    {/each}
  </svg>
  <span class="text">{text}</span>
</span>
{:else}
<span class="pixel-fallback">{text}</span>
{/if}

<style>
  .pixel-number {
    display: inline-block;
    width: calc(var(--columns) * var(--dot));
    height: calc(var(--rows) * var(--dot));
    line-height: 0;
  }

  .pixel-fallback {
    font-family: var(--font-pixel);
    font-size: calc(13 * var(--dot));
    font-weight: 700;
    line-height: 1;
  }

  svg {
    display: block;
    width: 100%;
    height: 100%;
    fill: currentColor;
  }

  .text {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
</style>
