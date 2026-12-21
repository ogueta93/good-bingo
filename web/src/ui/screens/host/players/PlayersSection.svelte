<script lang="ts">
  import { m } from '../../../../paraglide/messages';
  import type { PlayerSummary } from '../../../../lib/protocol/PlayerSummary';
  import { amountOwedCents, connectedFirst, playerById } from '../../../../domain/host-selectors';
  import { nicknameMatches } from '../../../../domain/nickname';
  import Button from '../../../components/Button.svelte';
  import ConfirmDialog from '../../../components/ConfirmDialog.svelte';
  import NeonFrame from '../../../components/NeonFrame.svelte';
  import Panel from '../../../components/Panel.svelte';
  import StatusBadge from '../../../components/StatusBadge.svelte';
  import TextField from '../../../components/TextField.svelte';
  import { formatMoney } from '../../../i18n/format';
  import { locale } from '../../../i18n/locale.svelte';
  import { host } from '../host-context';
  import AddPlayerForm from './AddPlayerForm.svelte';
  import PlayerDetail from './PlayerDetail.svelte';

  interface Props {
    selected: number | null;
  }

  let { selected = $bindable() }: Props = $props();

  const context = host();
  const players = $derived(context.view.public.players);
  const selectedPlayer = $derived(selected === null ? undefined : playerById(context.view, selected));
  const id = $props.id();
  let query = $state('');
  const shown = $derived(connectedFirst(players.filter((player) => nicknameMatches(player.nickname, query))));
  let expelling = $state<PlayerSummary | null>(null);
  let confirmingExpel = $state(false);

  function askExpel(player: PlayerSummary) {
    expelling = player;
    confirmingExpel = true;
  }
</script>

{#if selectedPlayer}
  <PlayerDetail player={selectedPlayer} onback={() => (selected = null)} />
{:else}
  <div class={['layout', { adding: context.can('addPlayer') }]}>
  {#if context.can('addPlayer')}
    <AddPlayerForm />
  {/if}
  <Panel title={m.players_title({ count: players.length })}>
    {#if players.length === 0}
      <p class="hint">{m.no_players()}</p>
    {:else}
      <TextField
        id="{id}-search"
        type="search"
        label={m.players_search_label()}
        placeholder={m.players_search_placeholder()}
        bind:value={query}
        autocomplete="off"
      />
      {#if shown.length === 0}
        <p class="hint">{m.players_search_empty()}</p>
      {/if}
      <ul class="players">
        {#each shown as player (player.id)}
          <li>
            <NeonFrame tone="steel" fill="dark" glow={false} class="row">
              <button type="button" class="open name" onclick={() => (selected = player.id)}>{player.nickname}</button>
              <span class="cards">
                {m.player_cards_owed({
                  count: player.cards,
                  amount: formatMoney(amountOwedCents(context.view, player), locale.current),
                })}
              </span>
              <span class="badges">
                {#if player.resting}
                  <StatusBadge tone="warning" label={m.player_resting()} />
                {/if}
                {#if player.linked}
                  <StatusBadge
                    tone={player.connected ? 'ok' : 'neutral'}
                    label={player.connected ? m.player_online() : m.player_offline()}
                  />
                {:else}
                  <StatusBadge tone="neutral" label={m.player_no_device()} />
                {/if}
              </span>
              {#if context.can('removePlayer')}
                <Button variant="danger" size="small" icon="exit" class="expel" onclick={() => askExpel(player)}>
                  {m.remove_player_button()}
                </Button>
              {/if}
            </NeonFrame>
          </li>
        {/each}
      </ul>
    {/if}
  </Panel>
  </div>
{/if}

<ConfirmDialog
  bind:open={confirmingExpel}
  title={m.remove_player_confirm_title({ nickname: expelling?.nickname ?? '' })}
  text={m.remove_player_confirm_text()}
  confirmLabel={m.remove_player_button()}
  onconfirm={() => (expelling ? context.commands.removePlayer(expelling.id) : Promise.resolve())}
/>

<style>
  .layout {
    display: grid;
    gap: var(--space-4);
    align-items: start;
  }

  @media (orientation: landscape) and (min-width: 48rem) {
    .layout.adding {
      grid-template-columns: minmax(15rem, 0.8fr) minmax(0, 1.6fr);
    }
  }

  .players {
    display: grid;
    gap: var(--space-2);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .players :global(.row) {
    position: relative;
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    gap: var(--space-2) var(--space-3);
    min-height: var(--touch-target);
    padding: var(--space-3);
    color: var(--text-normal);
  }

  .open {
    padding: 0;
    border: 0;
    background: none;
    font: inherit;
    text-align: left;
    cursor: pointer;
  }

  .open::after {
    position: absolute;
    inset: 0;
    content: '';
  }

  .players :global(.row:has(.open:hover)) {
    --tone: var(--neon-cyan);
    --tone-deep: var(--neon-cyan-deep);
  }

  .players :global(.expel) {
    position: relative;
    z-index: 1;
    justify-self: end;
  }

  .name {
    color: var(--text-strong);
    font-family: var(--font-pixel);
    font-weight: 700;
  }

  .cards {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    justify-self: end;
    font-variant-numeric: tabular-nums;
  }

  .badges {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }

  .badges:last-child {
    grid-column: 1 / -1;
  }

  .hint {
    color: var(--text-muted);
  }

  @media (orientation: landscape) and (min-width: 48rem) {
    .players :global(.row) {
      grid-template-columns: minmax(0, 1fr) auto auto auto;
      padding: var(--space-2) var(--space-3);
    }

    .name {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .badges:last-child {
      grid-column: auto;
    }
  }

  @media (orientation: landscape) and (max-height: 32rem) {
    .layout.adding {
      grid-template-columns: minmax(0, 1fr);
      gap: var(--space-3);
    }

    .players :global(.expel) {
      min-width: 2.5rem;
      padding-inline: var(--space-2);
    }

    .players :global(.expel .label) {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }
  }
</style>
