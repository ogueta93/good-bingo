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

  interface Section {
    title?: string;
    rows: readonly Row[];
  }

  interface Props {
    title: string;
    sign: string;
    sections: readonly Section[];
    headingLevel?: 2 | 3;
    /** Lays the sections side by side on wide landscape screens. */
    spread?: boolean;
  }

  let { title, sign, sections, headingLevel = 2, spread = false }: Props = $props();

  const titledCount = $derived(sections.filter((section) => section.title).length);
</script>

<NeonFrame tone="gold" fill="dark" class={['payout', { spread }]}>
  <div class="marquee" aria-hidden="true"></div>
  <svelte:element this={`h${headingLevel}`} class="sign neon-text tone-pink"
    ><span aria-hidden="true">{sign}</span><span class="visually-hidden">{title}</span></svelte:element
  >
  {#each sections as section, index (section.title ?? index)}
    <section class={['section', { wide: !section.title || titledCount === 1 }]}>
      {#if section.title}
        <svelte:element this={`h${headingLevel + 1}`} class="section-title">{section.title}</svelte:element>
      {/if}
      <dl class="rows">
        {#each section.rows as row (row.label)}
          <div class={['row', { highlight: row.highlight }]}>
            <dt>
              {#if row.icon}<PixelIcon name={row.icon} />{/if}
              <span class="label">{row.label}</span>
            </dt>
            <dd>{row.amount}</dd>
          </div>
        {/each}
      </dl>
    </section>
  {/each}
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

  @media (orientation: landscape) and (min-width: 48rem) {
    :global(.payout.spread) {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      align-items: stretch;
      gap: var(--space-2) var(--space-4);
      width: min(100%, 50rem);
    }

    :global(.payout.spread) > :is(.sign, .wide) {
      grid-column: 1 / -1;
    }

    :global(.payout.spread) > .section {
      grid-template-rows: auto 1fr;
    }

    :global(.payout.spread) > .wide {
      grid-template-rows: auto;
    }
  }

  .marquee {
    position: absolute;
    inset: var(--px);
    pointer-events: none;
    --r: calc(var(--bulb) / 2);
    --row-lit-a: radial-gradient(circle at 25% 50%, var(--gold-300) 0 var(--r), transparent calc(var(--r) + 0.5px));
    --row-lit-b: radial-gradient(circle at 75% 50%, var(--gold-300) 0 var(--r), transparent calc(var(--r) + 0.5px));
    --row-dim-a: radial-gradient(circle at 25% 50%, var(--neon-gold-deep) 0 var(--r), transparent calc(var(--r) + 0.5px));
    --row-dim-b: radial-gradient(circle at 75% 50%, var(--neon-gold-deep) 0 var(--r), transparent calc(var(--r) + 0.5px));
    --column-lit-a: radial-gradient(circle at 50% 25%, var(--gold-300) 0 var(--r), transparent calc(var(--r) + 0.5px));
    --column-lit-b: radial-gradient(circle at 50% 75%, var(--gold-300) 0 var(--r), transparent calc(var(--r) + 0.5px));
    --column-dim-a: radial-gradient(circle at 50% 25%, var(--neon-gold-deep) 0 var(--r), transparent calc(var(--r) + 0.5px));
    --column-dim-b: radial-gradient(circle at 50% 75%, var(--neon-gold-deep) 0 var(--r), transparent calc(var(--r) + 0.5px));
    --row: calc(2 * var(--bulb-pitch)) var(--bulb-pitch);
    --column: var(--bulb-pitch) calc(2 * var(--bulb-pitch));
    background-image:
      var(--row-lit-a), var(--row-dim-b), var(--row-lit-a), var(--row-dim-b),
      var(--column-lit-a), var(--column-dim-b), var(--column-lit-a), var(--column-dim-b);
    background-position: 0 0, 0 0, 0 100%, 0 100%, 0 0, 0 0, 100% 0, 100% 0;
    background-size: var(--row), var(--row), var(--row), var(--row), var(--column), var(--column), var(--column), var(--column);
    background-repeat:
      space no-repeat, space no-repeat, space no-repeat, space no-repeat,
      no-repeat space, no-repeat space, no-repeat space, no-repeat space;
    filter: drop-shadow(0 0 var(--px) var(--neon-gold-glow));
    animation: chase 0.8s steps(1) infinite;
  }

  @keyframes chase {
    50% {
      background-image:
        var(--row-dim-a), var(--row-lit-b), var(--row-dim-a), var(--row-lit-b),
        var(--column-dim-a), var(--column-lit-b), var(--column-dim-a), var(--column-lit-b);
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

  .section {
    display: grid;
  }

  .section-title {
    justify-self: start;
    margin: 0;
    padding: var(--space-1) var(--space-2);
    border: var(--px) solid var(--neon-gold-deep);
    border-bottom: none;
    background: var(--neon-violet-deep);
    color: var(--gold-300);
    font-family: var(--font-pixel);
    font-size: var(--payout-text, var(--text-s));
    letter-spacing: 0.08em;
    line-height: 1.2;
    text-transform: uppercase;
  }

  .rows {
    display: grid;
    align-content: start;
    margin: 0;
    border: var(--px) solid var(--neon-gold-deep);
    background: var(--ink-800);
    font-family: var(--font-pixel);
    font-size: var(--payout-text, var(--text-s));
    line-height: 1.25;
  }

  .row {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: stretch;
    padding: 0;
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
    display: flex;
    align-items: center;
    gap: var(--space-1);
    min-width: 0;
    padding: var(--space-1) var(--space-2);
  }

  .label {
    min-width: 0;
    overflow-wrap: break-word;
  }

  dt :global(.pixel-icon) {
    flex: none;
    width: calc(8 * var(--px));
    height: calc(8 * var(--px));
  }

  dd {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    min-width: 5.5em;
    padding: var(--space-1) var(--space-2);
    border-left: var(--px) solid var(--neon-gold-deep);
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    text-align: right;
    white-space: nowrap;
  }

  @media (prefers-reduced-motion: reduce) {
    .marquee {
      animation: none;
    }
  }
</style>
