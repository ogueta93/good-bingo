<script lang="ts">
  import { m } from '../../../../paraglide/messages';
  import Panel from '../../../components/Panel.svelte';
  import { nicknameOf } from '../../../../domain/nickname';
  import SettlementPanel from '../../shared/SettlementPanel.svelte';
  import { host } from '../host-context';
  import Correction from './Correction.svelte';
  import SessionTotals from './SessionTotals.svelte';

  const context = host();
  const settlement = $derived(context.view.public.game.settlement);
</script>

{#if settlement}
  <SettlementPanel
    spread
    {settlement}
    gameNumber={context.view.public.game.number}
    nicknameOf={(player) => nicknameOf(context.view, player)}
  />
{/if}
{#if context.can('correctWinners') && settlement}
  <Correction {settlement} />
{/if}
{#if context.view.public.stats.gamesPlayed > 0}
  <SessionTotals />
{:else if !settlement}
  <Panel title={m.results_title()}>
    <p class="hint">{m.no_results()}</p>
  </Panel>
{/if}

<style>
  .hint {
    color: var(--text-muted);
  }
</style>
