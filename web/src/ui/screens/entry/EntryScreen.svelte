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
  import ProjectCredits from './ProjectCredits.svelte';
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
  <header class="brand">
    <div class="drum"><Drum size="small" /></div>
    <div class="titles">
      <h1>{m.app_title()}</h1>
      <p class="tagline">{m.app_tagline()}</p>
    </div>
    <div class="language"><LanguageSelector compact /></div>
  </header>

  <div class="side">
    {#if route.name === 'entry' && route.notice === 'lostAccess'}
      <ErrorMessage message={m.notice_lost_access()} />
    {/if}

    <StoredAccessList accesses={stored} />

    <div class="modes">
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
    </div>
  </div>

  <div class="form">
    <Panel>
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
  </div>

  <div class="credits"><ProjectCredits /></div>
</main>

<style>
  .entry {
    display: grid;
    grid-template-areas:
      'brand'
      'side'
      'form';
    --credits-gap: clamp(0.25rem, (100dvh - 40rem) * 0.15, 0.75rem);
    --credits-room: calc(var(--credits-gap) + 0.9rem);
    position: relative;
    align-content: center;
    gap: var(--space-3);
    width: min(40rem, 100%);
    min-height: 100dvh;
    margin: 0 auto;
    padding: var(--space-3) var(--space-4) var(--credits-room);
  }

  .brand {
    grid-area: brand;
    display: flex;
    align-items: center;
    position: relative;
    gap: var(--space-3);
  }

  .drum {
    flex: none;
  }

  .language {
    align-self: flex-start;
    margin-left: auto;
    font-size: var(--text-s);
  }

  .language :global(select) {
    padding-inline: var(--space-2);
  }

  .side {
    grid-area: side;
    display: grid;
    gap: var(--space-3);
  }

  .form {
    grid-area: form;
  }

  .credits {
    position: absolute;
    inset: auto 0 var(--credits-gap);
  }

  .form :global(.panel > .content) {
    padding: var(--space-3);
  }

  .form :global(form) {
    gap: var(--space-3);
  }

  .modes :global(.segmented) {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }

  .modes :global(.option) {
    padding: var(--space-1);
    font-size: var(--text-s);
    line-height: 1.15;
  }

  .titles {
    min-width: 0;
  }

  h1 {
    white-space: nowrap;
    color: var(--accent);
    font-size: clamp(var(--text-l), 7vw, var(--text-xxl));
    line-height: 1;
  }

  .tagline {
    color: var(--text-muted);
    font-size: var(--text-s);
  }

  @media (orientation: landscape) and (min-width: 35rem) {
    .entry {
      grid-template-areas:
        'brand form'
        'side form';
      grid-template-columns: minmax(16rem, 26rem) minmax(0, 34rem);
      grid-template-rows: auto auto;
      justify-content: center;
      align-items: center;
      column-gap: var(--space-6, var(--space-5));
      width: min(64rem, 100%);
    }

    .brand {
      align-self: end;
    }

    .side {
      align-self: start;
    }

    .modes :global(.segmented) {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  @media (orientation: landscape) and (min-width: 40rem) and (min-height: 40rem) {
    .brand {
      flex-direction: column;
      align-items: flex-start;
    }

    .drum :global(.drum.small) {
      --drum-px: var(--art-px);
    }

    .language {
      position: absolute;
      top: 0;
      right: 0;
    }
  }

  @media (min-width: 40rem) {
    .entry {
      --credits-gap: clamp(0.25rem, (100dvh - 40rem) * 0.2, 2rem);
    }
  }

  @media (max-height: 44rem) {
    .tagline {
      display: none;
    }

    .form :global(.field label) {
      font-size: var(--text-s);
    }
  }

  @media (max-height: 44rem) and (orientation: portrait) {
    .drum {
      display: none;
    }
  }

  @media (orientation: portrait) and (max-width: 40rem) and (max-height: 56rem), (orientation: landscape) and (max-height: 40rem) {
    .entry,
    .side {
      gap: var(--space-2);
    }

    .form :global(form),
    .form :global(.fields) {
      gap: var(--space-2) var(--space-3);
    }

    .form :global(label),
    .form :global(.hint) {
      line-height: 1.2;
    }

    .form :global(.field label) {
      font-size: var(--text-s);
    }

    .form :global(.hint) {
      font-size: 0.75rem;
    }

    .form :global(.currency .label) {
      display: none;
    }

    .form :global(.currency .segmented) {
      flex: 1;
      gap: var(--space-1);
    }

    .form :global(.currency .option) {
      flex: 1;
      min-width: 0;
      padding-block: 0;
    }
  }

  @media (orientation: landscape) and (max-height: 32rem) {
    .entry {
      --touch-target: 2.25rem;
      grid-template-columns: minmax(10.5rem, 14rem) minmax(0, 38rem);
      column-gap: var(--space-4);
      padding-block: var(--space-2) var(--credits-room);
    }

    .form :global(.panel > .content) {
      padding: var(--space-2) var(--space-3);
    }

    .form :global(form),
    .form :global(.fields) {
      row-gap: var(--space-1);
    }

    .form :global(.field) {
      gap: 0.125rem;
    }

    .form :global(.field input) {
      padding-block: var(--space-1);
    }

    .form :global(.button) {
      min-height: var(--touch-target);
      padding-block: var(--space-1);
    }

    h1 {
      font-size: var(--text-l);
    }

    .side :global(.continue.many) {
      grid-template-columns: minmax(0, 1fr);
    }

    .drum {
      display: none;
    }
  }
</style>
