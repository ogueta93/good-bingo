<script lang="ts">
  import { m } from '../../../paraglide/messages';
  import Button from '../../components/Button.svelte';
  import { locale } from '../../i18n/locale.svelte';
  import { reactive } from '../../reactive.svelte';
  import { services } from '../../services';
  import { speechLang } from './voice-phrases';

  const caller = services().ballCaller;
  const state = reactive(caller.state);
  const on = $derived(state.current === 'on');
  const confirmation = () => ({ text: m.voice_ready(), lang: speechLang(locale.current) });

  function toggle() {
    if (on) caller.turnOff();
    else caller.turnOn(confirmation());
  }
</script>

{#if state.current !== 'unavailable'}
  <span class={['voice', { waiting: state.current === 'needsActivation' }]} title={on ? m.voice_off_button() : m.voice_on_button()}>
    <Button
      variant={on ? 'primary' : 'secondary'}
      icon={on ? 'speaker' : 'muted'}
      iconOnly
      aria-pressed={on}
      onclick={toggle}
    >
      {m.voice_label()}
    </Button>
  </span>
{/if}

<style>
  .voice {
    display: inline-flex;
  }

  .waiting :global(.button) {
    animation: invite 1.2s steps(2, end) infinite;
  }

  @keyframes invite {
    50% {
      filter: drop-shadow(0 0 calc(4 * var(--px)) var(--neon-gold));
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .waiting :global(.button) {
      animation: none;
    }
  }
</style>
