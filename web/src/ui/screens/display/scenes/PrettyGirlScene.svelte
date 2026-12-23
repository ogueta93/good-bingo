<script lang="ts">
  import PixelSprite from '../../../components/PixelSprite.svelte';
  import { FLOATING_HEART, GIRL_WAVING, TWINKLE } from './girl-art';
  import { SCENE_PALETTE } from './scene-palette';

  const HEARTS = Array.from({ length: 12 }, (_, index) => ({
    left: 18 + ((index * 47) % 64),
    sway: ((index * 31) % 13) - 6,
    delay: (index * 173) % 1600,
  }));

  const SPARKLES = Array.from({ length: 8 }, (_, index) => ({
    left: 12 + ((index * 61) % 76),
    top: 10 + ((index * 37) % 55),
    delay: (index * 211) % 900,
  }));
</script>

<div class="scene">
  {#each SPARKLES as sparkle, index (index)}
    <div class="sparkle" style:left="{sparkle.left}%" style:top="{sparkle.top}%" style:--delay="{sparkle.delay}ms">
      <PixelSprite frames={TWINKLE} palette={SCENE_PALETTE} />
    </div>
  {/each}
  <div class="girl">
    <PixelSprite frames={GIRL_WAVING} palette={SCENE_PALETTE} frameMs={260} />
  </div>
  {#each HEARTS as heart, index (index)}
    <div class="heart" style:left="{heart.left}%" style:--sway="{heart.sway}cqi" style:--delay="{heart.delay}ms">
      <PixelSprite frames={FLOATING_HEART} palette={SCENE_PALETTE} />
    </div>
  {/each}
</div>

<style>
  .scene {
    --sprite-px: max(3px, round(down, 1.4cqmin, 1px));
    position: absolute;
    inset: 0;
    overflow: hidden;
    container-type: size;
  }

  .girl {
    position: absolute;
    bottom: 8%;
    left: 50%;
    translate: -50% 0;
    transform-origin: bottom center;
    animation: pop-up 600ms cubic-bezier(0.3, 1.6, 0.5, 1) both;
  }

  .heart {
    --sprite-px: max(2px, round(down, 1cqmin, 1px));
    position: absolute;
    bottom: 10%;
    opacity: 0;
    animation: float-up 1600ms ease-out var(--delay) both;
  }

  .sparkle {
    --sprite-px: max(2px, round(down, 0.9cqmin, 1px));
    position: absolute;
    animation: twinkle 600ms ease-in-out var(--delay) infinite alternate both;
  }

  @keyframes pop-up {
    from {
      transform: scale(0.2);
    }
  }

  @keyframes float-up {
    0% {
      opacity: 0;
      transform: translate(0, 0) scale(0.6);
    }

    15% {
      opacity: 1;
    }

    100% {
      opacity: 0;
      transform: translate(var(--sway), -70cqb) scale(1.2);
    }
  }

  @keyframes twinkle {
    from {
      transform: scale(0.3);
      opacity: 0.3;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .girl,
    .sparkle {
      animation: none;
    }

    .heart {
      opacity: 1;
      animation: none;
      transform: translate(var(--sway), -40cqb);
    }
  }
</style>
