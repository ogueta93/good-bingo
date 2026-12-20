<script lang="ts">
  import Ball from './Ball.svelte';

  interface Props {
    number: number;
    size?: 'l' | 'xl';
    delayed?: boolean;
    fromRight?: boolean;
  }

  let { number, size = 'xl', delayed = false, fromRight = false }: Props = $props();
</script>

{#key number}
  <span class={['entrance', { delayed }]} style:--from={fromRight ? 1 : -1}><Ball {number} {size} /></span>
{/key}

<style>
  .entrance {
    display: inline-block;
    animation: roll-in 0.6s cubic-bezier(0.2, 0.8, 0.3, 1.2) 1;
  }

  .delayed {
    animation: grow 0.5s cubic-bezier(0.2, 0.8, 0.3, 1.25) 1.65s both;
  }

  @keyframes grow {
    from {
      opacity: 0;
      transform: translateX(calc(var(--from) * 60%)) scale(0.12);
    }
    15% {
      opacity: 1;
    }
  }

  @keyframes roll-in {
    from {
      opacity: 0;
      transform: translateX(calc(var(--from) * 40%)) scale(0.4) rotate(calc(var(--from) * 200deg));
    }
    40% {
      opacity: 1;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .entrance,
    .delayed {
      animation: none;
    }
  }
</style>
