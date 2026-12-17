<script lang="ts">
  import { m } from '../../../../paraglide/messages';
  import KitIcon from '../../../components/KitIcon.svelte';
  import Panel from '../../../components/Panel.svelte';
  import { formatMoney } from '../../../i18n/format';
  import { locale } from '../../../i18n/locale.svelte';
  import { host } from '../host-context';

  const context = host();
  const stats = $derived(context.view.public.stats);
  const money = (cents: number) => formatMoney(cents, locale.current);
</script>

<Panel title={m.session_totals_title()}>
  <dl class="summary">
    <dt>{m.totals_games()}</dt>
    <dd>{stats.gamesPlayed}</dd>
    <dt>{m.totals_pools()}</dt>
    <dd>{money(stats.totalPoolsCents)}</dd>
    <dt>{m.totals_prizes()}</dt>
    <dd>{money(stats.totalPrizesCents)}</dd>
    <dt>{m.totals_host_share()}</dt>
    <dd>{money(stats.hostShareCents)}</dd>
  </dl>
  <ul class="players">
    {#each stats.playerRanking as entry (entry.player)}
      <li>
        <p class="name">
          {#if entry.totalWonCents > 0}<KitIcon name="sym_ticket_winner" />{/if}
          {entry.nickname}
          {#if entry.left}<small>{m.player_left()}</small>{/if}
        </p>
        <p class={['net', entry.netBalanceCents >= 0 ? 'positive' : 'negative']}>{money(entry.netBalanceCents)}</p>
        <p class="detail">
          {m.player_totals({
            games: entry.gamesPlayed,
            spent: money(entry.totalSpentCents),
            won: money(entry.totalWonCents),
          })}
        </p>
      </li>
    {/each}
  </ul>
</Panel>

<style>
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

  .players {
    display: grid;
    gap: var(--space-2);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: var(--space-1) var(--space-3);
    padding: var(--space-3);
    border-radius: var(--radius-m);
    background: var(--surface-field);
  }

  .name {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    color: var(--text-strong);
    font-family: var(--font-pixel);
    font-weight: 700;
  }

  small {
    margin-left: var(--space-2);
    color: var(--text-muted);
    font-weight: 400;
  }

  .net {
    font-weight: 800;
    font-variant-numeric: tabular-nums;
  }

  .positive {
    color: var(--success);
  }

  .negative {
    color: var(--danger-text);
  }

  .detail {
    grid-column: 1 / -1;
    color: var(--text-muted);
    font-size: var(--text-s);
  }
</style>
