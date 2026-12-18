<script lang="ts" module>
  export type NeonTone = 'pink' | 'cyan' | 'gold' | 'green' | 'violet' | 'red' | 'steel';
  export type NeonFill = 'panel' | 'face' | 'dark';
</script>

<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { ClassValue } from 'svelte/elements';

  interface Props {
    tone: NeonTone;
    as?: string;
    fill?: NeonFill;
    glow?: boolean;
    class?: ClassValue;
    children?: Snippet;
    [attribute: string]: unknown;
  }

  let { tone, as = 'div', fill = 'panel', glow = true, class: className, children, ...rest }: Props = $props();
</script>

<svelte:element
  this={as}
  {...rest}
  class={['neon-frame', 'neon-tube', `tone-${tone}`, `fill-${fill}`, { unlit: !glow }, className]}
>
  {@render children?.()}
</svelte:element>

<style>
  @layer frame {
    .neon-frame {
      position: relative;
      margin: calc(2 * var(--px));
    }

    .fill-panel {
      background: var(--surface-panel);
    }

    .fill-dark {
      background: var(--ink-900);
    }

    .fill-face {
      background: var(--tone-face);
      color: var(--tone-ink);
    }
  }

  .unlit {
    --tone-glow: transparent;
  }
</style>
