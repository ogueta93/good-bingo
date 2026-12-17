<script lang="ts">
  import { kitPiece } from '../../adapters/asset-kit';
  import Ball from './Ball.svelte';

  interface Props {
    number: number;
    size?: 'l' | 'xl';
  }

  let { number, size = 'xl' }: Props = $props();

  const roll = kitPiece('anim_ball_roll');
</script>

{#key number}
  <span class={['entrance', size, { rolling: Boolean(roll) }]}>
    {#if roll}
      <span class="roll" style:background-image={`url(${roll})`} aria-hidden="true"></span>
    {/if}
    <span class="ball"><Ball {number} {size} /></span>
  </span>
{/key}

<style>
  .entrance {
    display: inline-grid;
    place-items: center;
  }

  .entrance > * {
    grid-area: 1 / 1;
  }

  .roll {
    width: var(--roll-size);
    height: var(--roll-size);
    background-size: 500% 100%;
    image-rendering: pixelated;
    opacity: 0;
  }

  .l {
    --roll-size: calc(32 * var(--px));
  }

  .xl {
    --roll-size: calc(32 * round(down, calc(var(--px) * 1.5), 1px));
  }

  .rolling .roll {
    animation:
      roll 0.6s steps(5, jump-none) 1,
      shown 0.6s steps(1, end) 1;
  }

  .rolling .ball {
    animation: hidden 0.6s steps(1, end) 1;
  }

  @keyframes roll {
    from {
      background-position: 0 0;
    }
    to {
      background-position: 100% 0;
    }
  }

  @keyframes shown {
    from {
      opacity: 1;
    }
  }

  @keyframes hidden {
    from {
      opacity: 0;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .rolling .roll,
    .rolling .ball {
      animation: none;
    }
  }
</style>
