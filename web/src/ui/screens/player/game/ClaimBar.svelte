<script lang="ts">
  import { m } from '../../../../paraglide/messages';
  import { claimOffers, type ClaimOffer } from '../../../../domain/claim-outcomes';
  import Button from '../../../components/Button.svelte';
  import { player } from '../player-context';

  const context = player();
  const offers = $derived(context.can('claimLine') || context.can('claimBingo') ? claimOffers(context.view) : []);
  let visits = $state(0);
  const position = $derived(offers.length > 0 ? visits % offers.length : 0);
  const offer = $derived(offers[position]);

  function label({ card, figure }: ClaimOffer): string {
    if (offers.length === 1) {
      return figure === 'line' ? m.claim_offer_line({ card }) : m.claim_offer_bingo({ card });
    }
    const counts = { card, index: position + 1, count: offers.length };
    return figure === 'line' ? m.claim_offer_many_line(counts) : m.claim_offer_many_bingo(counts);
  }

  function visit(target: ClaimOffer) {
    context.showCard(target.card);
    visits = position + 1;
  }
</script>

<div class="claim-bar" aria-live="polite">
  {#if offer}
    <Button variant="claim" icon="star" onclick={() => visit(offer)}>
      {label(offer)}
    </Button>
  {/if}
</div>

<style>
  .claim-bar {
    padding-inline: var(--space-2);
  }

  .claim-bar:empty {
    display: none;
  }

  .claim-bar :global(.button) {
    width: 100%;
    animation: claim-call 900ms steps(2, jump-none) infinite alternate;
  }

  @media (orientation: landscape) and (max-height: 32rem) {
    .claim-bar {
      padding-inline: 0;
    }

    .claim-bar :global(.button) {
      min-height: 2.5rem;
      padding: var(--space-1) var(--space-2);
      font-size: var(--text-s);
    }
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
