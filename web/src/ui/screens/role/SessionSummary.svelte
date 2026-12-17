<script lang="ts">
  import { m } from '../../../paraglide/messages';
  import type { Role } from '../../../domain/access';
  import type { SessionState } from '../../../domain/session-state';
  import type { GamePhase } from '../../../lib/protocol/GamePhase';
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

<Panel title={m.summary_game({ number: view.public.game.number })}>
  <p class="phase">{phases[view.public.game.phase]()}</p>
  <p>{m.summary_players({ count: view.public.players.length })}</p>
  {#if me}
    <p>{m.summary_me({ nickname: me.nickname })}</p>
  {/if}
  <p class="placeholder">{placeholders[role]()}</p>
</Panel>

<style>
  .phase {
    color: var(--accent);
    font-size: var(--text-l);
    font-weight: 700;
  }

  .placeholder {
    color: var(--text-muted);
  }
</style>
