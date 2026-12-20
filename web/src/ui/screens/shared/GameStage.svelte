<script lang="ts">
  import { bestBoardColumns } from '../../components/board-art';
  import NumberBoard from '../../components/NumberBoard.svelte';
  import { stageView } from '../../game-views.svelte';
  import type { SessionView } from '../../../lib/protocol/SessionView';
  import DrawStage from './DrawStage.svelte';
  import LiveStandings from './LiveStandings.svelte';
  import { revealedBalls } from './revealed-balls.svelte';

  interface Props {
    drawn: readonly number[];
    busy?: boolean;
    standingsOf?: SessionView;
  }

  let { drawn, busy = false, standingsOf }: Props = $props();
  const revealed = revealedBalls(() => drawn);

  let width = $state(0);
  let height = $state(0);
  const columns = $derived(width > 0 && height > 0 ? bestBoardColumns({ width, height }) : 15);
</script>

<div class="stage" bind:clientWidth={width} bind:clientHeight={height}>
  {#if stageView.current === 'standings' && standingsOf}
    <LiveStandings view={standingsOf} />
  {:else if stageView.current === 'board'}
    <div class="board-fit"><NumberBoard drawn={revealed.current} {columns} /></div>
  {:else}
    <DrawStage {drawn} {busy} compact />
  {/if}
</div>

<style>
  .stage {
    height: var(--stage-height, clamp(7rem, 21dvh, 15rem));
  }

  .stage > :global(*) {
    height: 100%;
  }

  .board-fit {
    display: flex;
    justify-content: center;
  }

  .board-fit :global(svg) {
    width: auto;
    max-width: 100%;
    height: 100%;
  }
</style>
