<script lang="ts" module>
  import type { ButtonPiece, IconPiece } from '../../adapters/asset-kit';
  import type { Tone } from './KitFrame.svelte';

  export type ButtonVariant = 'primary' | 'claim' | 'secondary' | 'danger' | 'info';

  const LOOKS: Record<ButtonVariant, { piece: ButtonPiece; tone: Tone }> = {
    primary: { piece: 'btn_draw', tone: 'green' },
    claim: { piece: 'btn_claim', tone: 'orange' },
    secondary: { piece: 'btn_buy', tone: 'gray' },
    danger: { piece: 'btn_play', tone: 'pink' },
    info: { piece: 'btn_quick', tone: 'blue' },
  };
</script>

<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLButtonAttributes } from 'svelte/elements';
  import KitFrame from './KitFrame.svelte';
  import KitIcon from './KitIcon.svelte';

  interface Props extends HTMLButtonAttributes {
    variant?: ButtonVariant;
    icon?: IconPiece;
    busy?: boolean;
    children: Snippet;
  }

  let {
    variant = 'primary',
    icon,
    busy = false,
    type = 'button',
    disabled = false,
    class: className,
    children,
    ...rest
  }: Props = $props();

  const look = $derived(LOOKS[variant]);
</script>

<KitFrame
  {...rest}
  as="button"
  piece={look.piece}
  tone={look.tone}
  states={{ hover: `${look.piece}_hover`, pressed: `${look.piece}_pressed`, disabled: `${look.piece}_disabled` }}
  class={['button', 'plate-text', className]}
  {type}
  disabled={disabled || busy}
  aria-busy={busy}
>
  {#if icon}
    <KitIcon name={icon} />
  {/if}
  <span class="label">{@render children()}</span>
</KitFrame>

<style>
  :global(.button) {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--space-2);
    min-height: max(var(--touch-target), calc(20 * var(--px)));
    min-width: var(--touch-target);
    font-size: var(--text-m);
    line-height: 1.25;
    text-align: center;
    cursor: pointer;
  }

  :global(.button.frame-css) {
    padding-inline: var(--space-4);
  }

  :global(.button.frame-kit) {
    padding-inline: calc(13 * var(--px) + var(--space-1)) calc(4 * var(--px) + var(--space-2));
  }

  :global(.button:disabled) {
    cursor: not-allowed;
  }

  :global(.button.frame-css:active:not(:disabled)) .label {
    transform: translateY(var(--px));
  }

  :global(.button[aria-busy='true']) .label {
    opacity: 0.7;
  }
</style>
