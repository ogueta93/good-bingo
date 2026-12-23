<script lang="ts">
  import { leaderOf, leastDrawn, mostDrawn, topWinners } from '../../../domain/session-stats';
  import type { StatsView } from '../../../lib/protocol/StatsView';
  import { m } from '../../../paraglide/messages';
  import NumberDrawsList from '../../components/stats/NumberDrawsList.svelte';
  import RankedList, { type RankedRow } from '../../components/stats/RankedList.svelte';
  import { leaderItem, statItems, type StatItem } from '../../components/stats/StatList.svelte';
  import StatTiles from '../../components/stats/StatTiles.svelte';
  import { formatMoney } from '../../i18n/format';
  import { locale } from '../../i18n/locale.svelte';

  const PODIUM = 3;
  const NUMBERS_SHOWN = 5;

  interface Props {
    stats: StatsView;
  }

  let { stats }: Props = $props();

  const money = (cents: number) => formatMoney(cents, locale.current);

  const podium: RankedRow[] = $derived(
    topWinners(stats, PODIUM).map((entry) => ({
      key: entry.player,
      position: entry.position,
      name: entry.nickname,
      value: money(entry.totalWonCents),
    })),
  );

  const highlights: StatItem[] = $derived(
    statItems(
      { label: m.totals_games(), value: String(stats.gamesPlayed) },
      { label: m.stats_total_prizes(), value: money(stats.totalPrizesCents) },
      stats.fastestGame !== null && {
        label: m.stats_fastest_game(),
        value: m.stats_game_balls({ game: stats.fastestGame.game, balls: stats.fastestGame.balls }),
      },
      stats.slowestGame !== null && {
        label: m.stats_slowest_game(),
        value: m.stats_game_balls({ game: stats.slowestGame.game, balls: stats.slowestGame.balls }),
      },
    ),
  );

  const leaders: StatItem[] = $derived(
    statItems(
      leaderItem(m.stats_line_leader(), leaderOf(stats, stats.lineLeader), m.stats_lines_count),
      leaderItem(m.stats_bingo_leader(), leaderOf(stats, stats.bingoLeader), m.stats_bingos_count),
    ),
  );
</script>

<div class="board">
  <div class="summary">
    {#if podium.length > 0}
      <section class="podium" aria-label={m.stats_podium()}>
        <h3>{m.stats_podium()}</h3>
        <RankedList rows={podium} label={m.stats_podium()} large />
      </section>
    {/if}
    <StatTiles items={highlights} />
  </div>
  <div class="numbers">
    <NumberDrawsList numbers={mostDrawn(stats, NUMBERS_SHOWN)} label={m.stats_most_drawn_list()} ballSize="m" oneRow />
    <NumberDrawsList numbers={leastDrawn(stats, NUMBERS_SHOWN)} label={m.stats_least_drawn_list()} ballSize="m" oneRow />
    <StatTiles items={leaders} />
  </div>
</div>

<style>
  .board {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    grid-template-rows: minmax(0, 1fr);
    gap: var(--space-4);
    height: 100%;
    min-height: 0;
    overflow: hidden;
    container: stats-board / inline-size;
  }

  .summary,
  .numbers {
    display: grid;
    grid-template-rows: auto minmax(0, 1fr);
    gap: var(--space-4);
    min-height: 0;
  }

  .numbers {
    grid-template-rows: auto auto minmax(0, 1fr);
  }

  .podium {
    display: grid;
    gap: var(--space-2);
    align-content: start;
  }

  h3 {
    color: var(--text-muted);
    font-weight: 400;
  }

  @container stats-board (max-width: 40rem) {
    .board {
      grid-template-columns: 1fr;
      grid-template-rows: auto;
    }
  }
</style>
