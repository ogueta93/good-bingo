<script lang="ts">
  import { m } from '../../../paraglide/messages';
  import { pendingClaims } from '../../../domain/host-selectors';
  import ActionButton from '../../components/ActionButton.svelte';
  import Button from '../../components/Button.svelte';
  import ClaimVerdict from '../../components/ClaimVerdict.svelte';
  import NeonFrame from '../../components/NeonFrame.svelte';
  import { figureName } from '../shared/figure-names';
  import { host } from './host-context';
  import { nicknameOf } from '../../../domain/nickname';

  interface Props {
    onreview: () => void;
  }

  let { onreview }: Props = $props();

  const context = host();
  const claims = $derived(pendingClaims(context.view));
</script>

{#if claims.length > 0}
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
    </ul>
    {#if context.can('pause')}
      <ActionButton
        variant="claim"
        icon="star"
        action={async () => {
          await context.commands.pause();
          onreview();
        }}>{m.pause_and_review_button()}</ActionButton
      >
    {:else}
      <Button variant="claim" onclick={onreview}>{m.review_claims_button()}</Button>
    {/if}
  </NeonFrame>
{/if}

<style>
  :global(.banner) {
    position: sticky;
    top: 0;
    z-index: 2;
    display: grid;
    gap: var(--space-3);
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
    gap: var(--space-2);
    margin: 0;
    padding: 0;
    list-style: none;
  }
</style>
