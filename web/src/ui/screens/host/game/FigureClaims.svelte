<script lang="ts">
  import { m } from '../../../../paraglide/messages';
  import type { Figure } from '../../../../lib/protocol/Figure';
  import { pendingClaims, suggestedWinners } from '../../../../domain/host-selectors';
  import ActionButton from '../../../components/ActionButton.svelte';
  import Button from '../../../components/Button.svelte';
  import CardGrid from '../../../components/CardGrid.svelte';
  import ClaimVerdict from '../../../components/ClaimVerdict.svelte';
  import ErrorMessage from '../../../components/ErrorMessage.svelte';
  import Panel from '../../../components/Panel.svelte';
  import { Submission } from '../../../submission.svelte';
  import { figureName } from '../../shared/figure-names';
  import { host } from '../host-context';
  import { nicknameOf } from '../../../../domain/nickname';

  interface Props {
    figure: Figure;
  }

  let { figure }: Props = $props();

  const context = host();
  const claims = $derived(pendingClaims(context.view, figure));
  const suggested = $derived(suggestedWinners(context.view, figure));
  let selected = $state<number[]>([]);
  const submission = new Submission();

  $effect(() => {
    selected = [...suggested];
  });

  $effect(() => {
    const waiting = new Set(claims.map((claim) => claim.id));
    if (selected.some((id) => !waiting.has(id))) {
      selected = selected.filter((id) => waiting.has(id));
    }
  });

  function layoutOf(card: number) {
    return context.view.host?.heldCards.find((held) => held.card.id === card)?.card.layout ?? [];
  }

  function toggle(claim: number, checked: boolean) {
    selected = checked ? [...selected, claim] : selected.filter((id) => id !== claim);
  }

  async function resolve() {
    await context.commands.resolve(figure, selected);
    if (figure === 'bingo') context.showTab('results');
  }
</script>

<Panel title={m.figure_claims_title({ figure: figureName(figure) })} tone="red">
  <ul class="claims">
    {#each claims as claim (claim.id)}
      {@const nickname = nicknameOf(context.view, claim.player)}
      <li>
        <div class="head">
          {#if claim.correct}
            <label class="choice">
              <input
                type="checkbox"
                checked={selected.includes(claim.id)}
                onchange={(event) => toggle(claim.id, event.currentTarget.checked)}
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
        <CardGrid
          layout={layoutOf(claim.card)}
          label={m.card_label({ card: claim.card, nickname })}
          drawn={context.view.public.game.drawn.slice(0, claim.position)}
        />
        <ActionButton variant="danger" action={() => context.commands.rejectClaim(claim.id)}>
          {m.discard_claim_button()}
        </ActionButton>
      </li>
    {/each}
  </ul>
  <ErrorMessage failure={submission.failure} />
  <Button
    variant="claim"
    disabled={selected.length === 0}
    busy={submission.busy}
    onclick={() => submission.run(resolve)}
  >
    {m.resolve_button({ figure: figureName(figure) })}
  </Button>
</Panel>

<style>
  .claims {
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

  .head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2) var(--space-3);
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
