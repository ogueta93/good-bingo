<script lang="ts">
  import { extraPotCents, prizePoolCents } from '../../../domain/prize-pool';
  import { m } from '../../../paraglide/messages';
  import type { SessionView } from '../../../lib/protocol/SessionView';
  import HudCounter from '../../components/HudCounter.svelte';
  import PixelIcon from '../../components/PixelIcon.svelte';
  import Panel from '../../components/Panel.svelte';
  import QrCode from '../../components/QrCode.svelte';
  import PrizeCounters from '../shared/PrizeCounters.svelte';
  import { formatMoney } from '../../i18n/format';
  import { locale } from '../../i18n/locale.svelte';
  import { siteLink } from '../../router/routes';
  import { fitRows } from '../../components/fit-rows';
  import { hasResults } from '../../../domain/session-stats';
  import { alternation } from './alternation.svelte';
  import SessionStatsBoard from './SessionStatsBoard.svelte';

  const STATS_EVERY_MS = 10_000;

  interface Props {
    view: SessionView;
  }

  let { view }: Props = $props();

  const gameCode = $derived(view.public.gameCode);
  const players = $derived(view.public.players);
  const playerLink = $derived(siteLink({ name: 'join', gameCode, role: 'player', linkCode: null }));
  const cards = $derived(players.filter((player) => !player.resting).reduce((total, player) => total + player.cards, 0));
  const money = (cents: number) => formatMoney(cents, locale.current);

  let capacity = $state(Number.POSITIVE_INFINITY);
  const overflowing = $derived(players.length > capacity);
  const shown = $derived(overflowing ? players.slice(0, Math.max(0, capacity - 1)) : players);

  const rotation = alternation(() => hasResults(view.public.stats), STATS_EVERY_MS);
</script>

<div class="invite">
  <div class="counters">
    <HudCounter icon="ticket" label={m.hud_cards()} value={cards} />
    <HudCounter icon="coin" tone="red" label={m.hud_price()} value={money(view.public.config.priceCents)} />
    <HudCounter icon="bag" tone="green" label={m.hud_pool()} value={money(prizePoolCents(view))} badge={extraPotCents(view) > 0 ? m.extra_pot_badge({ amount: money(extraPotCents(view)) }) : null} />
    <PrizeCounters {view} />
  </div>
  <Panel title={m.display_join_title()} tone="green">
    <div class="join">
      <div class="code">
        <p class="code-label">{m.display_game_code()}</p>
        <p class="code-value">{gameCode}</p>
      </div>
      <div class="qr">
        <QrCode value={playerLink} label={m.invite_players_qr_label({ gameCode })} />
      </div>
      <p class="hint">{m.display_join_hint()}</p>
    </div>
  </Panel>

  <Panel title={rotation.second ? m.stats_title() : m.display_players_title({ count: players.length })}>
    {#key rotation.second}
    <div class="face">
    {#if rotation.second}
      <SessionStatsBoard stats={view.public.stats} />
    {:else if players.length === 0}
      <p class="hint">{m.display_no_players()}</p>
    {:else}
      <div class="fit" use:fitRows={(fitting) => (capacity = fitting)}>
      <ul class="players">
        {#each shown as player (player.id)}
          <li class={{ resting: player.resting, paid: player.paid }}>
            <span class="name">{player.nickname}</span>
            <span class="cards">
              {#if !player.resting}
                <PixelIcon name="ticket" />
                <span class="count">{m.display_player_cards({ count: player.cards })}</span>
              {/if}
              <span class="state">
                {#if player.resting}
                  <PixelIcon name="rest" /><span class="visually-hidden">{m.player_resting()}</span>
                {:else if player.paid}
                  <PixelIcon name="check" tone="green" /><span class="visually-hidden">{m.paid_badge()}</span>
                {/if}
              </span>
            </span>
          </li>
        {/each}
        {#if overflowing}
          <li class="more">{m.display_more_players({ count: players.length - shown.length })}</li>
        {/if}
      </ul>
      </div>
    {/if}
    </div>
    {/key}
  </Panel>
</div>

<style>
  .invite {
    display: grid;
    gap: var(--space-4);
    height: 100%;
    min-height: 0;
    overflow: hidden;
  }

  .invite {
    grid-template-rows: auto minmax(0, 1fr);
  }

  @media (min-width: 64rem) and (orientation: landscape) {
    .invite {
      grid-template-columns: 1.2fr 1fr;
      align-items: stretch;
    }

    .counters {
      grid-column: 1 / -1;
    }
  }

  .invite > :global(.panel) {
    display: flex;
    flex-direction: column;
    min-height: 0;
  }

  .invite > :global(.panel > .content) {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-height: 0;
  }

  .face {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-height: 0;
    animation: face-in 600ms ease-out both;
  }

  @keyframes face-in {
    from {
      opacity: 0;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .face {
      animation: none;
    }
  }

  .fit {
    flex: 1;
    min-height: 0;
    overflow: hidden;
    container: players / inline-size;
  }

  .more {
    justify-content: center;
    color: var(--text-muted);
    font-family: var(--font-pixel);
  }

  .join {
    display: grid;
    justify-items: center;
    gap: var(--space-4);
    text-align: center;
  }

  .qr {
    --qr-size: 100%;
    width: min(100%, clamp(12rem, 24vw, 28rem), calc(100dvh - 32rem));
  }

  .code {
    display: grid;
    gap: var(--space-2);
  }

  .code-label {
    color: var(--text-muted);
  }

  .code-value {
    color: var(--gold-300);
    font-family: var(--font-code);
    font-size: clamp(3rem, 7vw, 9rem);
    font-weight: 400;
    letter-spacing: 0.08em;
    line-height: 0.75;
    white-space: nowrap;
  }

  .hint {
    color: var(--text-muted);
  }

  .counters {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(9rem, 1fr));
    gap: var(--space-3);
  }

  .counters > :global(.hud-counter) {
    min-width: 0;
  }

  .players {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 15rem), 1fr));
    gap: var(--space-2);
    padding: 0;
    list-style: none;
  }

  li {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    gap: var(--space-2);
    padding: var(--space-2) var(--space-3);
    border-radius: var(--radius-m);
    background: var(--ink-800);
    font-size: var(--text-l);
  }

  .name {
    overflow: hidden;
    color: var(--text-strong);
    font-weight: 700;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .cards {
    display: flex;
    align-items: center;
    gap: var(--space-1);
    color: var(--text-muted);
    font-size: var(--text-m);
  }

  .count {
    min-width: 8ch;
  }

  @container players (max-width: 40rem) {
    li {
      grid-template-columns: minmax(0, 1fr);
      gap: var(--space-1);
    }
  }

  .state {
    display: inline-grid;
    width: 1.5em;
    place-items: center;
  }

  .resting .name {
    color: var(--text-muted);
  }
</style>
