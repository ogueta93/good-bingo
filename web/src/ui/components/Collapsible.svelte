<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    summary: string;
    open?: boolean;
    pixel?: boolean;
    class?: string;
    badge?: Snippet;
    children: Snippet;
  }

  let { summary, open = $bindable(false), pixel = false, class: className, badge, children }: Props = $props();
</script>

<details class={['collapsible', className]} bind:open>
  <summary class={{ pixel }}>
    <span class="text">{summary}</span>
    {#if badge}{@render badge()}{/if}
  </summary>
  <div class="body">
    {@render children()}
  </div>
</details>

<style>
  summary {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    min-height: var(--touch-target);
    font-weight: 700;
    cursor: pointer;
    list-style: none;
  }

  summary::-webkit-details-marker {
    display: none;
  }

  summary::before {
    content: '▶';
    flex: none;
    color: var(--neon-cyan);
    font-size: 0.7em;
    transition: rotate 120ms steps(2);
  }

  details[open] > summary::before {
    rotate: 90deg;
  }

  summary.pixel {
    font-family: var(--font-pixel);
  }

  .body {
    display: grid;
    gap: var(--space-3);
    padding-bottom: var(--space-2);
  }

  @media (prefers-reduced-motion: reduce) {
    summary::before {
      transition: none;
    }
  }
</style>
