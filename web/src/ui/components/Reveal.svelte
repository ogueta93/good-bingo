<script lang="ts">
  import type { Snippet } from 'svelte';
  import { m } from '../../paraglide/messages';
  import Button from './Button.svelte';

  interface Props {
    shown?: boolean;
    showLabel: string;
    children: Snippet;
  }

  let { shown = $bindable(false), showLabel, children }: Props = $props();
</script>

{#if shown}
  {@render children()}
  <Button variant="secondary" onclick={() => (shown = false)}>{m.hide_button()}</Button>
{:else}
  <Button variant="info" onclick={() => (shown = true)}>{showLabel}</Button>
{/if}
