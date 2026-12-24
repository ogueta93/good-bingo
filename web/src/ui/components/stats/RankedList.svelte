<script lang="ts" module>
  export interface RankedRow {
    readonly key: string | number;
    readonly position: number;
    readonly name: string;
    readonly value: string;
    readonly detail?: string;
    readonly note?: string;
    readonly tone?: 'positive' | 'negative';
  }
</script>

<script lang="ts">
  import PositionBadge from '../PositionBadge.svelte';

  interface Props {
    rows: readonly RankedRow[];
    label?: string;
    large?: boolean;
  }

  let { rows, label, large = false }: Props = $props();
</script>

<ol class={["ranked-list", { large }]} aria-label={label}>
  {#each rows as row (row.key)}
    <li>
      <PositionBadge position={row.position} />
      <p class="name">
        {row.name}
        {#if row.note}<small>{row.note}</small>{/if}
      </p>
      <p class={['value', row.tone]}>{row.value}</p>
      {#if row.detail}<p class="detail">{row.detail}</p>{/if}
    </li>
  {/each}
</ol>

<style>
  .ranked-list {
    display: grid;
    gap: var(--space-2);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li {
    display: grid;
    grid-template-columns: auto 1fr auto;
    gap: var(--space-1) var(--space-3);
    align-items: center;
    padding: var(--space-2) var(--space-3);
    border-radius: var(--radius-m);
    background: var(--surface-field);
  }

  .name {
    min-width: 0;
    overflow: hidden;
    color: var(--text-strong);
    font-family: var(--font-pixel);
    font-weight: 700;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  small {
    margin-left: var(--space-2);
    color: var(--text-muted);
    font-weight: 400;
  }

  .value {
    color: var(--text-strong);
    font-weight: 800;
    font-variant-numeric: tabular-nums;
  }

  .positive {
    color: var(--success);
  }

  .negative {
    color: var(--danger-text);
  }

  .large li {
    padding: var(--space-3) var(--space-4);
  }

  .large .name,
  .large .value {
    font-size: var(--text-l);
  }

  .detail {
    grid-column: 2 / -1;
    color: var(--text-muted);
    font-size: var(--text-s);
  }
</style>
