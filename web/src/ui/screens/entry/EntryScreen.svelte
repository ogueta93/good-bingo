<script lang="ts">
  import { untrack } from 'svelte';
  import { m } from '../../../paraglide/messages';
  import type { Role } from '../../../domain/access';
  import Drum from '../../components/Drum.svelte';
  import ErrorMessage from '../../components/ErrorMessage.svelte';
  import LanguageSelector from '../../components/LanguageSelector.svelte';
  import Panel from '../../components/Panel.svelte';
  import SegmentedControl from '../../components/SegmentedControl.svelte';
  import type { Route } from '../../router/routes';
  import { services } from '../../services';
  import CreateSessionForm from './CreateSessionForm.svelte';
  import JoinForm from './JoinForm.svelte';
  import StoredAccessList from './StoredAccessList.svelte';

  type Mode = 'play' | 'create' | 'display' | 'host';

  interface Props {
    route: Extract<Route, { name: 'entry' | 'join' }>;
  }

  let { route }: Props = $props();

  const app = services();
  const modeOfRole: Record<Role, Mode> = { player: 'play', display: 'display', host: 'host' };
  const roleOfMode: Record<Exclude<Mode, 'create'>, Role> = {
    play: 'player',
    display: 'display',
    host: 'host',
  };

  let mode = $state<Mode>(untrack(() => (route.name === 'join' ? modeOfRole[route.role] : 'play')));
  const stored = app.entry.stored();
</script>

<main class="entry">
  <div class="drum"><Drum /></div>
  <header class="top">
    <div>
      <h1>{m.app_title()}</h1>
      <p class="tagline">{m.app_tagline()}</p>
    </div>
    <LanguageSelector />
  </header>

  {#if route.name === 'entry' && route.notice === 'lostAccess'}
    <ErrorMessage message={m.notice_lost_access()} />
  {/if}

  <StoredAccessList accesses={stored} />

  <Panel>
    <SegmentedControl
      label={m.entry_mode_label()}
      bind:value={mode}
      options={[
        { value: 'play', label: m.mode_play() },
        { value: 'create', label: m.mode_create() },
        { value: 'display', label: m.mode_display() },
        { value: 'host', label: m.mode_host() },
      ]}
    />
    {#if mode === 'create'}
      <CreateSessionForm />
    {:else}
      {#key mode}
        <JoinForm
          role={roleOfMode[mode]}
          gameCode={route.name === 'join' ? route.gameCode : ''}
          linkCode={route.name === 'join' ? route.linkCode : null}
          hostCode={route.name === 'join' ? (route.hostCode ?? null) : null}
        />
      {/key}
    {/if}
  </Panel>
</main>

<style>
  .entry {
    display: grid;
    align-content: start;
    gap: var(--space-5);
    width: min(40rem, 100%);
    margin: 0 auto;
    padding: var(--space-5) var(--space-4) var(--space-7);
  }

  .top {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-4);
  }

  .drum {
    --drum-px: round(down, calc(var(--art-px) / 2), 1px);
    display: flex;
    justify-content: center;
  }

  @media (min-width: 64rem) {
    .entry {
      width: min(64rem, 100%);
      grid-template-columns: auto minmax(0, 40rem);
      justify-content: center;
      column-gap: var(--space-7);
    }

    .drum {
      grid-row: 1 / span 4;
      align-self: start;
      --drum-px: var(--art-px);
    }
  }

  h1 {
    font-size: var(--text-xxl);
    color: var(--accent);
  }

  .tagline {
    color: var(--text-muted);
  }
</style>
