<script lang="ts">
  import { untrack } from 'svelte';
  import { m } from '../../../../paraglide/messages';
  import type { Figure } from '../../../../lib/protocol/Figure';
  import { claimCandidates, pendingClaims, suggestedWinners } from '../../../../domain/host-selectors';
  import ActionButton from '../../../components/ActionButton.svelte';
  import CardGrid from '../../../components/CardGrid.svelte';
  import ClaimVerdict from '../../../components/ClaimVerdict.svelte';
  import { figureName } from '../../shared/figure-names';
  import { host } from '../host-context';
  import { nicknameOf } from '../../../../domain/nickname';
  import { cardStyleOf } from '../../../../domain/card-styles';
  import { wrongMarkCells } from '../../../../domain/claim-outcomes';
  import type { ClaimSelection } from './claim-selection.svelte';

  interface Props {
    figure: Figure;
    selection: ClaimSelection;
  }

  let { figure, selection }: Props = $props();

  const context = host();
  const claims = $derived(pendingClaims(context.view, figure));
  const candidates = $derived(claimCandidates(context.view).filter((candidate) => candidate.figure === figure));
  const suggested = $derived(suggestedWinners(context.view, figure));
  const selected = $derived(selection.of(figure));
  const id = $props.id();

  $effect(() => {
    const preselected = [...suggested];
    untrack(() => selection.set(figure, preselected));
  });

  $effect(() => {
    const waiting = new Set(claims.map((claim) => claim.id));
    if (selected.some((id) => !waiting.has(id))) {
      selection.set(figure, selected.filter((id) => waiting.has(id)));
    }
  });

  function layoutOf(card: number) {
    return context.view.host?.heldCards.find((held) => held.card.id === card)?.card.layout ?? [];
  }

</script>

<section class="figure" aria-labelledby="{id}-title">
  <h3 id="{id}-title" class="title">{m.figure_claims_title({ figure: figureName(figure) })}</h3>
  <ul class="claims">
    {#each claims as claim (claim.id)}
      {@const drawnThen = context.view.public.game.drawn.slice(0, claim.position)}
      {@const nickname = nicknameOf(context.view, claim.player)}
      <li>
        <div class="head">
          {#if claim.correct}
            <label class="choice">
              <input
                type="checkbox"
                checked={selected.includes(claim.id)}
                onchange={(event) => selection.toggle(figure, claim.id, event.currentTarget.checked)}
              />
              <span>
                {m.claim_choice({ nickname, card: claim.card, position: claim.position })}
                {#if suggested.includes(claim.id)}
                  <strong class="suggested">{m.suggested_winner()}</strong>
                {/if}
              </span>
            </label>
          {:else}
            <p class="choice">{m.claim_choice({ nickname, card: claim.card, position: claim.position })}</p>
          {/if}
          <ClaimVerdict correct={claim.correct} />
        </div>
        {#if !claim.correct}
          <p class="cannot-win">{m.claim_cannot_win()}</p>
        {/if}
        {#if claim.marks.length > 0}
          <p class="marks-legend">{m.claim_marks_legend()}</p>
        {/if}
        <CardGrid
          layout={layoutOf(claim.card)}
          label={m.card_label({ card: claim.card, nickname })}
          drawn={drawnThen}
          marks={claim.marks}
          problemCells={wrongMarkCells(layoutOf(claim.card), claim.marks, drawnThen)}
          cardStyle={cardStyleOf(context.view, claim.player)}
        />
        <ActionButton variant="danger" action={() => context.commands.rejectClaim(claim.id)}>
          {m.discard_claim_button()}
        </ActionButton>
      </li>
    {/each}
  </ul>
  {#if candidates.length > 0}
    <h4 class="unclaimed">{m.unclaimed_title({ figure: figureName(figure) })}</h4>
    <ul class="claims">
      {#each candidates as candidate (candidate.card)}
        {@const nickname = nicknameOf(context.view, candidate.player)}
        <li>
          <p class="choice">{m.candidate_choice({ nickname, card: candidate.card })}</p>
          <CardGrid
            layout={layoutOf(candidate.card)}
            label={m.card_label({ card: candidate.card, nickname })}
            drawn={context.view.public.game.drawn}
            cardStyle={cardStyleOf(context.view, candidate.player)}
          />
          <ActionButton variant="claim" icon="winner" action={() => context.commands.claim(candidate.card, figure)}>
            {m.claim_for_them_button()}
          </ActionButton>
        </li>
      {/each}
    </ul>
  {/if}
</section>

<style>
  .figure {
    display: grid;
    gap: var(--space-3);
  }

  .title {
    margin: 0;
    color: var(--neon-red);
    font-family: var(--font-pixel);
    font-size: var(--text-m);
  }

  .claims {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 18rem), 1fr));
    gap: var(--space-4);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li {
    display: grid;
    gap: var(--space-2);
  }

  .head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2) var(--space-3);
  }

  .unclaimed {
    margin: var(--space-2) 0 0;
    color: var(--text-muted);
    font-family: var(--font-pixel);
    font-size: var(--text-s);
    text-transform: uppercase;
  }

  .marks-legend {
    margin: 0;
    color: var(--text-muted);
    font-size: var(--text-s);
  }

  .cannot-win {
    color: var(--danger-text);
    font-weight: 700;
  }

  li > :global(.button) {
    justify-self: start;
  }

  .choice {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    min-height: var(--touch-target);
    color: var(--text-strong);
    cursor: pointer;
  }

  input {
    width: 1.5rem;
    height: 1.5rem;
    accent-color: var(--accent);
  }

  .suggested {
    margin-left: var(--space-2);
    color: var(--success);
    font-size: var(--text-s);
  }
</style>
