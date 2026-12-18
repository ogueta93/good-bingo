<script lang="ts">
  import { m } from '../../../../paraglide/messages';
  import { claimOffers, type ClaimOffer } from '../../../../domain/claim-outcomes';
  import ActionButton from '../../../components/ActionButton.svelte';
  import { player } from '../player-context';

  const context = player();
  const offers = $derived(context.can('claimLine') || context.can('claimBingo') ? claimOffers(context.view) : []);

  function label({ card, figure }: ClaimOffer): string {
    return figure === 'line' ? m.claim_offer_line({ card }) : m.claim_offer_bingo({ card });
  }
</script>

<div class="claim-bar" aria-live="polite">
  {#each offers as offer (offer.card)}
    <ActionButton variant="claim" icon="star" wide action={() => context.commands.claim(offer.card, offer.figure)}>
      {label(offer)}
    </ActionButton>
  {/each}
</div>

<style>
  .claim-bar {
    display: grid;
    gap: var(--space-2);
    padding-inline: var(--space-2);
  }

  .claim-bar:empty {
    display: none;
  }

  .claim-bar :global(.button) {
    animation: claim-call 900ms steps(2, jump-none) infinite alternate;
  }

  @keyframes claim-call {
    to {
      filter: brightness(1.25) drop-shadow(0 0 calc(3 * var(--px)) var(--neon-gold));
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .claim-bar :global(.button) {
      animation: none;
    }
  }
</style>
