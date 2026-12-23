<script lang="ts">
  import { formatTenths, leastDrawn, mostDrawn, topCards } from '../../../../domain/session-stats';
  import type { GameBallsView } from '../../../../lib/protocol/GameBallsView';
  import { m } from '../../../../paraglide/messages';
  import Panel from '../../../components/Panel.svelte';
  import NumberDrawsList from '../../../components/stats/NumberDrawsList.svelte';
  import RankedList, { type RankedRow } from '../../../components/stats/RankedList.svelte';
  import StatList, { statItems, type StatItem } from '../../../components/stats/StatList.svelte';
  import { formatMoney } from '../../../i18n/format';
  import { locale } from '../../../i18n/locale.svelte';
  import { host } from '../host-context';

  const TOP = 5;

  const context = host();
  const stats = $derived(context.view.public.stats);
  const money = (cents: number) => formatMoney(cents, locale.current);
  const gameBalls = (game: GameBallsView) => m.stats_game_balls({ game: game.game, balls: game.balls });

  const totals: StatItem[] = $derived([
    { label: m.totals_games(), value: String(stats.gamesPlayed) },
    { label: m.totals_pools(), value: money(stats.totalPoolsCents) },
    { label: m.totals_prizes(), value: money(stats.totalPrizesCents) },
    { label: m.totals_host_share(), value: money(stats.hostShareCents) },
    { label: m.stats_biggest_pool(), value: money(stats.biggestPoolCents) },
    { label: m.stats_average_pool(), value: money(stats.averagePoolCents) },
  ]);

  const games: StatItem[] = $derived(
    statItems(
      stats.fastestGame && { label: m.stats_fastest_game(), value: gameBalls(stats.fastestGame) },
      stats.slowestGame && { label: m.stats_slowest_game(), value: gameBalls(stats.slowestGame) },
      stats.averageLineBallsTenths !== null && {
        label: m.stats_average_line_balls(),
        value: formatTenths(stats.averageLineBallsTenths, locale.current),
      },
      stats.averageBingoBallsTenths !== null && {
        label: m.stats_average_bingo_balls(),
        value: formatTenths(stats.averageBingoBallsTenths, locale.current),
      },
    ),
  );

  const players: RankedRow[] = $derived(
    stats.playerRanking.map((entry) => ({
      key: entry.player,
      position: entry.position,
      name: entry.nickname,
      note: entry.left ? m.player_left() : undefined,
      value: money(entry.netBalanceCents),
      tone: entry.netBalanceCents >= 0 ? 'positive' : 'negative',
      detail: [
        m.player_totals({ games: entry.gamesPlayed, spent: money(entry.totalSpentCents), won: money(entry.totalWonCents) }),
        m.stats_cards_played({ cards: entry.cardsPlayed }),
        m.stats_figures({ lines: entry.linesWon, bingos: entry.bingosWon }),
      ].join(' · '),
    })),
  );

  const cards: RankedRow[] = $derived(
    topCards(stats, TOP).map((card, index) => ({
      key: card.card,
      position: index + 1,
      name: m.stats_card({ card: card.card }),
      value: money(card.totalWonCents),
      detail: m.stats_figures({ lines: card.linesWon, bingos: card.bingosWon }),
    })),
  );
</script>

<Panel title={m.session_totals_title()}>
  <StatList items={totals} />
</Panel>

{#if games.length > 0}
  <Panel title={m.stats_games_title()}>
    <StatList items={games} />
  </Panel>
{/if}

<Panel title={m.stats_ranking_title()}>
  <RankedList rows={players} label={m.stats_ranking_title()} />
</Panel>

{#if cards.length > 0}
  <Panel title={m.stats_cards_title()}>
    <RankedList rows={cards} label={m.stats_cards_title()} />
  </Panel>
{/if}

<Panel title={m.stats_numbers_title()}>
  <div class="numbers">
    <NumberDrawsList numbers={mostDrawn(stats, TOP)} label={m.stats_most_drawn_list()} />
    <NumberDrawsList numbers={leastDrawn(stats, TOP)} label={m.stats_least_drawn_list()} />
  </div>
</Panel>

<style>
  .numbers {
    display: grid;
    gap: var(--space-4);
  }
</style>
