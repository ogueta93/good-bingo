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
  import ActionButton from '../../../components/ActionButton.svelte';
  import Button from '../../../components/Button.svelte';
  import CardGrid from '../../../components/CardGrid.svelte';
  import NumberToggles from '../../../components/NumberToggles.svelte';
  import Panel from '../../../components/Panel.svelte';
  import SegmentedControl from '../../../components/SegmentedControl.svelte';
  import { player } from '../player-context';

  interface Props {
    onback: () => void;
  }

  let { onback }: Props = $props();

  const PAGE = 20;
  const ALL_NUMBERS = Array.from({ length: 90 }, (_, index) => index + 1);
  const DIGITS = Array.from({ length: 10 }, (_, index) => index);

  type Order = 'none' | 'even' | 'odd' | 'digits';

  const context = player();
  const id = $props.id();
  const available = $derived(context.view.public.availableCards);
  const allSeries = $derived(seriesOf(available));

  let favourites = $state<ReadonlySet<number>>(new Set());
  let digits = $state<ReadonlySet<number>>(new Set());
  let order = $state<Order>('none');
  let series = $state('all');
  let shown = $state(PAGE);

  const pattern = $derived<NumberPattern | null>(
    order === 'none' ? null : order === 'digits' ? (digits.size > 0 ? { digits } : null) : order,
  );
  const filters = $derived<CardFilters>({
    favourites,
    pattern,
    series: series === 'all' ? null : Number(series),
  });
  const browsed = $derived(browseCards(available, filters));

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
    shown = PAGE;
  }

  function patternCount(count: number): string {
    if (order === 'even') return m.even_count({ count });
    if (order === 'odd') return m.odd_count({ count });
    return m.digits_count({ count });
  }
</script>

<div class="top">
  <Button variant="info" onclick={onback}>{m.back_to_my_cards()}</Button>
</div>

<Panel title={m.catalogue_title()}>
  <details class="favourites" open={favourites.size > 0}>
    <summary>{m.filter_favourites()}{favourites.size > 0 ? ` (${favourites.size})` : ''}</summary>
    <p class="hint">{m.filter_favourites_hint()}</p>
    <NumberToggles
      label={m.filter_favourites()}
      numbers={ALL_NUMBERS}
      selected={favourites}
      itemLabel={(number) => m.filter_favourite_number({ number })}
      ontoggle={(number) => (favourites = toggled(favourites, number))}
    />
  </details>

  <div class="group">
    <p class="label">{m.filter_order()}</p>
    <SegmentedControl
      label={m.filter_order()}
      bind:value={order}
      options={[
        { value: 'none', label: m.order_none() },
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

  <div class="summary">
    <p role="status">{m.cards_matching({ count: browsed.length })}</p>
    {#if hasFilters(filters) || order !== 'none'}
      <Button variant="secondary" onclick={clear}>{m.filter_clear()}</Button>
    {/if}
  </div>
</Panel>

{#if available.length === 0}
  <p class="hint">{m.no_cards_available()}</p>
{:else if browsed.length === 0}
  <p class="hint">{m.no_card_matches()}</p>
{/if}

<ul class="list">
  {#each browsed.slice(0, shown) as entry (entry.card.id)}
    {@const label = m.player_card_label({ card: entry.card.id })}
    <li class="item">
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
      <CardGrid
        layout={entry.card.layout}
        {label}
        highlights={numbersOf(entry.card).filter((number) => favourites.has(number))}
      />
      {#if context.can('reserve') && quickPickMax(context.view) > 0}
        <ActionButton icon="sym_ticket" action={() => context.commands.reserve(entry.card.id)}>{m.reserve_button()}</ActionButton>
      {/if}
    </li>
  {/each}
</ul>

{#if browsed.length > shown}
  <Button variant="secondary" onclick={() => (shown += PAGE)}>{m.show_more()}</Button>
{/if}

<style>
  .top {
    display: flex;
  }

  .favourites {
    display: grid;
    gap: var(--space-2);
  }

  summary {
    display: list-item;
    padding-block: calc((var(--touch-target) - 1.5em) / 2);
    font-weight: 700;
    cursor: pointer;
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

  .summary {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
  }

  .hint {
    color: var(--text-muted);
  }

  .list {
    display: grid;
    gap: var(--space-5);
    padding: 0;
    list-style: none;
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
</style>
