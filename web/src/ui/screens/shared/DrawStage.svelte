<script lang="ts">
  import { onMount, type Snippet } from 'svelte';
  import BallEntrance from '../../components/BallEntrance.svelte';
  import Drum from '../../components/Drum.svelte';
  import { spinOnNewBall } from './spin-on-new-ball.svelte';

  interface Props {
    drawn: readonly number[];
    busy?: boolean;
    featured?: boolean;
    children?: Snippet;
  }

  let { drawn, busy = false, featured = false, children }: Props = $props();

  const last = $derived(drawn.at(-1));
  const newBall = spinOnNewBall(() => drawn.length);
  const exiting = $derived(newBall.spinning && last !== undefined ? last : null);
  const stage = { live: false };

  onMount(() => {
    stage.live = true;
  });
</script>

<div class={['draw', { featured }]}>
  <div class="drum">
    <span class="small-drum"><Drum size="small" spinning={busy} {exiting} /></span>
    <span class="large-drum"><Drum spinning={busy} {exiting} /></span>
    <span class="ball-slot">
      {#if last !== undefined}
        <BallEntrance number={last} delayed={stage.live} />
      {/if}
    </span>
  </div>
  {#if children}
    <div class="draw-info">
      {@render children()}
    </div>
  {/if}
</div>

<style>
  .drum {
    display: flex;
    align-items: center;
    gap: var(--space-2);
  }

  .large-drum {
    display: none;
  }

  .featured .drum {
    flex: 1 1 100%;
  }

  .featured .ball-slot {
    display: grid;
    flex: 1;
    place-items: center;
    min-width: 0;
    container-type: inline-size;
  }

  .featured .ball-slot :global(.ball) {
    --size: max(calc(36 * var(--art-px)), round(down, min(100cqi, calc(72 * var(--art-px))), 48px));
  }

  @media (min-width: 48rem) and (min-height: 40rem) {
    .small-drum {
      display: none;
    }

    .large-drum {
      display: contents;
    }
  }

  .draw {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-4);
  }

  .draw-info {
    display: grid;
    flex: 1;
    gap: var(--space-3);
    min-width: 12rem;
  }
</style>
