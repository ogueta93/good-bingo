<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    /** When the pose appears, in ms from the start of the scene. */
    at: number;
    /** How long it stays; the last pose of a sequence leaves it out and stays until the scene ends. */
    for?: number;
    children: Snippet;
  }

  let { at, for: duration, children }: Props = $props();
</script>

<div class={['pose', { last: duration === undefined }]} style:--at="{at}ms" style:--for="{duration ?? 0}ms">
  {@render children()}
</div>

<style>
  .pose {
    opacity: 0;
    animation: pose var(--for) step-end var(--at);
  }

  .pose.last {
    opacity: 1;
    animation: hidden var(--at) step-end;
  }

  .pose:not(:first-child) {
    position: absolute;
    inset: 0;
  }

  @keyframes pose {
    from,
    to {
      opacity: 1;
    }
  }

  @keyframes hidden {
    from,
    to {
      opacity: 0;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .pose {
      animation: none;
    }
  }
</style>
