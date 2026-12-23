<script lang="ts">
  import { m } from '../../../paraglide/messages';
  import Button from '../../components/Button.svelte';
  import { reactive } from '../../reactive.svelte';
  import { services } from '../../services';
  import SoundPanel from './SoundPanel.svelte';

  const sound = reactive(services().displaySound.state);
  let open = $state(false);
</script>

{#if sound.current !== 'unavailable'}
  <Button variant="secondary" icon="music" iconOnly title={m.music_button()} onclick={() => (open = true)}>
    {m.music_button()}
  </Button>
  <SoundPanel bind:open />
{/if}
