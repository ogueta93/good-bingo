<script lang="ts" module>
  import type { Leader } from '../../../domain/session-stats';

  export interface StatItem {
    readonly label: string;
    readonly value: string;
    readonly caption?: string;
    readonly tone?: 'positive' | 'negative';
  }

  /** The items that apply, so a stat that does not exist yet is left out. */
  export function statItems(...items: readonly (StatItem | false | null)[]): StatItem[] {
    return items.filter((item): item is StatItem => Boolean(item));
  }

  export function leaderItem(label: string, leader: Leader | null, count: (inputs: { count: number }) => string): StatItem | false {
    return leader !== null && { label, value: leader.nickname, caption: count({ count: leader.count }) };
  }
</script>

<script lang="ts">
  interface Props {
    items: readonly StatItem[];
  }

  let { items }: Props = $props();
</script>

<dl class="stat-list">
  {#each items as item (item.label)}
    <dt>{item.label}</dt>
    <dd class={item.tone}>{item.value}{#if item.caption}<small>{item.caption}</small>{/if}</dd>
  {/each}
</dl>

<style>
  .stat-list {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: var(--space-2) var(--space-3);
    align-items: baseline;
    margin: 0;
  }

  dt {
    color: var(--text-muted);
  }

  dd {
    margin: 0;
    color: var(--text-strong);
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    text-align: right;
  }

  small {
    display: block;
    color: var(--text-muted);
    font-size: var(--text-s);
    font-weight: 400;
  }

  .positive {
    color: var(--success);
  }

  .negative {
    color: var(--danger-text);
  }
</style>
