<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { ClassValue } from 'svelte/elements';
  import type { IconName } from './pixel-icons';
  import { Submission } from '../submission.svelte';
  import Button, { type ButtonVariant } from './Button.svelte';
  import ErrorMessage from './ErrorMessage.svelte';

  interface Props {
    action: () => Promise<void>;
    variant?: ButtonVariant;
    icon?: IconName;
    disabled?: boolean;
    wide?: boolean;
    busy?: boolean;
    size?: 'normal' | 'small';
    title?: string;
    class?: ClassValue;
    children: Snippet;
  }

  let {
    action,
    variant = 'primary',
    icon,
    disabled = false,
    wide = false,
    busy = $bindable(false),
    size = 'normal',
    title,
    class: className,
    children,
  }: Props = $props();

  const submission = new Submission();

  $effect(() => {
    busy = submission.busy;
  });
</script>

<div class={['action', { wide }, className]}>
  <Button {variant} {icon} {size} {disabled} {title} busy={submission.busy} onclick={() => submission.run(action)}>
    {@render children()}
  </Button>
  {#if submission.failure}
    <ErrorMessage failure={submission.failure} />
  {/if}
</div>

<style>
  .action {
    display: grid;
    gap: var(--space-2);
    justify-items: start;
  }

  .wide,
  .wide :global(.button) {
    justify-items: stretch;
    width: 100%;
  }
</style>
