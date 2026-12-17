<script lang="ts">
  import { m } from '../../../../paraglide/messages';
  import { failureOf } from '../../../../application/failure';
  import { claimsOfCard } from '../../../../domain/claim-outcomes';
  import { TOTAL_BALLS } from '../../../../domain/host-controls';
  import { markingPlan } from '../../../../domain/marking';
  import { isTakingPart } from '../../../../domain/player-controls';
  import ActionButton from '../../../components/ActionButton.svelte';
  import HudCounter from '../../../components/HudCounter.svelte';
  import NumberBoard from '../../../components/NumberBoard.svelte';
  import Panel from '../../../components/Panel.svelte';
  import { failureMessage } from '../../../i18n/errors';
  import { formatMoney } from '../../../i18n/format';
  import { locale } from '../../../i18n/locale.svelte';
  import DrawStage from '../../shared/DrawStage.svelte';
  import { phaseName } from '../../shared/figure-names';
  import { player } from '../player-context';
  import OwnCard from './OwnCard.svelte';

  const JUMP_LIST_FROM = 5;

  const context = player();
  const view = $derived(context.view);
  const game = $derived(view.public.game);
  const takingPart = $derived(isTakingPart(view));
  const id = $props.id();

  let notices = $state<Record<number, string>>({});
  const toggling = new Set<number>();

  async function tap(card: number, number: number) {
    const plan = markingPlan(view, card, number);
    if (plan.kind === 'notDrawn') {
      notices[card] = m.not_drawn_yet({ number });
      return;
    }
    delete notices[card];
    if (toggling.has(number)) return;
    toggling.add(number);
    try {
      await context.commands.toggle(plan);
    } catch (error) {
      notices[card] = failureMessage(failureOf(error));
    } finally {
      toggling.delete(number);
    }
  }

  function jumpTo(card: number) {
    const target = document.getElementById(`card-${card}`);
    target?.scrollIntoView({ block: 'start' });
    target?.querySelector<HTMLElement>('[tabindex="0"]')?.focus({ preventScroll: true });
  }
</script>

<Panel title={m.game_title({ number: game.number })} tone="green">
  <p class="phase">{phaseName(game.phase)}</p>
  <div class="counters">
    <HudCounter icon="sym_money_bag" tone="green" label={m.hud_pool()} value={formatMoney(game.prizePoolCents, locale.current)} />
    <HudCounter icon="sym_ball_blank" label={m.hud_balls()} value={`${game.drawn.length}/${TOTAL_BALLS}`} />
  </div>
  {#if game.phase !== 'finished'}
    <DrawStage drawn={game.drawn}>
      {#if game.phase === 'paused'}
        <p class="notice">{m.paused_notice()}</p>
      {/if}
      {#if !takingPart}
        <p class="hint">{m.not_playing_notice()}</p>
      {/if}
    </DrawStage>
  {/if}
</Panel>

{#if takingPart}
  <section class="cards" aria-labelledby="{id}-cards">
    <h2 id="{id}-cards" class="cards-title">{m.my_cards_title({ count: view.ownCards.length })}</h2>
    {#if view.ownCards.length >= JUMP_LIST_FROM}
      <nav class="jump" aria-label={m.jump_to_card()}>
        {#each view.ownCards as card (card.id)}
          <button type="button" class="jump-button" onclick={() => jumpTo(card.id)}>{card.id}</button>
        {/each}
      </nav>
    {/if}
    {#each view.ownCards as card (card.id)}
      <OwnCard
        {card}
        claims={claimsOfCard(view, card.id)}
        notice={notices[card.id] ?? null}
        onnumber={context.can('mark') ? (number) => tap(card.id, number) : undefined}
      >
        {#snippet actions()}
          {#if !card.onPaper}
            {#if context.can('claimLine')}
              <ActionButton variant="claim" action={() => context.commands.claim(card.id, 'line')}>{m.claim_line_button()}</ActionButton>
            {/if}
            {#if context.can('claimBingo')}
              <ActionButton variant="claim" action={() => context.commands.claim(card.id, 'bingo')}>{m.claim_bingo_button()}</ActionButton>
            {/if}
          {/if}
        {/snippet}
      </OwnCard>
    {/each}
  </section>
{/if}

{#if game.drawn.length > 0}
  <details class="board">
    <summary>{m.board_title()} ({game.drawn.length})</summary>
    <Panel title={m.board_title()} tone="green">
      <NumberBoard drawn={game.drawn} />
    </Panel>
  </details>
{/if}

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

  .notice {
    color: var(--warning);
    font-weight: 700;
  }

  .hint {
    color: var(--text-muted);
  }

  .cards {
    display: grid;
    gap: var(--space-5);
  }

  .cards-title {
    font-family: var(--font-pixel);
    font-size: var(--text-l);
  }

  .jump {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(var(--touch-target), 1fr));
    gap: var(--space-1);
  }

  .jump-button {
    min-height: var(--touch-target);
    padding: 0;
    border: var(--border-width) solid var(--border-strong);
    border-radius: var(--radius-s);
    background: var(--surface-field);
    color: var(--text-strong);
    font-family: var(--font-pixel);
    font-weight: 700;
    cursor: pointer;
  }

  .board {
    display: grid;
    gap: var(--space-2);
  }

  summary {
    display: list-item;
    padding-block: calc((var(--touch-target) - 1.5em) / 2);
    font-family: var(--font-pixel);
    font-weight: 700;
    cursor: pointer;
  }
</style>
