<script lang="ts">
  import { m } from '../../../../paraglide/messages';
  import type { Figure } from '../../../../lib/protocol/Figure';
  import { isFigureOpen, pendingClaims } from '../../../../domain/host-selectors';
  import Panel from '../../../components/Panel.svelte';
  import { host } from '../host-context';
  import FigureClaims from './FigureClaims.svelte';

  const FIGURES: readonly Figure[] = ['line', 'bingo'];

  const context = host();
  const figures = $derived(
    FIGURES.filter((figure) => isFigureOpen(context.view, figure) && pendingClaims(context.view, figure).length > 0),
  );
</script>

{#if figures.length === 0}
  <Panel title={m.arbitration_title()}>
    <p class="hint">{m.no_pending_claims()}</p>
  </Panel>
{:else}
  {#each figures as figure (figure)}
    <FigureClaims {figure} />
  {/each}
{/if}

<style>
  .hint {
    color: var(--text-muted);
  }
</style>
