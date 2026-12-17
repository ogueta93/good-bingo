<script lang="ts">
  import type { Snippet } from 'svelte';
  import BallEntrance from '../../components/BallEntrance.svelte';
  import Drum from '../../components/Drum.svelte';
  import { spinOnNewBall } from './spin-on-new-ball.svelte';

  interface Props {
    drawn: readonly number[];
    busy?: boolean;
    children?: Snippet;
  }

  let { drawn, busy = false, children }: Props = $props();

  const last = $derived(drawn.at(-1));
  const newBall = spinOnNewBall(() => drawn.length);
  const spinning = $derived(busy || newBall.spinning);
</script>

<div class="draw">
  <div class="drum">
    <span class="small-drum"><Drum size="small" {spinning} /></span>
    <span class="large-drum"><Drum {spinning} /></span>
    {#if last !== undefined}
      <BallEntrance number={last} />
    {/if}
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
