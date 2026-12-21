<script lang="ts">
  import { m } from '../../../paraglide/messages';
  import type { Figure } from '../../../lib/protocol/Figure';
  import { figuresAwaitingResolution, hasClaimsToReview } from '../../../domain/host-selectors';
  import Button from '../../components/Button.svelte';
  import Dialog from '../../components/Dialog.svelte';
  import ErrorMessage from '../../components/ErrorMessage.svelte';
  import { Submission } from '../../submission.svelte';
  import { figureName } from '../shared/figure-names';
  import Arbitration from './game/Arbitration.svelte';
  import { ClaimSelection } from './game/claim-selection.svelte';
  import { host } from './host-context';

  interface Props {
    open: boolean;
  }

  let { open = $bindable() }: Props = $props();

  const context = host();
  const waiting = $derived(hasClaimsToReview(context.view));
  const figures = $derived(figuresAwaitingResolution(context.view));
  const selection = new ClaimSelection();
  const submission = new Submission();

  $effect(() => {
    if (open && !waiting) open = false;
  });

  async function resolve(figure: Figure) {
    await context.commands.resolve(figure, selection.of(figure));
    if (figure === 'bingo') context.showTab('results');
  }
</script>

<Dialog bind:open title={m.arbitration_title()} sheet wide>
  {#if open}
    <Arbitration {selection} />
  {/if}
  {#snippet actions()}
    <ErrorMessage failure={submission.failure} />
    <div class="buttons">
      <Button variant="secondary" onclick={() => (open = false)}>{m.close_button()}</Button>
      {#each figures as figure (figure)}
      <Button
        variant="primary"
        icon="winner"
        disabled={selection.of(figure).length === 0}
        busy={submission.busy}
        onclick={() => submission.run(() => resolve(figure))}
      >
        {m.resolve_button({ figure: figureName(figure) })}
      </Button>
      {/each}
    </div>
  {/snippet}
</Dialog>

<style>
  .buttons {
    display: flex;
    flex: 1 1 100%;
    gap: var(--space-3);
  }

  .buttons > :global(.button:not(:first-child)) {
    flex: 1 1 auto;
  }

  @media (orientation: landscape) and (max-height: 32rem) {
    .buttons {
      flex: none;
      flex-direction: column-reverse;
      gap: var(--space-2);
    }
  }
</style>
