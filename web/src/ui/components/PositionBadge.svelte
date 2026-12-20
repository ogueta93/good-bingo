<script lang="ts" module>
  import type { NeonTone } from './NeonFrame.svelte';

  const PODIUM: readonly NeonTone[] = ['gold', 'cyan', 'pink'];
</script>

<script lang="ts">
  import NeonFrame from './NeonFrame.svelte';
  import PixelNumber from './PixelNumber.svelte';

  interface Props {
    position: number;
  }

  let { position }: Props = $props();
  const podium = $derived(position <= PODIUM.length);
</script>

<NeonFrame tone={PODIUM[position - 1] ?? 'steel'} fill="face" glow={podium} class="position-badge"
  ><PixelNumber value={position} /></NeonFrame
>

<style>
  :global(.position-badge) {
    --dot: var(--px);
    display: grid;
    place-items: center;
    min-width: calc(13 * var(--px));
    margin: var(--px);
    padding: var(--px);
  }
</style>
