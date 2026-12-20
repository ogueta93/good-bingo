<script lang="ts">
  import { m } from '../../../../paraglide/messages';
  import type { Figure } from '../../../../lib/protocol/Figure';
  import type { OwnCardView } from '../../../../lib/protocol/OwnCardView';
  import type { PlayerSummary } from '../../../../lib/protocol/PlayerSummary';
  import { isBingoComplete, isLineComplete } from '../../../../domain/figures';
  import ActionButton from '../../../components/ActionButton.svelte';
  import Button from '../../../components/Button.svelte';
  import CardGrid from '../../../components/CardGrid.svelte';
  import ClaimVerdict from '../../../components/ClaimVerdict.svelte';
  import ConfirmDialog from '../../../components/ConfirmDialog.svelte';
  import { host } from '../host-context';

  interface Props {
    card: OwnCardView;
    player: PlayerSummary;
  }

  let { card, player }: Props = $props();

  const context = host();
  const game = $derived(context.view.public.game);
  const inPlay = $derived(game.phase !== 'cardSelection' && !player.resting);
  const drawn = $derived(inPlay ? game.drawn : []);
  const lineComplete = $derived(inPlay && isLineComplete(card.layout, game.drawn));
  const bingoComplete = $derived(inPlay && isBingoComplete(card.layout, game.drawn));
  let confirmingRelease = $state(false);
  let claimedFigure = $state<Figure | null>(null);
  const claimOutcome = $derived(claimedFigure && lastClaimStatus(claimedFigure));

  function lastClaimStatus(figure: Figure) {
    return game.claims.findLast((claim) => claim.card === card.id && claim.figure === figure);
  }

  async function claim(figure: Figure) {
    claimedFigure = null;
    await context.commands.claim(card.id, figure);
    claimedFigure = figure;
  }

  const INVALID_CLAIM: Record<Figure, () => string> = {
    line: () => m.claim_invalid_line(),
    bingo: () => m.claim_invalid_bingo(),
  };
</script>

<article class="card">
  <header>
    <h3>{card.onPaper ? m.paper_card_title({ card: card.id }) : m.digital_card_title({ card: card.id })}</h3>
    {#if bingoComplete}
      <span class="complete">{m.bingo_complete()}</span>
    {:else if lineComplete && game.lineOpen}
      <span class="complete">{m.line_complete()}</span>
    {/if}
    {#if context.can('releaseCard') && !player.paid}
      <Button variant="secondary" size="small" icon="cross" class="release" onclick={() => (confirmingRelease = true)}>{m.release_short()}</Button>
    {/if}
  </header>
  <CardGrid
    layout={card.layout}
    label={m.card_label({ card: card.id, nickname: player.nickname })}
    {drawn}
    marks={card.onPaper ? [] : card.marks}
    cardStyle={player.cardStyle}
  />
  <div class="buttons">
    {#if context.can('claimForCard') && inPlay}
      {#if game.lineOpen}
        <ActionButton variant="secondary" action={() => claim('line')}>
          {m.claim_line_for_card()}
        </ActionButton>
      {/if}
      {#if !game.lineOpen && game.bingoOpen}
        <ActionButton variant="secondary" action={() => claim('bingo')}>
          {m.claim_bingo_for_card()}
        </ActionButton>
      {/if}
    {/if}
  </div>
  {#if claimedFigure && claimOutcome?.status === 'pending'}
    <p class="outcome" role="status">{m.claim_recorded()} <ClaimVerdict correct={claimOutcome.correct} /></p>
  {:else if claimedFigure && claimOutcome?.status === 'rejected'}
    <p class="outcome invalid" role="status">{INVALID_CLAIM[claimedFigure]()}</p>
  {/if}
</article>

<ConfirmDialog
  bind:open={confirmingRelease}
  title={card.onPaper ? m.release_paper_card_confirm_title({ card: card.id }) : m.release_card_title({ card: card.id })}
  text={card.onPaper ? m.release_paper_card_confirm_text() : m.release_card_text()}
  confirmLabel={card.onPaper ? m.release_paper_card_button() : m.release_card_button()}
  onconfirm={() => context.commands.releaseCard(card.id)}
/>

<style>
  .card {
    display: grid;
    gap: var(--space-2);
  }

  header {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: var(--space-2);
  }

  h3 {
    font-size: var(--text-m);
  }

  header > :global(.release) {
    margin-left: auto;
    align-self: center;
  }

  .complete {
    color: var(--success);
    font-weight: 700;
  }

  .outcome {
    color: var(--success);
  }

  .invalid {
    color: var(--danger-text);
  }

  .buttons {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }
</style>
