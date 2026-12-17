<script lang="ts">
  import { m } from '../../../paraglide/messages';
  import type { Role } from '../../../domain/access';
  import type { SessionState } from '../../../domain/session-state';
  import type { GamePhase } from '../../../lib/protocol/GamePhase';
  import Drum from '../../components/Drum.svelte';
  import HudCounter from '../../components/HudCounter.svelte';
  import Panel from '../../components/Panel.svelte';

  interface Props {
    role: Role;
    state: SessionState;
  }

  let { role, state }: Props = $props();

  const phases: Record<GamePhase, () => string> = {
    cardSelection: () => m.phase_cardSelection(),
    drawing: () => m.phase_drawing(),
    paused: () => m.phase_paused(),
    finished: () => m.phase_finished(),
  };
  const placeholders: Record<Role, () => string> = {
    display: () => m.placeholder_display(),
    host: () => m.placeholder_host(),
    player: () => m.placeholder_player(),
  };

  const view = $derived(state.view);
  const me = $derived(view.public.players.find((player) => player.id === view.me));
</script>

<Panel title={m.summary_game({ number: view.public.game.number })} tone="green">
  <div class="top">
    <Drum size="small" spinning={view.public.game.phase === 'drawing'} />
    <p class="phase">{phases[view.public.game.phase]()}</p>
  </div>
  <HudCounter icon="sym_ticket" label={m.hud_players()} value={view.public.players.length} />
  {#if me}
    <p>{m.summary_me({ nickname: me.nickname })}</p>
  {/if}
  <p class="placeholder">{placeholders[role]()}</p>
</Panel>

<style>
  .top {
    display: flex;
    align-items: center;
    gap: var(--space-3);
  }

  .phase {
    color: var(--accent);
    font-family: var(--font-pixel);
    font-size: var(--text-l);
    font-weight: 700;
  }

  .placeholder {
    color: var(--text-muted);
  }
</style>
