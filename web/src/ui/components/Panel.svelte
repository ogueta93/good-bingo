<script lang="ts" module>
  import type { NeonTone } from './NeonFrame.svelte';

  export type PanelTone = 'green' | 'blue' | 'red';

  export const PANEL_TONES: Record<PanelTone, NeonTone> = {
    green: 'green',
    blue: 'cyan',
    red: 'pink',
  };
</script>

<script lang="ts">
  import type { Snippet } from 'svelte';
  import NeonFrame from './NeonFrame.svelte';

  interface Props {
    title?: string;
    titleId?: string;
    headingLevel?: 2 | 3;
    tone?: PanelTone;
    children: Snippet;
  }

  let { title, titleId, headingLevel = 2, tone = 'blue', children }: Props = $props();
</script>

<NeonFrame as="section" tone={PANEL_TONES[tone]} class="panel">
  {#if title}
    <div class="band">
      <svelte:element this={`h${headingLevel}`} id={titleId} class="title neon-text">{title}</svelte:element>
    </div>
  {/if}
  <div class="content">
    {@render children()}
  </div>
</NeonFrame>

<style>
  :global(.panel) {
    display: grid;
    align-content: start;
    min-width: 0;
  }

  .band {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: var(--space-2) var(--space-4);
    border-bottom: var(--px) solid var(--tone-deep);
    background: linear-gradient(to bottom, color-mix(in srgb, var(--tone-deep) 70%, transparent), transparent);
  }

  .title {
    font-size: var(--text-m);
    line-height: 1.1;
    letter-spacing: 0.04em;
    text-align: center;
    text-transform: uppercase;
    overflow-wrap: anywhere;
  }

  .content {
    display: grid;
    gap: var(--space-4);
    padding: var(--space-4);
    min-width: 0;
  }
</style>
