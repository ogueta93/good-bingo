<script lang="ts">
  import { m } from '../../../../paraglide/messages';
  import { isAtCardLimit, me, owedCents, quickPickMax } from '../../../../domain/player-controls';
  import ActionButton from '../../../components/ActionButton.svelte';
  import Button from '../../../components/Button.svelte';
  import ConfirmDialog from '../../../components/ConfirmDialog.svelte';
  import HudCounter from '../../../components/HudCounter.svelte';
  import NumberField from '../../../components/NumberField.svelte';
  import Panel from '../../../components/Panel.svelte';
  import { formatMoney } from '../../../i18n/format';
  import { locale } from '../../../i18n/locale.svelte';
  import { phaseName } from '../../shared/figure-names';
  import { player } from '../player-context';
  import OwnCard from './OwnCard.svelte';

  interface Props {
    onbrowse: () => void;
  }

  let { onbrowse }: Props = $props();

  const context = player();
  const view = $derived(context.view);
  const resting = $derived(me(view)?.resting ?? false);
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

  function askRelease(card: number) {
    releasing = card;
    confirming = true;
  }
</script>

<Panel title={m.game_title({ number: view.public.game.number })} tone="green">
  <p class="phase">{phaseName(view.public.game.phase)}</p>
  <div class="counters">
    <HudCounter icon="sym_ticket" label={m.hud_cards()} value={view.ownCards.length} />
    <HudCounter icon="cur_coin" tone="red" label={m.hud_owed()} value={money(owedCents(view))} />
  </div>
  <p class="hint">{m.player_price({ price: money(view.public.config.priceCents) })}</p>

  {#if resting}
    <p class="notice">{m.resting_notice()}</p>
  {/if}

  {#if context.can('quickPick')}
    <div class="pick">
      <NumberField id="{id}-count" label={m.quick_pick_label()} bind:value={count} min={1} {max} />
      <ActionButton icon="sym_ticket" action={() => context.commands.quickPick(count, max)}>{m.quick_pick_button()}</ActionButton>
    </div>
    <Button variant="info" icon="sym_scratch_card" onclick={onbrowse}>{m.choose_cards_button()}</Button>
  {:else if isAtCardLimit(view)}
    <p class="hint">{m.card_limit_reached()}</p>
  {:else if view.public.availableCards.length === 0}
    <p class="hint">{m.no_cards_available()}</p>
  {/if}
</Panel>

<section class="cards" aria-labelledby="{id}-cards">
  <h2 id="{id}-cards" class="cards-title">{m.my_cards_title({ count: view.ownCards.length })}</h2>
  {#if view.ownCards.length === 0}
    <p class="hint">{m.player_no_cards()}</p>
  {/if}
  {#each view.ownCards as card (card.id)}
    <OwnCard {card} muted={resting}>
      {#snippet actions()}
        {#if context.can('release') && !card.onPaper}
          <Button variant="secondary" onclick={() => askRelease(card.id)}>{m.release_card_button()}</Button>
        {/if}
      {/snippet}
    </OwnCard>
  {/each}
</section>

<ConfirmDialog
  bind:open={confirming}
  title={m.release_card_title({ card: releasing ?? 0 })}
  text={m.release_card_text()}
  confirmLabel={m.release_card_button()}
  onconfirm={() => context.commands.release(releasing ?? 0)}
/>

<style>
  .phase {
    color: var(--accent);
    font-family: var(--font-pixel);
    font-size: var(--text-l);
    font-weight: 700;
  }

  .counters {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }

  .pick {
    display: flex;
    flex-wrap: wrap;
    align-items: end;
    gap: var(--space-2);
  }

  .hint {
    color: var(--text-muted);
  }

  .notice {
    color: var(--warning);
  }

  .cards {
    display: grid;
    gap: var(--space-5);
  }

  .cards-title {
    font-family: var(--font-pixel);
    font-size: var(--text-l);
  }
</style>
