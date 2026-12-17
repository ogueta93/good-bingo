<script lang="ts">
  import { kitSprite } from '../../adapters/asset-kit';

  interface Props {
    name: string;
    scale?: 1 | 2 | 3;
  }

  let { name, scale = 1 }: Props = $props();

  const url = $derived(kitSprite(`sym_${name}`));
</script>

{#if url}
  <img class="kit-icon" src={url} alt="" style:--scale={scale} />
{/if}

<style>
  .kit-icon {
    width: calc(32px * var(--scale));
    height: calc(32px * var(--scale));
    image-rendering: pixelated;
    flex: none;
  }
</style>
