<script lang="ts">
  import { m } from '../../../paraglide/messages';
  import type { SessionView } from '../../../lib/protocol/SessionView';
  import HudCounter from '../../components/HudCounter.svelte';
  import KitIcon from '../../components/KitIcon.svelte';
  import Panel from '../../components/Panel.svelte';
  import QrCode from '../../components/QrCode.svelte';
  import { formatMoney } from '../../i18n/format';
  import { locale } from '../../i18n/locale.svelte';
  import { siteLink } from '../../router/routes';

  interface Props {
    view: SessionView;
  }

  let { view }: Props = $props();

  const gameCode = $derived(view.public.gameCode);
  const players = $derived(view.public.players);
  const playerLink = $derived(siteLink({ name: 'join', gameCode, role: 'player', linkCode: null }));
  const cards = $derived(players.filter((player) => !player.resting).reduce((total, player) => total + player.cards, 0));
  const money = (cents: number) => formatMoney(cents, locale.current);
</script>

<div class="invite">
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

  <Panel title={m.display_players_title({ count: players.length })}>
    <div class="counters">
      <HudCounter icon="sym_ticket" label={m.hud_cards()} value={cards} />
      <HudCounter icon="cur_coin" tone="red" label={m.hud_price()} value={money(view.public.config.priceCents)} />
      <HudCounter icon="sym_money_bag" tone="green" label={m.hud_pool()} value={money(view.public.game.prizePoolCents)} />
    </div>
    {#if players.length === 0}
      <p class="hint">{m.display_no_players()}</p>
    {:else}
      <ul class="players">
        {#each players as player (player.id)}
          <li class={{ resting: player.resting }}>
            <span class="name">{player.nickname}</span>
            <span class="cards">
              {#if player.resting}
                {m.player_resting()}
              {:else}
                <KitIcon name="sym_ticket" />
                {m.display_player_cards({ count: player.cards })}
              {/if}
            </span>
          </li>
        {/each}
      </ul>
    {/if}
  </Panel>
</div>

<style>
  .invite {
    display: grid;
    gap: var(--space-4);
  }

  @media (min-width: 64rem) and (orientation: landscape) {
    .invite {
      grid-template-columns: 1.2fr 1fr;
      align-items: start;
    }
  }

  .join {
    display: grid;
    justify-items: center;
    gap: var(--space-4);
    text-align: center;
  }

  .qr {
    width: min(100%, clamp(12rem, 24vw, 28rem));
    padding: var(--space-3);
    background: var(--ink-000);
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
    font-family: var(--font-pixel);
    font-size: clamp(2.5rem, 5.5vw, 7rem);
    font-weight: 700;
    letter-spacing: 0.08em;
    line-height: 1;
    white-space: nowrap;
  }

  .hint {
    color: var(--text-muted);
  }

  .counters {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }

  .players {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 14rem), 1fr));
    gap: var(--space-2);
    padding: 0;
    list-style: none;
  }

  li {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: var(--space-2);
    padding: var(--space-2) var(--space-3);
    border-radius: var(--radius-m);
    background: var(--ink-800);
    font-size: var(--text-l);
  }

  .name {
    color: var(--text-strong);
    font-weight: 700;
    overflow-wrap: anywhere;
  }

  .cards {
    display: flex;
    align-items: center;
    gap: var(--space-1);
    color: var(--text-muted);
  }

  .resting .name {
    color: var(--text-muted);
  }
</style>
