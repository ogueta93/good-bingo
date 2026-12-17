<script lang="ts">
  import type { IconPiece } from '../../adapters/asset-kit';
  import KitFrame from './KitFrame.svelte';
  import KitIcon from './KitIcon.svelte';
  import type { PanelTone } from './Panel.svelte';

  interface Props {
    label: string;
    value: string | number;
    icon?: IconPiece;
    tone?: PanelTone;
  }

  let { label, value, icon, tone = 'blue' }: Props = $props();

  const HUD = { green: 'hud_match', blue: 'hud_picks', red: 'hud_prize' } as const;
</script>

<div class="hud-counter">
  <KitFrame piece={`${HUD[tone]}_band`} {tone} class="counter-band">
    <span class="label plate-text">{label}</span>
  </KitFrame>
  <KitFrame piece={`${HUD[tone]}_body`} {tone} hollow class="counter-body">
    {#if icon}
      <KitIcon name={icon} />
    {/if}
    <span class="value">{value}</span>
  </KitFrame>
</div>

<style>
  .hud-counter {
    display: inline-grid;
    min-width: calc(40 * var(--px));
  }

  .hud-counter :global(.counter-band) {
    display: grid;
    place-items: center;
    min-height: calc(9 * var(--px));
  }

  .hud-counter :global(.counter-band.frame-css) {
    padding: 0 var(--space-3);
  }

  .hud-counter :global(.counter-body) {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: var(--space-2);
  }

  .hud-counter :global(.counter-body.frame-kit) {
    padding: var(--px) calc(6 * var(--px)) calc(5 * var(--px));
  }

  .hud-counter :global(.counter-body.frame-css) {
    padding: var(--space-1) var(--space-3);
  }

  .label {
    font-size: var(--text-s);
    line-height: 1.1;
  }

  .value {
    color: var(--text-strong);
    font-family: var(--font-pixel);
    font-size: var(--text-l);
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
</style>
