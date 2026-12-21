<script lang="ts" module>
  import type { NeonTone } from './NeonFrame.svelte';

  export type PanelTone = 'green' | 'blue' | 'red' | 'gold' | 'violet';

  export const PANEL_TONES: Record<PanelTone, NeonTone> = {
    green: 'green',
    blue: 'cyan',
    red: 'pink',
    gold: 'gold',
    violet: 'violet',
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
    collapsible?: boolean;
    open?: boolean;
    aside?: Snippet;
    children: Snippet;
  }

  let {
    title,
    titleId,
    headingLevel = 2,
    tone = 'blue',
    collapsible = false,
    open = $bindable(true),
    aside,
    children,
  }: Props = $props();

  const contentId = $props.id();
</script>

<NeonFrame as="section" tone={PANEL_TONES[tone]} class="panel">
  {#if title}
    <div class={['band', { collapsible, 'with-aside': Boolean(aside), closed: !open }]}>
      <svelte:element this={`h${headingLevel}`} id={titleId} class="title neon-text">
        {#if collapsible}
          <button type="button" class="toggle" aria-expanded={open} aria-controls={contentId} onclick={() => (open = !open)}>
            <span class="chevron" aria-hidden="true"></span>
            {title}
          </button>
        {:else}
          {title}
        {/if}
      </svelte:element>
      {#if aside}
        <div class="aside">{@render aside()}</div>
      {/if}
    </div>
  {/if}
  <div class="content" id={contentId} hidden={!open}>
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

  .band.collapsible {
    justify-content: space-between;
    gap: var(--space-2);
    padding-block: var(--px);
  }

  .band.with-aside {
    justify-content: space-between;
    gap: var(--space-3);
    padding-block: var(--space-1);
  }

  .band.closed {
    border-bottom: 0;
  }

  .toggle {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    min-height: var(--touch-target);
    padding: 0;
    border: 0;
    background: none;
    color: inherit;
    font: inherit;
    letter-spacing: inherit;
    text-transform: inherit;
    cursor: pointer;
  }

  .chevron {
    width: 0;
    height: 0;
    border-block: calc(3 * var(--px)) solid transparent;
    border-left: calc(4 * var(--px)) solid currentColor;
    transition: rotate 120ms steps(2);
  }

  [aria-expanded='true'] > .chevron {
    rotate: 90deg;
  }

  .aside {
    display: flex;
    align-items: center;
    gap: var(--space-2);
  }

  .content[hidden] {
    display: none;
  }

  @media (prefers-reduced-motion: reduce) {
    .chevron {
      transition: none;
    }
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

  @media (orientation: landscape) and (max-height: 32rem) {
    .band {
      padding-block: var(--space-1);
    }

    .band.with-aside {
      padding-block: var(--px);
    }

    .content {
      gap: var(--space-3);
      padding: var(--space-3);
    }
  }
</style>
