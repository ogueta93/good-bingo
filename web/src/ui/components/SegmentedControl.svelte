<script lang="ts" generics="T extends string">
  import KitFrame from './KitFrame.svelte';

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
    <KitFrame
      as="label"
      tone={option.value === value ? 'blue' : 'gray'}
      hollow={option.value !== value}
      class={['option', 'plate-text', { selected: option.value === value }]}
    >
      <input type="radio" {name} value={option.value} bind:group={value} />
      <span>{option.label}</span>
    </KitFrame>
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

  .segmented :global(.option) {
    flex: 1 1 7rem;
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: var(--touch-target);
    padding: var(--space-2);
    text-align: center;
    cursor: pointer;
  }

  .segmented :global(.option:not(.selected)) {
    color: var(--text-strong);
    text-shadow: none;
  }

  .segmented :global(.option:has(input:focus-visible)) {
    outline: 3px solid var(--focus-ring);
    outline-offset: 2px;
  }

  input {
    position: absolute;
    opacity: 0;
    pointer-events: none;
  }
</style>
