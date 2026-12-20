<script lang="ts">
  import { cardStyleOf } from '../../../../domain/card-styles';
  import { m } from '../../../../paraglide/messages';
  import { isAtCardLimit, me, owedCents, quickPickMax } from '../../../../domain/player-controls';
  import { extraPotCents, figurePrizeCents, prizePoolCents } from '../../../../domain/prize-pool';
  import ActionButton from '../../../components/ActionButton.svelte';
  import Button from '../../../components/Button.svelte';
  import ConfirmDialog from '../../../components/ConfirmDialog.svelte';
  import StatStrip, { type Stat } from '../../../components/StatStrip.svelte';
  import NumberField from '../../../components/NumberField.svelte';
  import Panel from '../../../components/Panel.svelte';
  import { formatMoney } from '../../../i18n/format';
  import { locale } from '../../../i18n/locale.svelte';
  import { phaseName } from '../../shared/figure-names';
  import { player } from '../player-context';
  import MyCards from './MyCards.svelte';
  import PlayLayout from './PlayLayout.svelte';
  import OwnCard from './OwnCard.svelte';

  interface Props {
    onbrowse: () => void;
  }

  let { onbrowse }: Props = $props();

  const context = player();
  const cardStyle = $derived(cardStyleOf(context.view, context.view.me));
  const view = $derived(context.view);
  const resting = $derived(me(view)?.resting ?? false);
  const paid = $derived(me(view)?.paid ?? false);
  const max = $derived(quickPickMax(view));
  const money = (cents: number) => formatMoney(cents, locale.current);
  const id = $props.id();

  let count = $state(1);
  let releasing = $state<number | null>(null);
  let confirming = $state(false);

  $effect(() => {
    if (max > 0 && count > max) {
      count = max;
    }
  });

  const stats = $derived<Stat[]>([
    { label: m.hud_cards(), value: view.ownCards.length, icon: 'ticket', tone: 'cyan' },
    { label: paid ? m.hud_paid() : m.hud_owed(), value: money(owedCents(view)), icon: 'coin', tone: paid ? 'green' : 'red' },
    { label: m.hud_card_price(), value: money(view.public.config.priceCents), icon: 'ticket', tone: 'pink' },
    { label: m.hud_pool(), value: money(prizePoolCents(view)), icon: 'bag', tone: 'green', badge: extraPotCents(view) > 0 ? m.extra_pot_badge({ amount: money(extraPotCents(view)) }) : null },
    { label: m.hud_line_prize(), value: money(figurePrizeCents(view, 'line')), icon: 'line', tone: 'violet' },
    { label: m.hud_bingo_prize(), value: money(figurePrizeCents(view, 'bingo')), icon: 'winner', tone: 'gold' },
  ]);

  function askRelease(card: number) {
    releasing = card;
    confirming = true;
  }
</script>

<PlayLayout>
  {#snippet side()}
    <Panel title={`${m.game_title({ number: view.public.game.number })} · ${phaseName(view.public.game.phase)}`} tone="green">
      <StatStrip stats={stats} />

      {#if resting}
        <p class="notice">{m.resting_notice()}</p>
      {:else if paid}
        <p class="notice paid">{m.paid_notice()}</p>
      {:else if view.ownCards.length > 0}
        <p class="notice">{m.pay_notice({ amount: money(owedCents(view)) })}</p>
      {/if}

      {#if context.can('quickPick')}
        <div class="pick">
          <NumberField id="{id}-count" label={m.quick_pick_label()} bind:value={count} min={1} {max} />
          <ActionButton icon="ticket" action={() => context.commands.quickPick(count, max)}>{m.quick_pick_button()}</ActionButton>
        </div>
        <div class="choose">
          <Button variant="info" icon="scratch" onclick={onbrowse}>{m.choose_cards_button()}</Button>
        </div>
      {:else if isAtCardLimit(view)}
        <p class="hint">{m.card_limit_reached()}</p>
      {:else if view.public.availableCards.length === 0}
        <p class="hint">{m.no_cards_available()}</p>
      {/if}
    </Panel>
  {/snippet}
  {#snippet cards()}
    <MyCards items={view.ownCards} key={(card) => card.id}>
      {#snippet card(card, fit)}
        <OwnCard {card} {cardStyle} muted={resting} compact={fit.compact} bleed={fit.bleed}>
          {#snippet aside()}
            {#if context.can('release') && !card.onPaper}
              <Button variant="secondary" size="small" icon="cross" onclick={() => askRelease(card.id)}>{m.release_short()}</Button>
            {/if}
          {/snippet}
        </OwnCard>
      {/snippet}
      {#snippet empty()}
        <p class="hint">{m.player_no_cards()}</p>
      {/snippet}
    </MyCards>
  {/snippet}
</PlayLayout>

<ConfirmDialog
  bind:open={confirming}
  title={m.release_card_title({ card: releasing ?? 0 })}
  text={m.release_card_text()}
  confirmLabel={m.release_card_button()}
  onconfirm={() => context.commands.release(releasing ?? 0)}
/>

<style>
  .pick {
    display: grid;
    grid-template-columns: minmax(0, 6rem) minmax(0, 1fr);
    align-items: end;
    gap: var(--space-2);
  }

  .pick :global(.button),
  .choose :global(.button) {
    width: 100%;
  }

  .hint {
    color: var(--text-muted);
  }

  .notice {
    color: var(--warning);
  }

  .notice.paid {
    color: var(--success);
  }
</style>
