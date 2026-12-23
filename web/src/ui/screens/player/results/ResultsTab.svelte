<script lang="ts">
  import { m } from '../../../../paraglide/messages';
  import { nicknameOf } from '../../../../domain/nickname';
  import Panel from '../../../components/Panel.svelte';
  import { formatMoney } from '../../../i18n/format';
  import { locale } from '../../../i18n/locale.svelte';
  import SettlementPanel from '../../shared/SettlementPanel.svelte';
  import { player } from '../player-context';

  const context = player();
  const view = $derived(context.view);
  const settlement = $derived(view.public.game.settlement);
  const balance = $derived(view.public.stats.playerRanking.find((entry) => entry.player === view.me));
  const money = (cents: number) => formatMoney(cents, locale.current);
</script>

{#if settlement}
  <SettlementPanel
    spread
    {settlement}
    gameNumber={view.public.game.number}
    nicknameOf={(id) => nicknameOf(view, id)}
    highlightPlayer={view.me ?? undefined}
  />
{:else if !balance}
  <p class="hint">{m.no_results()}</p>
{/if}

{#if balance}
  <Panel title={m.my_balance_title()}>
    <dl class="summary">
      <dt>{m.totals_games()}</dt>
      <dd>{balance.gamesPlayed}</dd>
      <dt>{m.balance_spent()}</dt>
      <dd>{money(balance.totalSpentCents)}</dd>
      <dt>{m.balance_won()}</dt>
      <dd>{money(balance.totalWonCents)}</dd>
      <dt>{m.balance_net()}</dt>
      <dd class={balance.netBalanceCents >= 0 ? 'positive' : 'negative'}>{money(balance.netBalanceCents)}</dd>
    </dl>
  </Panel>
{/if}

<style>
  .hint {
    color: var(--text-muted);
  }

  .summary {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: var(--space-2) var(--space-3);
    margin: 0;
  }

  dd {
    margin: 0;
    color: var(--text-strong);
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    text-align: right;
  }

  .positive {
    color: var(--success);
  }

  .negative {
    color: var(--danger-text);
  }
</style>
