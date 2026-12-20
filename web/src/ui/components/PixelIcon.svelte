<script lang="ts">
  import type { NeonTone } from './NeonFrame.svelte';
  import { detailedIconLayers, detailedIconSize } from './detailed-icons';
  import { ICON_SIZE, ICON_TONES, iconLayers, isDetailedIcon, type IconName } from './pixel-icons';

  interface Props {
    name: IconName;
    tone?: NeonTone;
    class?: string;
  }

  let { name, tone, class: className }: Props = $props();

  const layers = $derived(isDetailedIcon(name) ? detailedIconLayers(name) : iconLayers(name));
  const size = $derived(isDetailedIcon(name) ? detailedIconSize(name) : ICON_SIZE);
</script>

<svg
  class={['pixel-icon', `tone-${tone ?? ICON_TONES[name]}`, className]}
  viewBox="0 0 {size} {size}"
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

  .key-y {
    fill: var(--gold-300);
  }

  .key-g {
    fill: var(--gold-500);
  }

  .key-h {
    fill: var(--neon-gold-deep);
  }

  .key-s {
    fill: color-mix(in srgb, var(--sand-200) 70%, var(--ink-900));
  }
</style>
