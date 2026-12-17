<script lang="ts" module>
  import type { HudPiece } from '../../adapters/asset-kit';
  import type { Tone } from './KitFrame.svelte';

  export type PanelTone = 'green' | 'blue' | 'red';

  const HUD: Record<PanelTone, HudPiece> = {
    green: 'hud_match',
    blue: 'hud_picks',
    red: 'hud_prize',
  };
</script>

<script lang="ts">
  import type { Snippet } from 'svelte';
  import KitFrame from './KitFrame.svelte';

  interface Props {
    title?: string;
    titleId?: string;
    headingLevel?: 2 | 3;
    tone?: PanelTone;
    children: Snippet;
  }

  let { title, titleId, headingLevel = 2, tone = 'blue', children }: Props = $props();

  const hud = $derived(HUD[tone]);
  const frameTone: Tone = $derived(tone);
</script>

<section class="panel">
  <KitFrame piece={`${hud}_band`} tone={frameTone} class="band">
    {#if title}
      <svelte:element this={`h${headingLevel}`} id={titleId} class="title plate-text">{title}</svelte:element>
    {/if}
  </KitFrame>
  <KitFrame piece={`${hud}_body`} tone={frameTone} hollow class="body">
    <div class="content">
      {@render children()}
    </div>
  </KitFrame>
</section>

<style>
  .panel {
    display: grid;
    min-width: 0;
  }

  .panel :global(.band) {
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: calc(9 * var(--px));
  }

  .panel :global(.band.frame-css) {
    padding: var(--space-1) var(--space-4);
  }

  .title {
    font-size: var(--text-m);
    line-height: 1.1;
    text-align: center;
    overflow-wrap: anywhere;
  }

  .content {
    display: grid;
    gap: var(--space-4);
    padding: var(--space-4);
    min-width: 0;
  }

  .panel :global(.body.frame-css) {
    padding: 0;
  }
</style>
