<script lang="ts" module>
  export interface CardFit {
    compact: boolean;
    bleed: boolean;
  }
</script>

<script lang="ts" generics="T">
  import { tick, type Snippet } from 'svelte';
  import { flip } from 'svelte/animate';
  import { m } from '../../../../paraglide/messages';
  import Carousel from '../../../components/Carousel.svelte';
  import SegmentedControl from '../../../components/SegmentedControl.svelte';
  import { cardOrder, cardView } from '../../../game-views.svelte';
  import Button from '../../../components/Button.svelte';

  interface Props {
    items: readonly T[];
    key: (item: T) => number;
    card: Snippet<[T, CardFit]>;
    empty?: Snippet;
    focus?: { readonly card: number } | null;
    sortable?: boolean;
  }

  let { items, key, card, empty, focus = null, sortable = false }: Props = $props();
  let section: HTMLElement | undefined = $state();

  const REORDER_MS = 250;
  const id = $props.id();
  const view = $derived(items.length > 1 ? cardView.current : 'carousel');
  const reorderMs =
    typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : REORDER_MS;
  const carouselFocus = $derived(focus && { key: focus.card });

  $effect(() => {
    if (!focus) return;
    const target = view === 'carousel' ? section : document.getElementById(`card-${focus.card}`);
    tick().then(() => target?.scrollIntoView({ block: 'start', behavior: reorderMs ? 'smooth' : 'auto' }));
  });
</script>

<section class={['my-cards', view]} aria-labelledby="{id}-title" bind:this={section}>
  <div class="heading">
    <h2 id="{id}-title" class="title">{m.my_cards_title({ count: items.length })}</h2>
    {#if items.length > 1}
      <div class="views">
        {#if sortable}
          <Button
            variant={cardOrder.current === 'progress' ? 'info' : 'secondary'}
            size="small"
            icon="sort"
            iconOnly
            aria-pressed={cardOrder.current === 'progress'}
            title={m.card_order_toggle()}
            onclick={() => (cardOrder.current = cardOrder.current === 'progress' ? 'fixed' : 'progress')}
          >
            {m.card_order_toggle()}
          </Button>
        {/if}
        <SegmentedControl
          label={m.card_view_label()}
          bind:value={cardView.current}
          options={[
            { value: 'carousel', label: m.card_view_carousel() },
            { value: 'list', label: m.card_view_list() },
            { value: 'compact', label: m.card_view_compact() },
          ]}
        />
      </div>
    {/if}
  </div>

  {#if items.length === 0}
    {@render empty?.()}
  {:else if view === 'carousel'}
    <Carousel label={m.my_cards_title({ count: items.length })} {items} {key} focus={carouselFocus} holdPosition={sortable}>
      {#snippet slide(item)}
        {@render card(item, { compact: false, bleed: false })}
      {/snippet}
    </Carousel>
  {:else}
    {#each items as item (key(item))}
      <div class="slot" animate:flip={{ duration: reorderMs }}>
        {@render card(item, { compact: view === 'compact', bleed: true })}
      </div>
    {/each}
  {/if}
</section>

<style>
  .my-cards {
    display: grid;
    scroll-margin-top: calc(var(--bar-height, 4rem) + var(--space-3));
    gap: var(--space-4);
    min-width: 0;
  }

  .my-cards.compact {
    gap: var(--space-3);
  }

  .heading {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
  }

  .title {
    font-family: var(--font-pixel);
    font-size: var(--text-m);
  }

  .views {
    display: flex;
    align-items: center;
    gap: var(--space-2);
  }

  .views :global(.segmented) {
    gap: var(--space-1);
    font-size: var(--text-s);
  }

  .views :global(.segmented .option) {
    flex: 0 0 auto;
    min-height: 2.25rem;
    padding: var(--space-1) var(--space-2);
  }

  @media (max-width: 30rem) {
    .heading {
      flex-wrap: nowrap;
    }

    .title {
      font-size: var(--text-s);
      white-space: nowrap;
    }

    .views :global(.segmented) {
      flex-wrap: nowrap;
      font-size: 0.6875rem;
    }

    .views :global(.segmented .option) {
      padding: var(--space-1);
    }
  }

  .slot {
    min-width: 0;
  }
</style>
