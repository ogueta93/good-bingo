<script lang="ts" module>
  import type { NeonTone } from './NeonFrame.svelte';

  export type ButtonVariant = 'primary' | 'claim' | 'secondary' | 'danger' | 'info';

  const TONES: Record<ButtonVariant, NeonTone> = {
    primary: 'green',
    claim: 'gold',
    secondary: 'steel',
    danger: 'pink',
    info: 'cyan',
  };
</script>

<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLButtonAttributes } from 'svelte/elements';
  import PixelIcon from './PixelIcon.svelte';
  import type { IconName } from './pixel-icons';

  interface Props extends HTMLButtonAttributes {
    variant?: ButtonVariant;
    icon?: IconName;
    busy?: boolean;
    size?: 'normal' | 'small';
    iconOnly?: boolean;
    children: Snippet;
  }

  let {
    variant = 'primary',
    icon,
    busy = false,
    size = 'normal',
    iconOnly = false,
    type = 'button',
    disabled = false,
    class: className,
    children,
    ...rest
  }: Props = $props();
</script>

<button
  {...rest}
  class={['button', `tone-${TONES[variant]}`, { small: size === 'small', 'icon-only': iconOnly }, className]}
  {type}
  disabled={disabled || busy}
  aria-busy={busy}
>
  {#if icon}
    <PixelIcon name={icon} tone={TONES[variant]} class="button-icon" />
  {/if}
  <span class={['label', { 'visually-hidden': iconOnly }]}>{@render children()}</span>
  {#if busy}
    <span class="dots" aria-hidden="true"><i></i><i></i><i></i></span>
  {/if}
</button>

<style>
  .button {
    --lip: calc(2 * var(--px));
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--space-2);
    min-height: max(var(--touch-target), calc(20 * var(--px)));
    min-width: var(--touch-target);
    margin: var(--px) var(--px) calc(var(--px) + var(--lip));
    padding: var(--space-2) var(--space-4);
    border: 0;
    border-radius: 0;
    background: var(--tone-face);
    color: var(--tone-ink);
    font-family: var(--font-pixel);
    font-size: var(--text-m);
    font-weight: 700;
    line-height: 1.25;
    text-align: center;
    cursor: pointer;
    box-shadow:
      inset var(--px) var(--px) 0 color-mix(in srgb, var(--tone) 70%, white),
      inset calc(-1 * var(--px)) calc(-1 * var(--px)) 0 color-mix(in srgb, var(--tone-face) 70%, black),
      0 calc(-1 * var(--px)) 0 0 var(--ink-900),
      calc(-1 * var(--px)) 0 0 0 var(--ink-900),
      var(--px) 0 0 0 var(--ink-900),
      0 var(--lip) 0 0 var(--tone-deep),
      calc(-1 * var(--px)) var(--lip) 0 0 var(--ink-900),
      var(--px) var(--lip) 0 0 var(--ink-900),
      0 calc(var(--lip) + var(--px)) 0 0 var(--ink-900),
      0 0 calc(4 * var(--px)) 0 var(--tone-glow);
    transition:
      transform 60ms steps(1),
      filter 120ms;
  }

  .button.small {
    min-height: 2.25rem;
    min-width: 2.25rem;
    padding: var(--space-1) var(--space-3);
    gap: var(--space-1);
    font-size: var(--text-s);
  }

  .button.icon-only {
    gap: 0;
    padding-inline: var(--space-1);
  }

  .button.icon-only :global(.button-icon) {
    margin: 0;
  }

  .button:hover:not(:disabled) {
    filter: brightness(1.15) saturate(1.1);
    box-shadow:
      inset var(--px) var(--px) 0 color-mix(in srgb, var(--tone) 70%, white),
      inset calc(-1 * var(--px)) calc(-1 * var(--px)) 0 color-mix(in srgb, var(--tone-face) 70%, black),
      0 calc(-1 * var(--px)) 0 0 var(--ink-900),
      calc(-1 * var(--px)) 0 0 0 var(--ink-900),
      var(--px) 0 0 0 var(--ink-900),
      0 var(--lip) 0 0 var(--tone-deep),
      calc(-1 * var(--px)) var(--lip) 0 0 var(--ink-900),
      var(--px) var(--lip) 0 0 var(--ink-900),
      0 calc(var(--lip) + var(--px)) 0 0 var(--ink-900),
      0 0 calc(8 * var(--px)) var(--px) var(--tone-glow);
  }

  .button:active:not(:disabled) {
    transform: translateY(var(--lip));
    box-shadow:
      inset var(--px) var(--px) 0 color-mix(in srgb, var(--tone-face) 70%, black),
      0 calc(-1 * var(--px)) 0 0 var(--ink-900),
      calc(-1 * var(--px)) 0 0 0 var(--ink-900),
      var(--px) 0 0 0 var(--ink-900),
      0 var(--px) 0 0 var(--ink-900),
      0 0 calc(10 * var(--px)) var(--px) var(--tone-glow);
  }

  .button:disabled {
    --tone: var(--neon-steel);
    --tone-face: var(--neon-steel-face);
    --tone-deep: var(--neon-steel-deep);
    --tone-glow: transparent;
    --tone-ink: var(--ink-200);
    cursor: not-allowed;
  }

  .button:disabled:not([aria-busy='true']) .label {
    opacity: 0.75;
  }

  .label {
    text-shadow: none;
  }

  .button :global(.button-icon) {
    width: calc(12 * var(--px));
    height: calc(12 * var(--px));
    margin-inline-start: calc(-1 * var(--space-1));
  }

  .dots {
    display: inline-flex;
    gap: var(--px);
  }

  .dots i {
    width: var(--px);
    height: var(--px);
    background: currentColor;
    animation: blink 0.9s steps(1) infinite;
  }

  .dots i:nth-child(2) {
    animation-delay: 0.3s;
  }

  .dots i:nth-child(3) {
    animation-delay: 0.6s;
  }

  @keyframes blink {
    50% {
      opacity: 0;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .dots i {
      animation: none;
    }
  }
</style>
