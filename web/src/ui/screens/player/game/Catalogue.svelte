<script lang="ts">
  import { m } from '../../../../paraglide/messages';
  import {
    browseCards,
    hasFilters,
    NO_FILTERS,
    numbersOf,
    seriesOf,
    type CardFilters,
    type NumberPattern,
  } from '../../../../domain/card-filters';
  import { quickPickMax } from '../../../../domain/player-controls';
  import { cardStyleOf } from '../../../../domain/card-styles';
  import Button from '../../../components/Button.svelte';
  import CardGrid from '../../../components/CardGrid.svelte';
  import Carousel from '../../../components/Carousel.svelte';
  import Collapsible from '../../../components/Collapsible.svelte';
  import Dialog from '../../../components/Dialog.svelte';
  import ErrorMessage from '../../../components/ErrorMessage.svelte';
  import NumberToggles from '../../../components/NumberToggles.svelte';
  import SegmentedControl from '../../../components/SegmentedControl.svelte';
  import { Submission } from '../../../submission.svelte';
  import type { CardView } from '../../../../lib/protocol/CardView';
  import { player } from '../player-context';

  interface Props {
    onback: () => void;
  }

  let { onback }: Props = $props();

  const ALL_NUMBERS = Array.from({ length: 90 }, (_, index) => index + 1);
  const DIGITS = Array.from({ length: 10 }, (_, index) => index);

  type Order = 'none' | 'even' | 'odd' | 'digits';

  const context = player();
  const cardStyle = $derived(cardStyleOf(context.view, context.view.me));
  const id = $props.id();
  const available = $derived(context.view.public.availableCards);
  const allSeries = $derived(seriesOf(available));

  let favourites = $state<ReadonlySet<number>>(new Set());
  let digits = $state<ReadonlySet<number>>(new Set());
  let order = $state<Order>('none');
  let series = $state('all');
  let filtersOpen = $state(false);
  let toolbarHeight = $state(0);
  let takenHere = $state<ReadonlyMap<number, CardView>>(new Map());
  const submission = new Submission();

  const pattern = $derived<NumberPattern | null>(
    order === 'none' ? null : order === 'digits' ? (digits.size > 0 ? { digits } : null) : order,
  );
  const filters = $derived<CardFilters>({
    favourites,
    pattern,
    series: series === 'all' ? null : Number(series),
  });
  const ownIds = $derived(new Set(context.view.ownCards.map((card) => card.id)));
  const keptInPlace = $derived(
    [...takenHere.values()].filter((card) => !available.some((free) => free.id === card.id)),
  );
  const browsed = $derived(browseCards([...available, ...keptInPlace], filters));
  const filtersKey = $derived(JSON.stringify([[...favourites], [...digits], order, series]));
  const canTake = $derived(context.can('reserve') && quickPickMax(context.view) > 0);
  const filtering = $derived(hasFilters(filters) || order !== 'none');

  function toggled(set: ReadonlySet<number>, number: number): ReadonlySet<number> {
    const next = new Set(set);
    if (!next.delete(number)) next.add(number);
    return next;
  }

  function clear() {
    favourites = NO_FILTERS.favourites;
    digits = new Set();
    order = 'none';
    series = 'all';
  }

  function take(card: CardView) {
    takenHere = new Map(takenHere).set(card.id, card);
    submission.run(async () => {
      try {
        await context.commands.reserve(card.id);
      } catch (error) {
        forget(card.id);
        throw error;
      }
    });
  }

  function release(card: number) {
    submission.run(async () => {
      await context.commands.release(card);
      forget(card);
    });
  }

  function forget(card: number) {
    const next = new Map(takenHere);
    next.delete(card);
    takenHere = next;
  }

  function patternCount(count: number): string {
    if (order === 'even') return m.even_count({ count });
    if (order === 'odd') return m.odd_count({ count });
    return m.digits_count({ count });
  }
</script>

