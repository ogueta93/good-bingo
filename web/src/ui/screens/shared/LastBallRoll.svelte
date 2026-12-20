<script lang="ts">
  import { m } from '../../../paraglide/messages';
  import Ball from '../../components/Ball.svelte';
  import { BALL_LEAVES_DRUM_MS, revealedBalls } from './revealed-balls.svelte';

  interface Props {
    drawn: readonly number[];
  }

  let { drawn }: Props = $props();

  const leaving = revealedBalls(() => drawn, BALL_LEAVES_DRUM_MS);
  const shown = revealedBalls(() => drawn);
  const ball = $derived(leaving.current.at(-1));
  const number = $derived(shown.current.at(-1) === ball ? ball : undefined);
</script>

{#if ball !== undefined}
  <span class="roll" role="status" aria-label={number === undefined ? undefined : m.last_ball_short({ number })}>
    {#key ball}
      <span class="ball" aria-hidden="true"><Ball number={ball} /></span>
    {/key}
    {#key number}
      <span class="number" aria-hidden="true">{number ?? ''}</span>
    {/key}
  </span>
{/if}

<style>
  .roll {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    padding-inline-start: var(--space-2);
    overflow: hidden;
  }

  .ball {
    display: inline-flex;
    animation: roll-in 0.5s cubic-bezier(0.25, 0.8, 0.35, 1.1) both;
  }

  .ball :global(.ball) {
    --size: 1.75rem;
  }

  .ball :global(.digits) {
    display: none;
  }

  .number {
    min-width: 2ch;
    color: var(--neon-gold);
    font-family: var(--font-digits);
    font-size: var(--text-l);
    line-height: 1;
    text-shadow: 0 0 calc(3 * var(--px)) var(--neon-gold-deep);
    animation: pop 0.35s cubic-bezier(0.2, 0.8, 0.3, 1.4) both;
  }

  @keyframes roll-in {
    from {
      opacity: 0;
      transform: translateX(-3rem) rotate(-540deg);
    }
    30% {
      opacity: 1;
    }
  }

  @keyframes pop {
    from {
      opacity: 0;
      transform: scale(0.3);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .ball,
    .number {
      animation: none;
    }
  }
</style>
