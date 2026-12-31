<script lang="ts">
  import { cardStyleOf } from '../../../../domain/card-styles';
  import { m } from '../../../../paraglide/messages';
  import { failureOf } from '../../../../application/failure';
  import { cardsUnderReview, claimOffers, claimsOfCard, settledClaimKey } from '../../../../domain/claim-outcomes';
  import { isShowing } from './claim-flash.svelte';
  import type { OwnCardView } from '../../../../lib/protocol/OwnCardView';
  import { markingPlan } from '../../../../domain/marking';
  import { progressFigure, rankByProgress, toGo } from '../../../../domain/card-progress';
  import { untrack } from 'svelte';
  import MyCards from './MyCards.svelte';
  import PlayLayout from './PlayLayout.svelte';
  import { isTakingPart } from '../../../../domain/player-controls';
  import Panel from '../../../components/Panel.svelte';
  import ActionButton from '../../../components/ActionButton.svelte';
  import Button from '../../../components/Button.svelte';
  import Countdown from '../../../components/Countdown.svelte';
  import { cardOrder, cardRanking, resizedStage, stageSize, stageView } from '../../../game-views.svelte';
  import { withViewTransition } from '../../../view-transition';
  import GameStage from '../../shared/GameStage.svelte';
  import LastBallRoll from '../../shared/LastBallRoll.svelte';
  import StageViewToggle from '../../shared/StageViewToggle.svelte';
  import StatusBadge from '../../../components/StatusBadge.svelte';
  import { failureMessage } from '../../../i18n/errors';
  import { phaseName } from '../../shared/figure-names';
  import { player } from '../player-context';
  import OwnCard from './OwnCard.svelte';


  const context = player();
  const cardStyle = $derived(cardStyleOf(context.view, context.view.me));
  const view = $derived(context.view);
  const game = $derived(view.public.game);
  const takingPart = $derived(isTakingPart(view));
  const stageVisible = $derived(view.public.playerStageVisible);
  const autoDraw = $derived(view.public.autoDraw);
  const id = $props.id();
  const offers = $derived(context.can('claimLine') || context.can('claimBingo') ? claimOffers(view) : []);
  const underReview = $derived(cardsUnderReview(view));
  const floatingNotice = $derived.by(() => {
    if (stageSize.current === 'hidden') return null;
    if (!takingPart && game.phase !== 'finished') return { tone: 'neutral', label: m.not_playing_notice() } as const;
    return null;
  });
  const live = $derived(game.phase === 'drawing' || game.phase === 'paused');
  const figure = $derived(progressFigure(view));

  $effect(() => rerankOn(game.drawn.length, figure, view.ownCards.length, cardOrder.current));

  function rerankOn(..._changes: unknown[]) {
    if (untrack(() => cardOrder.current) !== 'progress') return;
    cardRanking.ids = untrack(() => rankByProgress(view.ownCards, figure).map((card) => card.id));
  }

  const shown = $derived<OwnCardView[]>(
    live ? [...view.ownCards].sort((a, b) => rankOf(a.id) - rankOf(b.id) || a.id - b.id) : view.ownCards,
  );

  function rankOf(card: number): number {
    const position = cardRanking.ids.indexOf(card);
    return position < 0 ? cardRanking.ids.length : position;
  }

  function resizeStage(step: -1 | 1) {
    withViewTransition(() => (stageSize.current = resizedStage(stageSize.current, step)));
  }

  let notices = $state<Record<number, string>>({});
  const toggling = new Set<number>();

  async function tap(card: number, number: number) {
    const plan = markingPlan(view, card, number);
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

</script>

{#snippet stage()}
  <div class={['box', stageSize.current, stageView.current]}>
    <Panel title={phaseName(game.phase)} tone="green" open={stageSize.current !== 'hidden'}>
      {#snippet aside()}
        <div class="controls">
          {#if game.phase === 'drawing' && autoDraw.intervalSeconds !== null && autoDraw.nextDrawAt !== null}
            <Countdown intervalSeconds={autoDraw.intervalSeconds} nextDrawAt={autoDraw.nextDrawAt} drawnCount={game.drawn.length} />
          {/if}
          {#if stageSize.current === 'hidden'}
            <LastBallRoll drawn={game.drawn} />
          {:else}
            <StageViewToggle />
          {/if}
          <div class="group">
            <Button
              size="small"
              variant="secondary"
              icon="minus"
              disabled={stageSize.current === 'hidden'}
              iconOnly
              onclick={() => resizeStage(-1)}
            >
              {m.stage_smaller()}
            </Button>
            <Button
              size="small"
              variant="secondary"
              icon="plus"
              disabled={stageSize.current === 'large'}
              iconOnly
              onclick={() => resizeStage(1)}
            >
              {m.stage_larger()}
            </Button>
          </div>
        </div>
      {/snippet}
      <GameStage drawn={game.drawn} />
    </Panel>
    {#if floatingNotice}
      <p class="floating"><StatusBadge tone={floatingNotice.tone} label={floatingNotice.label} /></p>
    {/if}
  </div>
{/snippet}

<PlayLayout side={stageVisible ? stage : undefined} slim pinned collapsed={stageVisible && stageSize.current === 'hidden'} --side-width={stageView.current === 'board' ? '21rem' : '16.5rem'}>
  {#snippet cards()}
    {#if takingPart}
      <MyCards items={shown} key={(card) => card.id} focus={context.cardFocus} sortable={live}>
        {#snippet card(card, fit)}
          {@const cardClaims = claimsOfCard(view, card.id)}
          <OwnCard
            {cardStyle}
            {card}
            toGo={live && !underReview.has(card.id) && !offers.some((offer) => offer.card === card.id) ? toGo(card, figure) : null}
            compact={fit.compact}
            bleed={fit.bleed}
            claims={cardClaims.filter((claim) => claim.status === 'pending' || isShowing(settledClaimKey(view, claim)))}
            won={cardClaims.some((claim) => claim.status === 'won')}
            notice={notices[card.id] ?? null}
            onnumber={context.can('mark') && !underReview.has(card.id) ? (number) => tap(card.id, number) : undefined}
          >
            {#snippet aside()}
              {@const offer = offers.find((candidate) => candidate.card === card.id)}
              {#if offer}
                <ActionButton
                  variant="claim"
                  icon="star"
                  size="small"
                  action={() => context.commands.claim(offer.card, offer.figure)}
                >
                  {offer.figure === 'line' ? m.claim_line_for_card() : m.claim_bingo_for_card()}
                </ActionButton>
              {/if}
            {/snippet}
          </OwnCard>
        {/snippet}
      </MyCards>
    {:else if !stageVisible && game.phase !== 'finished'}
      <p class="watching"><StatusBadge tone="neutral" label={m.not_playing_tv_notice()} /></p>
    {/if}
  {/snippet}
</PlayLayout>

<style>
  .box {
    --stage-height: clamp(7rem, 21dvh, 15rem);
    position: relative;
  }

  .box.small {
    --stage-height: clamp(5rem, 14dvh, 8rem);
  }

  .controls {
    display: flex;
    align-items: center;
    gap: var(--space-3);
  }

  .group {
    display: flex;
    gap: var(--space-1);
  }

  .controls :global(.button) {
    min-height: 2rem;
    min-width: 2rem;
    padding: var(--space-1);
  }

  .controls :global(.countdown) {
    min-width: 2rem;
    min-height: 2rem;
    font-family: var(--font-digits);
    font-weight: 400;
    font-size: var(--text-m);
    color: var(--neon-cyan);
    border-color: var(--neon-cyan);
  }

  @media (orientation: landscape) and (min-width: 40rem) {
    .box :global(.band.with-aside) {
      flex-wrap: wrap;
      justify-content: center;
      row-gap: var(--space-1);
    }

    .box :global(.band .title) {
      flex-basis: 100%;
      font-size: var(--text-s);
      white-space: nowrap;
    }
  }

  @media (orientation: landscape) and (max-height: 32rem) {
    .box {
      min-width: 0;
      overflow-x: clip;
      --stage-height: clamp(5.5rem, calc(var(--play-height, 100dvh) - 6.25rem), 14rem);
    }

    .box.small {
      --stage-height: clamp(4.5rem, 22dvh, 6rem);
    }

    .box.board {
      --stage-height: clamp(5.5rem, calc(var(--play-height, 100dvh) - 4.75rem), 14rem);
    }

    .box.board.small {
      --stage-height: clamp(4.5rem, 30dvh, 7rem);
    }

    .box:is(.hidden, .board) :global(.band.with-aside) {
      flex-wrap: nowrap;
      column-gap: var(--space-2);
      padding: 0 var(--space-2);
    }

    .box:is(.hidden, .board) :global(.band .title) {
      flex-basis: auto;
    }

    .box :global(.band .button) {
      min-width: 2rem;
      min-height: 2rem;
      padding: var(--space-1);
    }
  }

  .floating {
    position: absolute;
    bottom: 0;
    left: 50%;
    z-index: 2;
    width: max-content;
    max-width: 100%;
    margin: 0;
    transform: translate(-50%, 50%);
    filter: drop-shadow(0 0 calc(3 * var(--px)) var(--ink-900));
    text-align: center;
  }

  .watching {
    margin: 0;
    text-align: center;
  }

  .watching :global(.badge),
  .floating :global(.badge) {
    white-space: normal;
  }
</style>
