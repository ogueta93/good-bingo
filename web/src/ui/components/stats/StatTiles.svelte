<script lang="ts">
  import type { StatItem } from './StatList.svelte';

  interface Props {
    items: readonly StatItem[];
  }

  let { items }: Props = $props();
</script>

<ul class="stat-tiles">
  {#each items as item (item.label)}
    <li>
      <span class="label">{item.label}</span>
      <span class="value">{item.value}</span>
      {#if item.caption}<span class="caption">{item.caption}</span>{/if}
    </li>
  {/each}
</ul>

<style>
  .stat-tiles {
    display: grid;
    grid-auto-rows: minmax(0, 1fr);
    height: 100%;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 9rem), 1fr));
    gap: var(--space-3);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li {
    container-type: inline-size;
    display: grid;
    align-content: center;
    gap: var(--space-2);
    padding: var(--space-3) var(--space-4);
    border-radius: var(--radius-m);
    background: var(--surface-field);
  }

  .label {
    color: var(--text-muted);
    font-size: clamp(var(--text-s), 8cqi, 1.25rem);
  }

  .value {
    color: var(--gold-300);
    font-family: var(--font-pixel);
    font-size: clamp(1rem, 17cqi, 2.6rem);
    font-variant-numeric: tabular-nums;
    line-height: 1.1;
  }

  .caption {
    color: var(--text-strong);
    font-size: clamp(var(--text-s), 8cqi, 1.25rem);
  }
</style>
