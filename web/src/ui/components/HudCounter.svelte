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
    spent?: string;
    badge?: string | null;
  }

  let { label, value, icon, tone = 'blue', spent, badge = null }: Props = $props();
</script>

<NeonFrame tone={spent ? 'steel' : PANEL_TONES[tone]} fill="dark" class={['hud-counter', { spent }]}>
  <span class="label">{label}</span>
  <span class="screen">
    {#if icon}
      <PixelIcon name={icon} />
    {/if}
    <span class="value"><PixelNumber {value} /></span>
    {#if spent}<span class="stamp">{spent}</span>{/if}
  </span>
  {#if badge}<span class="badge">{badge}</span>{/if}
</NeonFrame>

<style>
  :global(.hud-counter) {
    position: relative;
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

  :global(.hud-counter.spent) .screen {
    position: relative;
  }

  :global(.hud-counter.spent) .screen > :not(.stamp) {
    opacity: 0.35;
    filter: grayscale(1);
  }

  .stamp {
    position: absolute;
    inset: 50% auto auto 50%;
    translate: -50% -50%;
    rotate: -8deg;
    padding: 0 var(--space-2);
    border: calc(2 * var(--px)) solid var(--neon-pink);
    background: var(--ink-900);
    color: var(--neon-pink);
    font-family: var(--font-pixel);
    font-size: var(--text-s);
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    white-space: nowrap;
  }

  .badge {
    position: absolute;
    bottom: 0;
    left: 50%;
    z-index: 1;
    max-width: 100%;
    overflow: hidden;
    translate: -50% 50%;
    padding: 0 var(--space-2);
    border: var(--px) solid var(--neon-gold);
    border-radius: 999px;
    background: var(--ink-900);
    color: var(--gold-300);
    font-family: var(--font-pixel);
    font-size: var(--text-s);
    font-weight: 700;
    line-height: 1.4;
    text-overflow: ellipsis;
    white-space: nowrap;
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
