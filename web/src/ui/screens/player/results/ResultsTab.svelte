<script lang="ts">
  import { m } from '../../../../paraglide/messages';
  import { nicknameOf } from '../../../../domain/nickname';
  import { leaderOf, mostDrawn, playerStatsOf, topWinners } from '../../../../domain/session-stats';
  import Panel from '../../../components/Panel.svelte';
  import RankedList, { type RankedRow } from '../../../components/stats/RankedList.svelte';
  import StatList, { leaderItem, statItems, type StatItem } from '../../../components/stats/StatList.svelte';
  import { formatMoney } from '../../../i18n/format';
  import { locale } from '../../../i18n/locale.svelte';
  import SettlementPanel from '../../shared/SettlementPanel.svelte';
  import { player } from '../player-context';

  const PODIUM = 3;

  const context = player();
  const view = $derived(context.view);
  const settlement = $derived(view.public.game.settlement);
  const stats = $derived(view.public.stats);
  const own = $derived(playerStatsOf(stats, view.me));
  const money = (cents: number) => formatMoney(cents, locale.current);

  const yours: StatItem[] = $derived(
    own
      ? statItems(
          { label: m.totals_games(), value: String(own.gamesPlayed) },
          { label: m.balance_spent(), value: money(own.totalSpentCents) },
          { label: m.balance_won(), value: money(own.totalWonCents) },
          {
            label: m.balance_net(),
            value: money(own.netBalanceCents),
            tone: own.netBalanceCents >= 0 ? 'positive' : 'negative',
          },
          own.linesWon > 0 && { label: m.stats_lines(), value: String(own.linesWon) },
          own.bingosWon > 0 && { label: m.stats_bingos(), value: String(own.bingosWon) },
          own.biggestPrizeCents !== null && { label: m.stats_biggest_prize(), value: money(own.biggestPrizeCents) },
          own.bestCard && {
            label: m.stats_best_card(),
            value: m.stats_card({ card: own.bestCard.card }),
            caption: money(own.bestCard.wonCents),
          },
          { label: m.stats_position(), value: m.stats_position_value({ position: own.position }) },
        )
      : [],
  );

  const mostDrawnNumber = $derived(mostDrawn(stats, 1)[0]);
  const session: StatItem[] = $derived([
    { label: m.totals_games(), value: String(stats.gamesPlayed) },
    { label: m.stats_total_prizes(), value: money(stats.totalPrizesCents) },
    ...(mostDrawnNumber
      ? [{ label: m.stats_most_drawn(), value: String(mostDrawnNumber.number), caption: m.stats_draws({ count: mostDrawnNumber.draws }) }]
      : []),
  ]);

  const winners: RankedRow[] = $derived(
    topWinners(stats, PODIUM).map((entry) => ({
      key: entry.player,
      position: entry.position,
      name: entry.nickname,
      value: money(entry.totalWonCents),
    })),
  );

  const leaders: StatItem[] = $derived(
    statItems(
      leaderItem(m.stats_line_leader(), leaderOf(stats, stats.lineLeader), m.stats_lines_count),
      leaderItem(m.stats_bingo_leader(), leaderOf(stats, stats.bingoLeader), m.stats_bingos_count),
    ),
  );
</script>

{#if settlement}
  <SettlementPanel
    spread
    {settlement}
    gameNumber={view.public.game.number}
    nicknameOf={(id) => nicknameOf(view, id)}
    highlightPlayer={view.me ?? undefined}
  />
{:else if !own}
  <p class="hint">{m.no_results()}</p>
{/if}

{#if own}
  <Panel title={m.stats_you_title()}>
    <StatList items={yours} />
  </Panel>
{/if}

{#if stats.gamesPlayed > 0}
  <Panel title={m.stats_session_title()}>
    <StatList items={session} />
  </Panel>

  {#if winners.length > 0}
    <Panel title={m.stats_others_title()}>
      <div class="others">
        <RankedList rows={winners} label={m.stats_top_winners()} />
        {#if leaders.length > 0}<StatList items={leaders} />{/if}
      </div>
    </Panel>
  {/if}
{/if}

<style>
  .hint {
    color: var(--text-muted);
  }

  .others {
    display: grid;
    gap: var(--space-4);
  }
</style>
