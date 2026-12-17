<script lang="ts">
  import { m } from '../../../paraglide/messages';
  import { pendingClaims } from '../../../domain/host-selectors';
  import ActionButton from '../../components/ActionButton.svelte';
  import Button from '../../components/Button.svelte';
  import KitFrame from '../../components/KitFrame.svelte';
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
  <KitFrame as="section" tone="orange" class="banner" aria-live="assertive" aria-label={m.claims_banner_label()}>
    <ul>
      {#each claims as claim (claim.id)}
        <li>
          {m.claim_announcement({
            nickname: nicknameOf(context.view, claim.player),
            figure: figureName(claim.figure),
            position: claim.position,
          })}
        </li>
      {/each}
    </ul>
    {#if context.can('pause')}
      <ActionButton
        variant="claim"
        icon="sym_pick_marker"
        action={async () => {
          await context.commands.pause();
          onreview();
        }}>{m.pause_and_review_button()}</ActionButton
      >
    {:else}
      <Button variant="claim" onclick={onreview}>{m.review_claims_button()}</Button>
    {/if}
  </KitFrame>
{/if}

<style>
  :global(.banner) {
    position: sticky;
    top: 0;
    z-index: 2;
    display: grid;
    gap: var(--space-3);
    color: var(--plate-ink);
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
