<script lang="ts">
  import { m } from '../../../../paraglide/messages';
  import { amountOwedCents, connectedFirst } from '../../../../domain/host-selectors';
  import ActionButton from '../../../components/ActionButton.svelte';
  import PixelIcon from '../../../components/PixelIcon.svelte';
  import { formatMoney } from '../../../i18n/format';
  import { locale } from '../../../i18n/locale.svelte';
  import { host } from '../host-context';

  const context = host();
  const players = $derived(connectedFirst(context.view.public.players));
  const id = $props.id();
</script>

<section class="payments" aria-labelledby="{id}-title">
  <h3 id="{id}-title" class="title">{m.payments_title()}</h3>
  <p class="hint">{m.payments_hint()}</p>
  <ul class="list">
    {#each players as player (player.id)}
      <li class={{ paid: player.paid, resting: player.resting }}>
        <div class="row">
        <span class="name">{player.nickname}</span>
        <span class="cards"><PixelIcon name="ticket" /><span class="count">{player.cards}</span></span>
        <span class="amount">
          {#if player.resting}
            {m.player_resting()}
          {:else}
            {formatMoney(amountOwedCents(context.view, player), locale.current)}
          {/if}
        </span>
        <span class="toggle">
          {#if player.paid}
            <ActionButton variant="claim" size="small" icon="check" action={() => context.commands.setPaid(player.id, false)}>
              {m.paid_badge()}<span class="visually-hidden"> · {m.unmark_paid_button()}</span>
            </ActionButton>
          {:else if !player.resting && player.cards > 0}
            <ActionButton variant="primary" size="small" icon="coin" action={() => context.commands.setPaid(player.id, true)}>
              {m.mark_paid_button()}
            </ActionButton>
          {/if}
        </span>
        </div>
      </li>
    {/each}
  </ul>
</section>

<style>
  .payments {
    display: grid;
    gap: var(--space-2);
    min-width: 0;
  }

  .title {
    margin: 0;
    color: var(--neon-cyan);
    font-family: var(--font-pixel);
    font-size: var(--text-s);
    text-transform: uppercase;
  }

  .hint {
    color: var(--text-muted);
    font-size: var(--text-s);
  }

  .list {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 18rem), 1fr));
    gap: var(--space-2);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li {
    container: payment / inline-size;
    padding: var(--space-1) var(--space-2);
    border-left: calc(2 * var(--px)) solid var(--neon-violet-deep);
    background: var(--ink-800);
  }

  .row {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 3.5rem 5.5rem 11rem;
    gap: var(--space-1) var(--space-3);
    align-items: center;
  }

  li.paid {
    border-left-color: var(--neon-gold);
  }

  .name {
    overflow: hidden;
    color: var(--text-strong);
    font-weight: 700;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .resting .name,
  .resting .amount {
    color: var(--text-muted);
  }

  .cards {
    display: flex;
    align-items: center;
    gap: var(--space-1);
    color: var(--text-muted);
  }

  .count {
    min-width: 2ch;
  }

  .amount {
    color: var(--text-normal);
    font-variant-numeric: tabular-nums;
    text-align: right;
  }

  .toggle {
    display: flex;
    justify-content: flex-end;
    white-space: nowrap;
  }

  @container payment (max-width: 30rem) {
    .row {
      grid-template-columns: auto auto minmax(0, 1fr);
    }

    .name {
      grid-column: 1 / -1;
      white-space: normal;
    }
  }
</style>
