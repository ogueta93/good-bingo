<script lang="ts">
  import { m } from '../../../../paraglide/messages';
  import { amountOwedCents, playerById } from '../../../../domain/host-selectors';
  import NeonFrame from '../../../components/NeonFrame.svelte';
  import MoneyIcon from '../../../components/MoneyIcon.svelte';
  import Panel from '../../../components/Panel.svelte';
  import StatusBadge from '../../../components/StatusBadge.svelte';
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
</script>

{#if selectedPlayer}
  <PlayerDetail player={selectedPlayer} onback={() => (selected = null)} />
{:else}
  {#if context.can('addPlayer')}
    <AddPlayerForm />
  {/if}
  <Panel title={m.players_title({ count: players.length })}>
    {#if players.length === 0}
      <p class="hint">{m.no_players()}</p>
    {:else}
      <ul class="players">
        {#each players as player (player.id)}
          <li>
            <NeonFrame as="button" tone="steel" fill="dark" glow={false} type="button" class="row" onclick={() => (selected = player.id)}>
              <span class="name">{player.nickname}</span>
              <span class="cards">
                <MoneyIcon />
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
            </NeonFrame>
          </li>
        {/each}
      </ul>
    {/if}
  </Panel>
{/if}

<style>
  .players {
    display: grid;
    gap: var(--space-2);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .players :global(.row) {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: var(--space-1) var(--space-3);
    width: 100%;
    min-height: var(--touch-target);
    padding: var(--space-3);
    color: var(--text-normal);
    font: inherit;
    text-align: left;
    cursor: pointer;
  }

  .players :global(.row:hover) {
    --tone: var(--neon-cyan);
    --tone-deep: var(--neon-cyan-deep);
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
    grid-column: 1 / -1;
    gap: var(--space-2);
  }

  .hint {
    color: var(--text-muted);
  }
</style>
