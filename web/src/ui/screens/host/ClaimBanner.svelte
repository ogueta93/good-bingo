<script lang="ts">
  import { m } from '../../../paraglide/messages';
  import { claimCandidates, pendingClaims } from '../../../domain/host-selectors';
  import Button from '../../components/Button.svelte';
  import ClaimVerdict from '../../components/ClaimVerdict.svelte';
  import NeonFrame from '../../components/NeonFrame.svelte';
  import { figureName } from '../shared/figure-names';
  import { host } from './host-context';
  import { nicknameOf } from '../../../domain/nickname';

  interface Props {
    onreview: () => void;
    height?: number;
  }

  let { onreview, height = $bindable(0) }: Props = $props();

  const context = host();
  const claims = $derived(pendingClaims(context.view));
  const candidates = $derived(claimCandidates(context.view));
</script>

{#if claims.length > 0 || candidates.length > 0}
  <div class="floating" bind:clientHeight={height}>
    <NeonFrame as="section" tone="gold" fill="dark" class="banner" aria-live="assertive" aria-label={m.claims_banner_label()}>
      <ul>
        {#each claims as claim (claim.id)}
          <li>
            <span>
              {m.claim_announcement({
                nickname: nicknameOf(context.view, claim.player),
                figure: figureName(claim.figure),
                position: claim.position,
              })}
            </span>
            <ClaimVerdict correct={claim.correct} />
          </li>
        {/each}
        {#each candidates as candidate (candidate.card)}
          <li class="candidate">
            {m.claim_candidate({
              nickname: nicknameOf(context.view, candidate.player),
              figure: figureName(candidate.figure),
              card: candidate.card,
            })}
          </li>
        {/each}
      </ul>
      <Button variant="claim" onclick={onreview}>{m.review_claims_button()}</Button>
    </NeonFrame>
  </div>
{/if}

<style>
  .floating {
    position: fixed;
    bottom: var(--floating-bottom, var(--space-4));
    left: calc(50% + var(--content-inset, 0px) / 2);
    z-index: 5;
    width: min(40rem, calc(100% - var(--content-inset, 0px) - 2 * var(--space-4)));
    translate: -50% 0;
    filter: drop-shadow(0 0 calc(6 * var(--px)) var(--ink-900));
  }

  .floating :global(.banner) {
    position: relative;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2) var(--space-4);
    padding: var(--space-3) var(--space-4);
    color: var(--tone);
    font-family: var(--font-pixel);
    font-weight: 700;
    text-shadow: 0 0 calc(2 * var(--px)) var(--tone-glow);
  }

  li {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-1) var(--space-3);
  }

  ul {
    display: grid;
    flex: 1 1 14rem;
    gap: var(--space-2);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .candidate {
    color: var(--text-strong);
    font-family: var(--font-body, inherit);
    font-weight: 400;
    text-shadow: none;
  }
</style>
