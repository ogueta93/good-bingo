<script lang="ts">
  import { m } from '../../../../paraglide/messages';
  import { figuresAwaitingResolution } from '../../../../domain/host-selectors';
  import { host } from '../host-context';
  import type { ClaimSelection } from './claim-selection.svelte';
  import FigureClaims from './FigureClaims.svelte';

  interface Props {
    selection: ClaimSelection;
  }

  let { selection }: Props = $props();

  const context = host();
  const figures = $derived(figuresAwaitingResolution(context.view));
</script>

{#if figures.length === 0}
  <p class="hint">{m.no_pending_claims()}</p>
{:else}
  <div class="figures">
    {#each figures as figure (figure)}
      <FigureClaims {figure} {selection} />
    {/each}
  </div>
{/if}

<style>
  .figures > :global(* + *) {
    margin-top: var(--space-5);
  }

  .hint {
    color: var(--text-muted);
  }
</style>
