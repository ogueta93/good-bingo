<script lang="ts">
  import { m } from '../../paraglide/messages';
  import { services } from '../services';
  import Button from './Button.svelte';

  interface Props {
    /** Shows the label next to the icon instead of only as the accessible name. */
    labelled?: boolean;
  }

  let { labelled = false }: Props = $props();

  const { fullscreen } = services();
  let active = $state(fullscreen.active);

  $effect(() => fullscreen.onChange(() => (active = fullscreen.active)));

  const label = $derived(active ? m.fullscreen_leave_button() : m.fullscreen_enter_button());
</script>

{#if fullscreen.available}
  <Button
    variant="secondary"
    icon={active ? 'fullscreenExit' : 'fullscreen'}
    iconOnly={!labelled}
    class="fullscreen-toggle"
    title={label}
    aria-pressed={active}
    onclick={() => fullscreen.toggle()}
  >
    {label}
  </Button>
{/if}
