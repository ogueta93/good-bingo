<script lang="ts">
  import { m } from '../../../paraglide/messages';
  import Button from '../../components/Button.svelte';
  import { locale } from '../../i18n/locale.svelte';
  import { reactive } from '../../reactive.svelte';
  import { services } from '../../services';
  import { speechLang } from './voice-phrases';

  const caller = services().ballCaller;
  const state = reactive(caller.state);
  const confirmation = () => ({ text: m.voice_ready(), lang: speechLang(locale.current) });
</script>

{#if state.current === 'unavailable'}
  <p class="unavailable">{m.voice_unavailable()}</p>
{:else if state.current === 'needsActivation'}
  <div class="voice">
    <Button variant="claim" onclick={() => caller.turnOn(confirmation())}>{m.voice_activate_button()}</Button>
    <Button variant="secondary" onclick={() => caller.turnOff()}>{m.voice_off_button()}</Button>
  </div>
{:else if state.current === 'on'}
  <div class="voice">
    <Button variant="secondary" aria-pressed="true" onclick={() => caller.turnOff()}>{m.voice_off_button()}</Button>
  </div>
{:else}
  <div class="voice">
    <Button variant="info" onclick={() => caller.turnOn(confirmation())}>{m.voice_on_button()}</Button>
  </div>
{/if}

<style>
  .voice {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }

  .unavailable {
    color: var(--text-muted);
  }
</style>