<div class="catalogue" style:--toolbar-height="{toolbarHeight}px">
  <div class="toolbar" bind:clientHeight={toolbarHeight}>
    <Button variant="info" size="small" icon="back" onclick={onback}>
      {m.back_to_my_cards({ count: context.view.ownCards.length })}
    </Button>
    <span class="free">{m.free_cards_count({ count: available.length })}</span>
    <Button variant="secondary" size="small" icon="filter" onclick={() => (filtersOpen = true)}>
      {m.filters_button()}
      {#if filtering}<span class="active">{m.filters_active()}</span>{/if}
    </Button>
  </div>

  <Dialog bind:open={filtersOpen} title={m.catalogue_title()}>
    <div class="filters">
      <Collapsible summary={favourites.size > 0 ? `${m.filter_favourites()} (${favourites.size})` : m.filter_favourites()}>
        <p class="hint">{m.filter_favourites_hint()}</p>
        <NumberToggles
          label={m.filter_favourites()}
          numbers={ALL_NUMBERS}
          selected={favourites}
          itemLabel={(number) => m.filter_favourite_number({ number })}
          ontoggle={(number) => (favourites = toggled(favourites, number))}
        />
      </Collapsible>

      <div class="group">
        <p class="label">{m.filter_order()}</p>
        <SegmentedControl
          label={m.filter_order()}
          bind:value={order}
          options={[
            { value: 'even', label: m.order_even() },
            { value: 'odd', label: m.order_odd() },
            { value: 'digits', label: m.order_digits() },
          ]}
        />
      </div>

      {#if order === 'digits'}
        <div class="group">
          <p class="label">{m.filter_digits()}</p>
          <NumberToggles
            label={m.filter_digits()}
            numbers={DIGITS}
            selected={digits}
            itemLabel={(digit) => m.filter_digit({ digit })}
            ontoggle={(digit) => (digits = toggled(digits, digit))}
          />
        </div>
      {/if}

      {#if allSeries.length > 1}
        <div class="group">
          <label class="label" for="{id}-series">{m.filter_series()}</label>
          <select id="{id}-series" bind:value={series}>
            <option value="all">{m.series_all()}</option>
            {#each allSeries as option (option)}
              <option value={String(option)}>{m.card_series({ series: option })}</option>
            {/each}
          </select>
        </div>
      {/if}
    </div>
    {#snippet actions()}
      {#if filtering}
        <Button variant="secondary" onclick={clear}>{m.filter_clear()}</Button>
      {/if}
      <Button onclick={() => (filtersOpen = false)}>{m.filters_done({ count: browsed.length })}</Button>
    {/snippet}
  </Dialog>

  <div class="stage">
    {#if available.length === 0 && keptInPlace.length === 0}
      <p class="hint">{m.no_cards_available()}</p>
    {:else if browsed.length === 0}
      <p class="hint">{m.no_card_matches()}</p>
    {:else}
      {#key filtersKey}
        <Carousel label={m.catalogue_title()} items={browsed} key={(entry) => entry.card.id}>
          {#snippet slide(entry)}
            {@const label = m.player_card_label({ card: entry.card.id })}
            {@const mine = ownIds.has(entry.card.id)}
            <article class={['item', { mine }]} aria-label={label}>
              <CardGrid
                layout={entry.card.layout}
                {label}
                highlights={numbersOf(entry.card).filter((number) => favourites.has(number))}
                {cardStyle}
              >
                {#snippet corner()}
                  {#if mine}
                    <Button variant="secondary" size="small" icon="cross" busy={submission.busy} onclick={() => release(entry.card.id)}>
                      {m.release_short()}
                    </Button>
                  {:else if canTake}
                    <Button size="small" icon="ticket" busy={submission.busy} onclick={() => take(entry.card)}>
                      {m.reserve_button()}
                    </Button>
                  {/if}
                {/snippet}
              </CardGrid>
              <div class="head">
                <h3 class="title">{label}</h3>
                {#if entry.card.series !== null}
                  <span class="meta">{m.card_series({ series: entry.card.series })}</span>
                {/if}
                {#if favourites.size > 0}
                  <span class="score">{m.favourites_count({ count: entry.favourites })}</span>
                {/if}
                {#if pattern}
                  <span class="score">{patternCount(entry.pattern)}</span>
                {/if}
              </div>
            </article>
          {/snippet}
        </Carousel>
      {/key}
    {/if}

    {#if submission.failure}
      <ErrorMessage failure={submission.failure} />
    {/if}
  </div>
</div>

<style>
  .catalogue {
    display: grid;
    gap: var(--space-4);
  }

  .stage {
    display: grid;
    align-content: center;
    gap: var(--space-2);
    min-height: calc(100dvh - var(--bar-height, 0px) - var(--dock-height, 0px) - var(--toolbar-height) - 3 * var(--space-4));
  }

  .toolbar {
    position: sticky;
    top: var(--bar-height, 0);
    z-index: 1;
    display: flex;
    align-items: center;
    gap: var(--space-2);
    margin-inline: calc(-1 * var(--space-4));
    padding: var(--space-2) var(--space-4);
    background: rgb(10 7 22 / 94%);
    border-bottom: var(--px) solid var(--neon-violet-deep);
  }

  .free {
    flex: 1;
    color: var(--text-muted);
    font-size: var(--text-s);
    text-align: center;
  }

  .active {
    padding: 0 var(--space-1);
    background: var(--neon-gold);
    color: var(--ink-900);
    font-size: 0.6875rem;
  }

  .filters {
    display: grid;
    gap: var(--space-4);
  }

  .group {
    display: grid;
    gap: var(--space-2);
  }

  .label {
    font-weight: 700;
  }

  select {
    min-height: var(--touch-target);
    padding: var(--space-1) var(--space-3);
    border: var(--border-width) solid var(--border-strong);
    border-radius: var(--radius-s);
    background: var(--surface-field);
    color: var(--text-strong);
    font: inherit;
  }

  .hint {
    color: var(--text-muted);
  }

  .item {
    display: grid;
    gap: var(--space-2);
  }

  .head {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: var(--space-1) var(--space-3);
  }

  .title {
    font-family: var(--font-pixel);
    font-size: var(--text-m);
  }

  .meta {
    color: var(--text-muted);
    font-size: var(--text-s);
  }

  .score {
    color: var(--warning);
    font-size: var(--text-s);
    font-weight: 700;
  }

  @media (orientation: landscape) and (max-height: 32rem) {
    .catalogue {
      --stage-height: calc(100dvh - var(--bar-height, 0px) - var(--dock-height, 0px) - 2 * var(--space-2));

      grid-template-columns: auto minmax(0, 1fr);
      gap: var(--space-3);
      height: var(--stage-height);
    }

    .toolbar {
      position: static;
      flex-direction: column;
      align-items: stretch;
      justify-content: center;
      margin: 0;
      padding: 0 var(--space-3) 0 0;
      border-right: var(--px) solid var(--neon-violet-deep);
      border-bottom: 0;
      background: none;
    }

    .free {
      flex: none;
    }

    .stage {
      min-height: 0;
    }

    .stage :global(.carousel) {
      grid-template-columns: auto minmax(0, 1fr) auto;
      align-items: center;
      gap: var(--space-2);
    }

    .stage :global(.carousel .nav) {
      display: contents;
    }

    .stage :global(.carousel .track) {
      grid-row: 1;
      grid-column: 2;
      grid-auto-columns: min(92%, calc((var(--stage-height) - 8rem) * 4.4));
    }

    .stage :global(.carousel .nav > .button:first-child) {
      grid-row: 1;
      grid-column: 1;
    }

    .stage :global(.carousel .nav > .button:last-child) {
      grid-row: 1;
      grid-column: 3;
    }

    .stage :global(.carousel .position) {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }

    .head {
      flex-wrap: nowrap;
    }

    .title {
      font-size: var(--text-s);
    }
  }
</style>
