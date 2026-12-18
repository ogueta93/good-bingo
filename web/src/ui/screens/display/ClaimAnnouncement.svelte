<script lang="ts" module>
  import type { Callout } from '../../../domain/callouts';

  export type Rejection = Extract<Callout, { kind: 'rejected' }>;
</script>

<script lang="ts">
  import { m } from '../../../paraglide/messages';
  import type { SessionView } from '../../../lib/protocol/SessionView';
  import { pendingClaimants } from '../../../domain/display';
  import NeonFrame from '../../components/NeonFrame.svelte';
  import PixelIcon from '../../components/PixelIcon.svelte';

  interface Props {
    view: SessionView;
    rejections?: readonly Rejection[];
  }

  let { view, rejections = [] }: Props = $props();

  const claimants = $derived(pendingClaimants(view));
</script>

<div class="live" aria-live="assertive">
  {#if claimants.length > 0}
    <NeonFrame as="section" tone="pink" fill="face" class="claim-announcement" aria-label={m.display_claims_label()}>
      <PixelIcon name="star" tone="gold" />
      <ul>
        {#each claimants as { claim, nickname } (claim.id)}
          <li>
            {claim.figure === 'line' ? m.display_claims_line({ nickname }) : m.display_claims_bingo({ nickname })}
          </li>
        {/each}
      </ul>
    </NeonFrame>
  {/if}
  {#each rejections as rejection, index (index)}
    <NeonFrame as="section" tone="red" fill="dark" class="claim-announcement rejected">
      <PixelIcon name="mark" tone="red" />
      <p>
        {rejection.figure === 'line'
          ? m.display_rejected_line({ nickname: rejection.nickname })
          : m.display_rejected_bingo({ nickname: rejection.nickname })}
      </p>
    </NeonFrame>
  {/each}
</div>

<style>
  .live:empty {
    display: none;
  }

  :global(.claim-announcement) {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    padding: var(--space-3) var(--space-5);
    text-shadow: 0 0 calc(3 * var(--px)) var(--neon-pink);
    font-family: var(--font-pixel);
    font-size: clamp(1.5rem, 4vw, 4rem);
    font-weight: 700;
  }

  :global(.claim-announcement.rejected) {
    color: var(--tone);
    text-shadow: 0 0 calc(3 * var(--px)) var(--tone-glow);
  }

  p {
    margin: 0;
  }

  ul {
    display: grid;
    gap: var(--space-1);
    margin: 0;
    padding: 0;
    list-style: none;
  }
</style>
