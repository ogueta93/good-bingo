<script lang="ts">
  import type { PlayingScene } from './special-scene.svelte';
  import { SCENES } from './scenes/scenes';

  interface Props {
    playing: PlayingScene | null;
  }

  let { playing }: Props = $props();

  const Scene = $derived(playing ? SCENES[playing.scene] : undefined);
</script>

{#if playing && Scene}
  {#key playing}
    <div class="special-scene" data-ball={playing.ball}>
      <Scene />
    </div>
  {/key}
{/if}

<style>
  .special-scene {
    position: absolute;
    inset: 0;
    z-index: 10;
    pointer-events: none;
    container-type: size;
    background: radial-gradient(closest-side, rgb(10 7 22 / 70%), rgb(10 7 22 / 35%) 70%, transparent);
    animation: scene-life 3000ms ease-out both;
  }

  @keyframes scene-life {
    0% {
      opacity: 0;
    }

    6%,
    88% {
      opacity: 1;
    }

    100% {
      opacity: 0;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .special-scene {
      animation: none;
    }
  }
</style>
