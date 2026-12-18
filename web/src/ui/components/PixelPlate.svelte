<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { ClassValue } from 'svelte/elements';
  import { plateImage, PLATE_SLICE, type PlateColors } from './pixel-plate';

  interface Props {
    colors: PlateColors;
    as?: string;
    class?: ClassValue;
    children?: Snippet;
    [attribute: string]: unknown;
  }

  let { colors, as = 'div', class: className, children, ...rest }: Props = $props();

  const image = $derived(plateImage(colors));
</script>

<svelte:element
  this={as}
  {...rest}
  class={['plate', className]}
  style:--plate-image={image}
  style:--plate-slice={PLATE_SLICE}
>
  {@render children?.()}
</svelte:element>

<style>
  .plate {
    border: solid calc(var(--plate-slice) * var(--px));
    border-image: var(--plate-image) var(--plate-slice) fill / calc(var(--plate-slice) * var(--px)) stretch;
  }
</style>
