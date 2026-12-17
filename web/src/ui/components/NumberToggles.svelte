<script lang="ts">
  interface Props {
    label: string;
    numbers: readonly number[];
    selected: ReadonlySet<number>;
    itemLabel: (number: number) => string;
    ontoggle: (number: number) => void;
  }

  let { label, numbers, selected, itemLabel, ontoggle }: Props = $props();
</script>

<div class="toggles" role="group" aria-label={label}>
  {#each numbers as number (number)}
    <button
      type="button"
      class={['toggle', { on: selected.has(number) }]}
      aria-pressed={selected.has(number)}
      aria-label={itemLabel(number)}
      onclick={() => ontoggle(number)}>{number}</button
    >
  {/each}
</div>

<style>
  .toggles {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(var(--touch-target), 1fr));
    gap: var(--space-1);
  }

  .toggle {
    min-height: var(--touch-target);
    padding: 0;
    border: var(--border-width) solid var(--border-strong);
    border-radius: var(--radius-s);
    background: var(--surface-field);
    color: var(--text-strong);
    font-family: var(--font-pixel);
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    cursor: pointer;
    touch-action: manipulation;
  }

  .on {
    border-color: var(--ink-900);
    background: var(--gold-300);
    color: var(--ink-900);
  }
</style>
