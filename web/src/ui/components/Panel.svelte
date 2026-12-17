<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    title?: string;
    headingLevel?: 2 | 3;
    children: Snippet;
  }

  let { title, headingLevel = 2, children }: Props = $props();
</script>

<section class="panel">
  {#if title}
    <svelte:element this={`h${headingLevel}`} class="title">{title}</svelte:element>
  {/if}
  {@render children()}
</section>

<style>
  .panel {
    display: grid;
    gap: var(--space-4);
    padding: var(--space-5);
    border: var(--border-width) solid var(--border-subtle);
    border-radius: var(--radius-m);
    background: var(--surface-panel);
  }

  .title {
    font-size: var(--text-l);
  }
</style>
