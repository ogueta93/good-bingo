<script lang="ts">
  import Field from './Field.svelte';

  interface Props {
    id: string;
    label: string;
    value: number;
    min?: number;
    max?: number;
    step?: number;
    /** Text shown beside the slider for the current value. */
    valueText: string;
    oninput?: (value: number) => void;
  }

  let { id, label, value = $bindable(), min = 0, max = 100, step = 1, valueText, oninput }: Props = $props();

  const filled = $derived(`${((value - min) / (max - min)) * 100}%`);
</script>

<Field {id} {label}>
  {#snippet control({ describedBy })}
    <div class="range">
      <input
        {id}
        type="range"
        {min}
        {max}
        {step}
        bind:value
        aria-describedby={describedBy}
        aria-valuetext={valueText}
        style:--filled={filled}
        oninput={() => oninput?.(value)}
      />
      <output for={id}>{valueText}</output>
    </div>
  {/snippet}
</Field>

<style>
  .range {
    display: grid;
    grid-template-columns: 1fr 3.5rem;
    align-items: center;
    gap: var(--space-3);
  }

  .range input {
    appearance: none;
    width: 100%;
    min-height: 0;
    height: calc(4 * var(--px));
    margin: calc(6 * var(--px)) 0;
    padding: 0;
    border: 0;
    background: linear-gradient(
      to right,
      var(--neon-cyan) 0 var(--filled),
      var(--neon-steel-face) var(--filled) 100%
    );
    box-shadow: 0 0 calc(3 * var(--px)) var(--neon-cyan-glow);
    cursor: pointer;
  }

  .range input::-webkit-slider-thumb {
    appearance: none;
    width: calc(8 * var(--px));
    height: calc(12 * var(--px));
    border: var(--px) solid var(--neon-cyan-ink);
    background: var(--neon-gold);
    box-shadow: 0 0 calc(4 * var(--px)) var(--neon-gold-glow);
  }

  .range input::-moz-range-thumb {
    width: calc(8 * var(--px));
    height: calc(12 * var(--px));
    border: var(--px) solid var(--neon-cyan-ink);
    border-radius: 0;
    background: var(--neon-gold);
    box-shadow: 0 0 calc(4 * var(--px)) var(--neon-gold-glow);
  }

  .range input:focus-visible {
    outline: var(--px) solid var(--neon-gold);
    outline-offset: calc(3 * var(--px));
  }

  output {
    font-variant-numeric: tabular-nums;
    text-align: right;
    color: var(--text-strong);
  }
</style>
