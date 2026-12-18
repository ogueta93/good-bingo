<script lang="ts">
  import PixelIcon from './PixelIcon.svelte';

  interface Props {
    kind?: 'coin' | 'bag';
  }

  let { kind = 'coin' }: Props = $props();
</script>

<PixelIcon name={kind} />
