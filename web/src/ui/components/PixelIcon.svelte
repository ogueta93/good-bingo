<script lang="ts">
  import type { NeonTone } from './NeonFrame.svelte';
  import { ICON_SIZE, ICON_TONES, iconLayers, type IconName } from './pixel-icons';

  interface Props {
    name: IconName;
    tone?: NeonTone;
    class?: string;
  }

  let { name, tone, class: className }: Props = $props();

  const layers = $derived(iconLayers(name));
</script>

<svg
  class={['pixel-icon', `tone-${tone ?? ICON_TONES[name]}`, className]}
  viewBox="0 0 {ICON_SIZE} {ICON_SIZE}"
  shape-rendering="crispEdges"
  aria-hidden="true"
  data-icon={name}
>
  {#each layers as layer (layer.key)}
    <path class="key-{layer.key}" d={layer.path} />
  {/each}
</svg>

<style>
  .pixel-icon {
    flex: none;
    width: calc(12 * var(--art-px));
    height: calc(12 * var(--art-px));
    filter: drop-shadow(0 0 var(--px) var(--tone-glow));
  }

  .key-o {
    fill: var(--ink-900);
  }

  .key-t {
    fill: var(--tone);
  }

  .key-f {
    fill: var(--tone-face);
  }

  .key-d {
    fill: var(--tone-deep);
  }

  .key-l {
    fill: color-mix(in srgb, var(--tone) 45%, white);
  }

  .key-w {
    fill: var(--sand-200);
  }
</style>
