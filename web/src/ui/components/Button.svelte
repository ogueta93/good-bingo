<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLButtonAttributes } from 'svelte/elements';
  import KitIcon from './KitIcon.svelte';

  type Variant = 'primary' | 'secondary' | 'danger';

  interface Props extends HTMLButtonAttributes {
    variant?: Variant;
    icon?: string;
    busy?: boolean;
    children: Snippet;
  }

  let {
    variant = 'primary',
    icon,
    busy = false,
    type = 'button',
    disabled = false,
    children,
    ...rest
  }: Props = $props();
</script>

<button {...rest} {type} class={['button', variant]} disabled={disabled || busy} aria-busy={busy}>
  {#if icon}
    <KitIcon name={icon} />
  {/if}
  {@render children()}
</button>

<style>
  .button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--space-2);
    min-width: var(--touch-target);
    min-height: var(--touch-target);
    padding: var(--space-2) var(--space-4);
    border: var(--border-width) solid transparent;
    border-radius: var(--radius-m);
    font: inherit;
    font-weight: 700;
    cursor: pointer;
    transition:
      transform 80ms ease,
      filter 80ms ease;
  }

  .button:hover:not(:disabled) {
    filter: brightness(1.1);
  }

  .button:active:not(:disabled) {
    transform: translateY(1px);
  }

  .button:disabled {
    cursor: not-allowed;
    opacity: 0.6;
  }

  .primary {
    background: var(--accent);
    color: var(--on-accent);
  }

  .secondary {
    background: transparent;
    border-color: var(--border-strong);
    color: var(--text-strong);
  }

  .danger {
    background: var(--danger);
    color: var(--on-danger);
  }
</style>
