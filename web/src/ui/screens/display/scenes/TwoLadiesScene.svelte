<script lang="ts">
  import PixelSprite from '../../../components/PixelSprite.svelte';
  import { TWINKLE } from './girl-art';
  import { SCENE_PALETTE } from './scene-palette';
  import { BLONDE_DANCING, BRUNETTE_DANCING } from './showgirls-art';

  const SPARKLES = Array.from({ length: 10 }, (_, index) => ({
    left: 8 + ((index * 67) % 84),
    top: 8 + ((index * 29) % 60),
    delay: (index * 149) % 800,
  }));
</script>

<div class="scene">
  <div class="spotlight left"></div>
  <div class="spotlight right"></div>
  {#each SPARKLES as sparkle, index (index)}
    <div class="sparkle" style:left="{sparkle.left}%" style:top="{sparkle.top}%" style:--delay="{sparkle.delay}ms">
      <PixelSprite frames={TWINKLE} palette={SCENE_PALETTE} />
    </div>
  {/each}
  <div class="lady left"><div class="sway"><PixelSprite frames={BLONDE_DANCING} palette={SCENE_PALETTE} frameMs={300} /></div></div>
  <div class="lady right"><div class="sway"><PixelSprite frames={BRUNETTE_DANCING} palette={SCENE_PALETTE} frameMs={300} /></div></div>
</div>

<style>
  .scene {
    --sprite-px: max(3px, round(down, 1.3cqmin, 1px));
    position: absolute;
    inset: 0;
    overflow: hidden;
    container-type: size;
  }

  .lady {
    position: absolute;
    bottom: 6%;
    animation: var(--enter) 500ms cubic-bezier(0.3, 1.2, 0.5, 1) both;
  }

  .lady.left {
    --enter: from-left;
    right: 50%;
  }

  .lady.right {
    --enter: from-right;
    left: 50%;
  }

  .sway {
    transform-origin: bottom center;
    animation: sway 600ms ease-in-out 500ms infinite alternate both;
  }

  .lady.right .sway {
    animation-direction: alternate-reverse;
  }

  .spotlight {
    position: absolute;
    bottom: 0;
    width: 50cqi;
    height: 100cqb;
    background: radial-gradient(ellipse 50% 70% at 50% 100%, rgb(255 224 102 / 30%), transparent);
  }

  .spotlight.left {
    left: 4%;
  }

  .spotlight.right {
    right: 4%;
  }

  .sparkle {
    --sprite-px: max(2px, round(down, 0.9cqmin, 1px));
    position: absolute;
    animation: twinkle 500ms ease-in-out var(--delay) infinite alternate both;
  }

  @keyframes from-left {
    from {
      transform: translateX(-70cqi);
    }
  }

  @keyframes from-right {
    from {
      transform: translateX(70cqi);
    }
  }

  @keyframes sway {
    from {
      transform: rotate(-6deg);
    }

    to {
      transform: rotate(6deg);
    }
  }

  @keyframes twinkle {
    from {
      transform: scale(0.3);
      opacity: 0.3;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .lady,
    .sway,
    .sparkle {
      animation: none;
    }
  }
</style>
