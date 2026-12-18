<script lang="ts">
  import NeonFrame from './NeonFrame.svelte';
  import PixelIcon from './PixelIcon.svelte';
  import type { IconName } from './pixel-icons';

  interface Row {
    label: string;
    amount: string;
    highlight?: boolean;
    icon?: IconName;
  }

  interface Props {
    title: string;
    sign: string;
    rows: readonly Row[];
    headingLevel?: 2 | 3;
  }

  let { title, sign, rows, headingLevel = 2 }: Props = $props();
</script>

<NeonFrame tone="gold" fill="dark" class="payout">
  <div class="marquee" aria-hidden="true"></div>
  <svelte:element this={`h${headingLevel}`} class="sign neon-text tone-pink"
    ><span aria-hidden="true">{sign}</span><span class="visually-hidden">{title}</span></svelte:element
  >
  <dl class="rows">
    {#each rows as row (row.label)}
      <div class={['row', { highlight: row.highlight }]}>
        <dt>
          {#if row.icon}<PixelIcon name={row.icon} />{/if}
          {row.label}
        </dt>
        <dd>{row.amount}</dd>
      </div>
    {/each}
  </dl>
</NeonFrame>

<style>
  :global(.payout) {
    --bulb: calc(3 * var(--px));
    --bulb-pitch: calc(8 * var(--px));
    display: grid;
    justify-self: center;
    align-content: start;
    gap: var(--space-2);
    width: min(100%, 24rem);
    padding: calc(var(--bulb) + var(--space-3));
  }

  .marquee {
    position: absolute;
    inset: var(--px);
    pointer-events: none;
    --on: radial-gradient(circle, var(--gold-300) 0 calc(var(--bulb) / 2), transparent calc(var(--bulb) / 2 + 0.5px));
    --off: radial-gradient(circle, var(--neon-gold-deep) 0 calc(var(--bulb) / 2), transparent calc(var(--bulb) / 2 + 0.5px));
    background:
      var(--on) 0 0 / calc(2 * var(--bulb-pitch)) var(--bulb-pitch) repeat-x,
      var(--off) var(--bulb-pitch) 0 / calc(2 * var(--bulb-pitch)) var(--bulb-pitch) repeat-x,
      var(--on) var(--bulb-pitch) 100% / calc(2 * var(--bulb-pitch)) var(--bulb-pitch) repeat-x,
      var(--off) 0 100% / calc(2 * var(--bulb-pitch)) var(--bulb-pitch) repeat-x,
      var(--on) 0 0 / var(--bulb-pitch) calc(2 * var(--bulb-pitch)) repeat-y,
      var(--off) 0 var(--bulb-pitch) / var(--bulb-pitch) calc(2 * var(--bulb-pitch)) repeat-y,
      var(--on) 100% var(--bulb-pitch) / var(--bulb-pitch) calc(2 * var(--bulb-pitch)) repeat-y,
      var(--off) 100% 0 / var(--bulb-pitch) calc(2 * var(--bulb-pitch)) repeat-y;
    filter: drop-shadow(0 0 var(--px) var(--neon-gold-glow));
    animation: chase 0.8s steps(1) infinite;
  }

  @keyframes chase {
    50% {
      background-position:
        var(--bulb-pitch) 0,
        0 0,
        0 100%,
        var(--bulb-pitch) 100%,
        0 var(--bulb-pitch),
        0 0,
        100% 0,
        100% var(--bulb-pitch);
    }
  }

  .sign {
    display: grid;
    place-items: center;
    padding: var(--space-2) var(--space-3);
    border: var(--px) solid var(--neon-pink-deep);
    background: var(--ink-900);
    font-size: var(--text-l);
    letter-spacing: 0.08em;
    line-height: 1.1;
    text-align: center;
    text-transform: uppercase;
    overflow-wrap: anywhere;
  }

  .rows {
    display: grid;
    margin: 0;
    border: var(--px) solid var(--neon-gold-deep);
    background: var(--ink-800);
    font-family: var(--font-pixel);
    font-size: var(--text-s);
    line-height: 1.25;
  }

  .row {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 0 var(--space-2);
    padding: var(--space-1) var(--space-2);
    color: var(--text-strong);
  }

  .row:nth-child(even) {
    background: var(--ink-700);
  }

  .row.highlight {
    background: var(--neon-violet-deep);
    color: var(--gold-300);
  }

  dt,
  dd {
    margin: 0;
  }

  dt {
    display: inline-flex;
    align-items: center;
    gap: var(--space-1);
  }

  dt :global(.pixel-icon) {
    width: calc(8 * var(--px));
    height: calc(8 * var(--px));
  }

  dd {
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }

  @media (prefers-reduced-motion: reduce) {
    .marquee {
      animation: none;
    }
  }
</style>
