<script lang="ts">
  import { SPRITE_SIZE, spriteLayers, type SpriteName } from './card-sprites';

  interface Props {
    name: SpriteName;
    outline?: boolean;
    class?: string;
  }

  let { name, outline = false, class: className }: Props = $props();

  const layers = $derived(spriteLayers(name).filter((layer) => !outline || layer.key === 'o'));
</script>

<svg
  class={['card-sprite', outline && 'outline', className]}
  viewBox="0 0 {SPRITE_SIZE} {SPRITE_SIZE}"
  shape-rendering="crispEdges"
  aria-hidden="true"
  data-sprite={name}
>
  {#each layers as layer (layer.key)}
    <path class="key-{layer.key}" d={layer.path} />
  {/each}
</svg>

<style>
  .card-sprite {
    display: block;
    width: 100%;
    height: 100%;
  }

  .key-o { fill: var(--sprite-outline, var(--ink-900)); }
  .key-w { fill: var(--ink-000); }
  .key-r { fill: var(--sprite-red, #ff3b5c); }
  .key-R { fill: var(--sprite-red-deep, var(--red-700)); }
  .key-g { fill: var(--gold-300); }
  .key-G { fill: #c47a0a; }
  .key-c { fill: var(--neon-cyan); }
  .key-C { fill: var(--neon-cyan-face); }
  .key-p { fill: var(--sprite-pink, var(--neon-pink)); }
  .key-P { fill: var(--sprite-pink-deep, var(--neon-pink-face)); }
  .key-k { fill: var(--ink-700); }
  .key-s { fill: #9aa3c9; }
  .key-n { fill: var(--green-500); }
  .key-N { fill: var(--green-700); }

  .outline .key-o {
    fill: currentColor;
  }
</style>
