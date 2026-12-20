<script lang="ts">
  import { onMount, type Snippet } from 'svelte';
  import BallEntrance from '../../components/BallEntrance.svelte';
  import Drum from '../../components/Drum.svelte';
  import { spinOnNewBall } from './spin-on-new-ball.svelte';

  interface Props {
    drawn: readonly number[];
    busy?: boolean;
    featured?: boolean;
    compact?: boolean;
    mirrored?: boolean;
    children?: Snippet;
  }

  let { drawn, busy = false, featured = false, compact = false, mirrored = false, children }: Props = $props();

  const last = $derived(drawn.at(-1));
  const newBall = spinOnNewBall(() => drawn.length);
  const exiting = $derived(newBall.spinning && last !== undefined ? last : null);
  const stage = { live: false };

  onMount(() => {
    stage.live = true;
  });
</script>

<div class={['draw', { featured, compact, mirrored }]}>
  <div class="drum">
    <span class="small-drum"><Drum size="small" spinning={busy} {exiting} {mirrored} /></span>
    <span class="large-drum"><Drum spinning={busy} {exiting} {mirrored} /></span>
    <span class="ball-slot">
      {#if last !== undefined}
        <BallEntrance number={last} delayed={stage.live} fromRight={mirrored} />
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

  .mirrored .drum {
    flex-direction: row-reverse;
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

  .compact {
    flex-wrap: nowrap;
    gap: var(--space-3);
  }

  .compact .drum {
    flex: 1;
    justify-content: space-evenly;
    min-width: 0;
    container-type: inline-size;
  }

  .compact .small-drum {
    display: contents;
  }

  .compact .large-drum {
    display: none;
  }

  .compact .small-drum :global(.drum.small) {
    --drum-px: clamp(0.5px, min(calc(42cqi / 80), calc(var(--stage-height, 16dvh) / 100)), 3px);
  }

  .compact .ball-slot :global(.ball) {
    --size: clamp(2.5rem, min(50cqi, calc(var(--stage-height, 15dvh) * 0.9)), 12rem);
  }

  .compact .draw-info {
    flex: none;
    gap: var(--space-2);
    min-width: 0;
    margin-inline-end: var(--space-1);
    justify-items: end;
  }
</style>
