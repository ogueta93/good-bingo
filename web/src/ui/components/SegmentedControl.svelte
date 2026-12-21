<script lang="ts" generics="T extends string">
  import NeonFrame from './NeonFrame.svelte';
  import PixelIcon from './PixelIcon.svelte';
  import type { IconName } from './pixel-icons';

  interface Option {
    value: T;
    label: string;
    title?: string;
    icon?: IconName;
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
    <NeonFrame
      as="label"
      tone={option.value === value ? 'cyan' : 'steel'}
      fill={option.value === value ? 'face' : 'dark'}
      glow={option.value === value}
      class={['option', { selected: option.value === value }]}
    >
      <input type="radio" {name} value={option.value} bind:group={value} />
      {#if option.icon}<PixelIcon name={option.icon} class="option-icon" />{/if}
      {#if option.title}<span aria-hidden="true" title={option.title}>{option.label}</span><span class="visually-hidden">{option.title}</span>{:else}<span class="option-label">{option.label}</span>{/if}
    </NeonFrame>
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
    font-family: var(--font-pixel);
    font-weight: 700;
    flex: 1 1 7rem;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: var(--space-1);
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
