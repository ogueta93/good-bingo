<script lang="ts" generics="T extends string">
  interface Option {
    value: T;
    label: string;
  }

  interface Props {
    label: string;
    options: Option[];
    value: T;
  }

  let { label, options, value = $bindable() }: Props = $props();
  const name = $props.id();
</script>

<fieldset class="segmented">
  <legend class="visually-hidden">{label}</legend>
  {#each options as option (option.value)}
    <label class={{ selected: option.value === value }}>
      <input type="radio" {name} value={option.value} bind:group={value} />
      <span>{option.label}</span>
    </label>
  {/each}
</fieldset>

<style>
  .segmented {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
    margin: 0;
    padding: 0;
    border: 0;
  }

  label {
    flex: 1 1 8rem;
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: var(--touch-target);
    padding: var(--space-2) var(--space-3);
    border: var(--border-width) solid var(--border-strong);
    border-radius: var(--radius-m);
    color: var(--text-strong);
    font-weight: 600;
    text-align: center;
    cursor: pointer;
  }

  label.selected {
    border-color: var(--accent);
    background: var(--accent);
    color: var(--on-accent);
  }

  label:has(input:focus-visible) {
    outline: 3px solid var(--focus-ring);
    outline-offset: 2px;
  }

  input {
    position: absolute;
    opacity: 0;
    pointer-events: none;
  }
</style>
