<script lang="ts" module>
  /** One character per pixel; '.' is transparent and every other character is a palette key. */
  export type SpriteFrame = readonly string[];

  export type SpritePalette = Readonly<Record<string, string>>;
</script>

<script lang="ts">
  import { PixelRaster } from './pixel-raster';

  interface Props {
    frames: readonly SpriteFrame[];
    palette: SpritePalette;
    frameMs?: number;
    class?: string;
  }

  let { frames, palette, frameMs = 180, class: className }: Props = $props();

  const width = $derived(Math.max(...frames.flatMap((frame) => frame.map((row) => row.length))));
  const height = $derived(Math.max(...frames.map((frame) => frame.length)));
  const keys = $derived(Object.fromEntries(Object.keys(palette).map((key) => [key, key])));
  const layers = $derived.by(() => {
    const sheet = new PixelRaster(width * frames.length, height);
    frames.forEach((frame, index) => sheet.pattern(index * width, 0, frame, keys));
    return sheet.layers();
  });
</script>

<span
  class={['pixel-sprite', className]}
  style:--sprite-width={width}
  style:--sprite-height={height}
  style:--frames={frames.length}
  style:--frame-ms="{frameMs}ms"
  aria-hidden="true"
>
  <svg
    class={{ animated: frames.length > 1 }}
    viewBox="0 0 {width * frames.length} {height}"
    shape-rendering="crispEdges"
  >
    {#each layers as layer (layer.key)}
      <path fill={palette[layer.key]} d={layer.path} />
    {/each}
  </svg>
</span>

<style>
  .pixel-sprite {
    display: block;
    width: calc(var(--sprite-width) * var(--sprite-px, var(--art-px)));
    height: calc(var(--sprite-height) * var(--sprite-px, var(--art-px)));
    overflow: hidden;
  }

  svg {
    display: block;
    width: calc(var(--frames) * 100%);
    height: 100%;
  }

  .animated {
    animation: frames calc(var(--frames) * var(--frame-ms)) steps(var(--frames)) infinite;
  }

  @keyframes frames {
    to {
      transform: translateX(-100%);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .animated {
      animation: none;
    }
  }
</style>
