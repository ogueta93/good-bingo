<script lang="ts">
  import { m } from '../../../paraglide/messages';
  import type { SessionView } from '../../../lib/protocol/SessionView';
  import { winningCardsByFigure } from '../../../domain/display';
  import Panel from '../../components/Panel.svelte';
  import { figureName } from '../shared/figure-names';
  import FittedCards from './FittedCards.svelte';

  interface Props {
    view: SessionView;
  }

  let { view }: Props = $props();

  const figures = $derived(winningCardsByFigure(view));
</script>

{#if figures.length > 0}
  <section class="winners" aria-label={m.display_winners_label()}>
    {#each figures as { figure, cards } (figure)}
      <Panel title={figureName(figure)} tone="red">
        <FittedCards {view} {figure} {cards} labelled />
      </Panel>
    {/each}
  </section>
{/if}

<style>
  .winners {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 26rem), 1fr));
    grid-auto-rows: minmax(0, 1fr);
    gap: var(--space-4);
    height: 100%;
    min-height: 0;
  }

  .winners > :global(.panel) {
    grid-template-rows: auto minmax(0, 1fr);
    min-height: 0;
  }

  .winners > :global(.panel > .content) {
    grid-template-rows: minmax(0, 1fr);
    min-height: 0;
  }
</style>
