<script lang="ts">
  import { TRACKS, type MixChannel, type Track } from '../../../domain/sounds';
  import { m } from '../../../paraglide/messages';
  import Button from '../../components/Button.svelte';
  import Dialog from '../../components/Dialog.svelte';
  import RangeField from '../../components/RangeField.svelte';
  import { reactive } from '../../reactive.svelte';
  import { services } from '../../services';

  interface Props {
    open: boolean;
  }

  let { open = $bindable() }: Props = $props();

  const TITLES: Record<Track, string> = {
    'bossa-nova': '8bit Bossa Nova',
    'mad-bossa': 'Mad Bossa',
    'shop-theme': 'Shop Theme',
    'two-left-socks': 'Two Left Socks',
    elevator: 'Elevator Music Loop',
    'electro-swing': 'Electro Swing (Step to It)',
  };

  const sound = services().displaySound;
  const playing = reactive(sound.track);
  const chosen = reactive(sound.chosen);
  const mix = reactive(sound.mix);
  const selected = $derived(playing.current ?? chosen.current);
  const status = $derived.by(() => {
    if (playing.current) return m.sound_panel_playing({ title: TITLES[playing.current] });
    if (chosen.current) return m.sound_panel_up_next({ title: TITLES[chosen.current] });
    return m.sound_panel_silent();
  });

  const channels: readonly { channel: MixChannel; label: () => string }[] = [
    { channel: 'voice', label: m.volume_voice },
    { channel: 'effects', label: m.volume_effects },
    { channel: 'music', label: m.volume_music },
  ];

  const percent = (channel: MixChannel) => Math.round(mix.current[channel] * 100);
</script>

<Dialog bind:open title={m.music_button()}>
  <section aria-label={m.sound_panel_music()}>
    <h3>{m.sound_panel_music()}</h3>
    <div class="now">
      <Button variant="info" size="small" icon="back" iconOnly title={m.previous_track_button()} onclick={() => sound.stepTrack(-1)}>
        {m.previous_track_button()}
      </Button>
      <p aria-live="polite">{status}</p>
      <Button variant="info" size="small" icon="next" iconOnly title={m.next_track_button()} onclick={() => sound.stepTrack(1)}>
        {m.next_track_button()}
      </Button>
    </div>
    <ul class="tracks">
      {#each TRACKS as track (track)}
        <li>
          <Button
            variant={track === selected ? 'info' : 'secondary'}
            size="small"
            icon={track === selected ? 'music' : undefined}
            aria-pressed={track === selected}
            onclick={() => sound.chooseTrack(track)}
          >
            {TITLES[track]}
          </Button>
        </li>
      {/each}
    </ul>
  </section>
  <section aria-label={m.sound_panel_volume()}>
    <h3>{m.sound_panel_volume()}</h3>
    <div class="levels">
      {#each channels as { channel, label } (channel)}
        <RangeField
          id={`volume-${channel}`}
          label={label()}
          value={percent(channel)}
          valueText={`${percent(channel)}%`}
          oninput={(value) => sound.setLevel(channel, value / 100)}
        />
      {/each}
    </div>
  </section>
  {#snippet actions()}
    <Button variant="secondary" onclick={() => (open = false)}>{m.sound_panel_close()}</Button>
  {/snippet}
</Dialog>

<style>
  section {
    display: grid;
    gap: var(--space-3);
  }

  section + section {
    margin-top: var(--space-5);
  }

  h3 {
    margin: 0;
    color: var(--neon-gold);
    font-size: var(--text-md, 1rem);
    text-transform: uppercase;
  }

  .now {
    display: grid;
    grid-template-columns: auto 1fr auto;
    align-items: center;
    gap: var(--space-3);
  }

  .now p {
    margin: 0;
    text-align: center;
    color: var(--text-strong);
  }

  .tracks {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-2);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .tracks :global(.button) {
    width: 100%;
    justify-content: flex-start;
  }

  .levels {
    display: grid;
    gap: var(--space-3);
  }
</style>
