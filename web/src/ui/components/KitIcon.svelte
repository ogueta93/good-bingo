<script lang="ts">
  import { kitPiece, type IconPiece } from '../../adapters/asset-kit';

  interface Props {
    name: IconPiece;
  }

  let { name }: Props = $props();

  const url = $derived(kitPiece(name));
</script>

{#if url}
  <img class="kit-icon" src={url} alt="" />
{/if}

<style>
  .kit-icon {
    width: calc(32px * var(--icon));
    height: calc(32px * var(--icon));
    flex: none;
  }
</style>
