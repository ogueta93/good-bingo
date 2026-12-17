<script lang="ts">
  import type { IconPiece } from '../../adapters/asset-kit';
  import KitFrame from './KitFrame.svelte';
  import KitIcon from './KitIcon.svelte';

  interface Row {
    label: string;
    amount: string;
    highlight?: boolean;
    icon?: IconPiece;
  }

  interface Props {
    title: string;
    sign: string;
    rows: readonly Row[];
    headingLevel?: 2 | 3;
  }

  let { title, sign, rows, headingLevel = 2 }: Props = $props();
</script>

<KitFrame piece="main_payout_panel" tone="sign" scale={2} class="payout">
  <svelte:element this={`h${headingLevel}`} class="sign plate-text"
    ><span aria-hidden="true">{sign}</span><span class="visually-hidden">{title}</span></svelte:element
  >
  <dl class="rows">
    {#each rows as row (row.label)}
      <div class={['row', { highlight: row.highlight }]}>
        <dt>
          {#if row.icon}<KitIcon name={row.icon} />{/if}
          {row.label}
        </dt>
        <dd>{row.amount}</dd>
      </div>
    {/each}
  </dl>
</KitFrame>

<style>
  :global(.payout) {
    display: grid;
    justify-self: center;
    align-content: start;
    width: min(100%, 24rem);
  }

  :global(.payout.frame-kit) {
    width: calc(48 * var(--frame-px));
    max-width: 100%;
  }

  .sign {
    display: grid;
    place-items: center;
    min-height: calc(13 * var(--frame-px, var(--space-6)));
    margin-bottom: calc(3 * var(--frame-px, 0px));
    padding-inline: calc(3 * var(--frame-px, 0px));
    font-size: var(--text-m);
    line-height: 1.1;
    text-align: center;
    overflow-wrap: anywhere;
  }

  :global(.payout.frame-css) .sign {
    min-height: auto;
    margin-bottom: var(--space-2);
  }

  .rows {
    display: grid;
    margin: 0;
    background: var(--ink-800);
    font-family: var(--font-pixel);
    font-size: var(--text-s);
    line-height: 1.25;
  }

  .row {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 0 var(--space-2);
    padding: var(--space-1) var(--space-2);
    color: var(--text-strong);
  }

  .row:nth-child(even) {
    background: var(--ink-700);
  }

  .row.highlight {
    background: var(--red-700);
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

  dd {
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }
</style>
