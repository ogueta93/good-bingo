<script lang="ts">
  import { m } from '../../../paraglide/messages';
  import type { SessionView } from '../../../lib/protocol/SessionView';
  import { pendingClaimants } from '../../../domain/display';
  import KitFrame from '../../components/KitFrame.svelte';
  import KitIcon from '../../components/KitIcon.svelte';

  interface Props {
    view: SessionView;
  }

  let { view }: Props = $props();

  const claimants = $derived(pendingClaimants(view));
</script>

<div class="live" aria-live="assertive">
  {#if claimants.length > 0}
    <KitFrame as="section" tone="orange" class="claim-announcement" aria-label={m.display_claims_label()}>
      <KitIcon name="sym_pick_marker" />
      <ul>
        {#each claimants as { claim, nickname } (claim.id)}
          <li>
            {claim.figure === 'line' ? m.display_claims_line({ nickname }) : m.display_claims_bingo({ nickname })}
          </li>
        {/each}
      </ul>
    </KitFrame>
  {/if}
</div>

<style>
  .live:empty {
    display: none;
  }

  :global(.claim-announcement) {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    color: var(--plate-ink);
    font-family: var(--font-pixel);
    font-size: clamp(1.5rem, 4vw, 4rem);
    font-weight: 700;
  }

  ul {
    display: grid;
    gap: var(--space-1);
    margin: 0;
    padding: 0;
    list-style: none;
  }
</style>
