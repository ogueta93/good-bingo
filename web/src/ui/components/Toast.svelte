<script lang="ts">
  interface Props {
    message: string | null;
    duration?: number;
  }

  let { message = $bindable(), duration = 4000 }: Props = $props();

  $effect(() => {
    if (!message) {
      return;
    }
    const timer = setTimeout(() => (message = null), duration);
    return () => clearTimeout(timer);
  });
</script>

<div class="slot" role="status" aria-live="polite">
  {#if message}
    <button type="button" class="toast" onclick={() => (message = null)}>{message}</button>
  {/if}
</div>

<style>
  .slot {
    position: fixed;
    inset: auto 0 var(--space-5);
    z-index: 50;
    display: flex;
    justify-content: center;
    padding: 0 var(--space-4);
    pointer-events: none;
  }

  .toast {
    max-width: 32rem;
    padding: var(--space-3) var(--space-5);
    border: var(--px) solid var(--neon-green);
    border-radius: 0;
    background: var(--ink-900);
    box-shadow:
      0 0 0 var(--px) var(--neon-green-deep),
      0 0 calc(6 * var(--px)) var(--px) var(--neon-green-glow),
      inset 0 0 calc(6 * var(--px)) var(--neon-green-glow),
      0 0.5rem 1.5rem rgb(0 0 0 / 50%);
    color: var(--neon-green);
    font-family: var(--font-pixel);
    font-size: var(--text-m);
    font-weight: 700;
    text-shadow: 0 0 calc(2 * var(--px)) var(--neon-green-glow);
    text-align: center;
    cursor: pointer;
    pointer-events: auto;
    animation:
      rise 200ms ease-out,
      flicker 600ms steps(1) 1;
  }

  @keyframes flicker {
    0%,
    30% {
      filter: brightness(1);
    }
    15%,
    45% {
      filter: brightness(0.5);
    }
  }

  @keyframes rise {
    from {
      opacity: 0;
      transform: translateY(1rem);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .toast {
      animation: none;
    }
  }
</style>
