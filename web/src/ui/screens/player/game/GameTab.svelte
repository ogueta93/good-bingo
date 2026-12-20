<script lang="ts">
  import { m } from '../../../../paraglide/messages';
  import Button from '../../../components/Button.svelte';
  import { player } from '../player-context';
  import Catalogue from './Catalogue.svelte';
  import DrawingView from './DrawingView.svelte';
  import SelectionView from './SelectionView.svelte';

  const context = player();
  const phase = $derived(context.view.public.game.phase);
  let browsing = $state(false);

  $effect(() => {
    if (phase !== 'cardSelection') {
      browsing = false;
    }
  });
</script>

<div class="game">
  {#if context.view.public.closed}
    <p class="notice">{m.session_closed()}</p>
  {:else if phase === 'cardSelection'}
    {#if browsing}
      <Catalogue onback={() => (browsing = false)} />
    {:else}
      <SelectionView onbrowse={() => (browsing = true)} />
    {/if}
  {:else if phase === 'finished'}
    <div class="finished">
      <Button variant="info" icon="winner" onclick={() => context.showTab('results')}>{m.see_results_button()}</Button>
    </div>
    <DrawingView />
  {:else}
    <DrawingView />
  {/if}
</div>

<style>
  .game {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
  }

  .notice {
    color: var(--text-muted);
  }

  .finished {
    display: flex;
    justify-content: center;
  }
</style>
