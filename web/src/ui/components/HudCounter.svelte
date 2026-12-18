<script lang="ts">
  import NeonFrame from './NeonFrame.svelte';
  import { PANEL_TONES, type PanelTone } from './Panel.svelte';
  import PixelIcon from './PixelIcon.svelte';
  import PixelNumber from './PixelNumber.svelte';
  import type { IconName } from './pixel-icons';

  interface Props {
    label: string;
    value: string | number;
    icon?: IconName;
    tone?: PanelTone;
  }

  let { label, value, icon, tone = 'blue' }: Props = $props();
</script>

<NeonFrame tone={PANEL_TONES[tone]} fill="dark" class="hud-counter">
  <span class="label">{label}</span>
  <span class="screen">
    {#if icon}
      <PixelIcon name={icon} />
    {/if}
    <span class="value"><PixelNumber {value} /></span>
  </span>
</NeonFrame>

<style>
  :global(.hud-counter) {
    display: inline-grid;
    min-width: calc(40 * var(--px));
  }

  .label {
    padding: var(--px) var(--space-3);
    background: var(--tone-deep);
    color: var(--tone);
    font-family: var(--font-pixel);
    font-size: var(--text-s);
    font-weight: 700;
    line-height: 1.2;
    letter-spacing: 0.04em;
    text-align: center;
    text-transform: uppercase;
  }

  .screen {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: var(--space-2);
    padding: var(--space-2) var(--space-3);
    background:
      repeating-linear-gradient(0deg, rgb(255 255 255 / 4%) 0 var(--px), transparent var(--px) calc(2 * var(--px))),
      var(--ink-900);
  }

  .value {
    --dot: var(--px);
    color: var(--tone);
    filter: drop-shadow(0 0 var(--px) var(--tone-glow)) drop-shadow(0 0 calc(3 * var(--px)) var(--tone-glow));
    white-space: nowrap;
  }

  @media (min-width: 1440px) {
    .value {
      --dot: var(--art-px);
    }
  }
</style>
