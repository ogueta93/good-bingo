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
    border: 2px solid var(--success);
    border-radius: var(--radius-m);
    background: var(--surface-panel);
    box-shadow: 0 0.5rem 1.5rem rgb(0 0 0 / 50%);
    color: var(--text-strong);
    font: inherit;
    font-weight: 700;
    text-align: center;
    cursor: pointer;
    pointer-events: auto;
    animation: rise 200ms ease-out;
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
