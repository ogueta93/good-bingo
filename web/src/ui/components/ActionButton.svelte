<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { IconPiece } from '../../adapters/asset-kit';
  import { Submission } from '../submission.svelte';
  import Button, { type ButtonVariant } from './Button.svelte';
  import ErrorMessage from './ErrorMessage.svelte';

  interface Props {
    action: () => Promise<void>;
    variant?: ButtonVariant;
    icon?: IconPiece;
    disabled?: boolean;
    wide?: boolean;
    busy?: boolean;
    children: Snippet;
  }

  let {
    action,
    variant = 'primary',
    icon,
    disabled = false,
    wide = false,
    busy = $bindable(false),
    children,
  }: Props = $props();

  const submission = new Submission();

  $effect(() => {
    busy = submission.busy;
  });
</script>

<div class={['action', { wide }]}>
  <Button {variant} {icon} {disabled} busy={submission.busy} onclick={() => submission.run(action)}>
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
