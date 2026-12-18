<script lang="ts">
  import { m } from '../../../paraglide/messages';
  import type { SessionView } from '../../../lib/protocol/SessionView';
  import { numbersOf } from '../../../domain/card-filters';
  import { winningCardsByFigure } from '../../../domain/display';
  import CardGrid from '../../components/CardGrid.svelte';
  import KitIcon from '../../components/KitIcon.svelte';
  import Panel from '../../components/Panel.svelte';
  import { figureName } from '../shared/figure-names';

  interface Props {
    view: SessionView;
  }

  let { view }: Props = $props();

  const figures = $derived(winningCardsByFigure(view));
  const drawn = $derived(new Set(view.public.game.drawn));
</script>

{#if figures.length > 0}
  <section class="winners" aria-label={m.display_winners_label()}>
    {#each figures as { figure, cards } (figure)}
      <Panel title={figureName(figure)} tone="red">
        <ul class="cards">
          {#each cards as winner (winner.card.id)}
            {@const label = m.display_winner({ nickname: winner.nickname, card: winner.card.id })}
            <li>
              <p class="winner"><KitIcon name="sym_ticket_winner" />{label}</p>
              <CardGrid
                layout={winner.card.layout}
                {label}
                marks={numbersOf(winner.card).filter((number) => drawn.has(number))}
              />
            </li>
          {/each}
        </ul>
      </Panel>
    {/each}
  </section>
{/if}

<style>
  .winners {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 28rem), 1fr));
    gap: var(--space-4);
  }

  .cards {
    display: grid;
    gap: var(--space-4);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li {
    display: grid;
    gap: var(--space-2);
  }

  .winner {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    color: var(--text-strong);
    font-family: var(--font-pixel);
    font-size: var(--text-l);
    font-weight: 700;
  }
</style>
