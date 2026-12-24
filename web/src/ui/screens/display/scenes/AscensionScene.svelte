<script lang="ts">
  import PixelSprite from '../../../components/PixelSprite.svelte';
  import { PARTYING_ANGEL } from './ascension-art';
  import { TWINKLE } from './girl-art';
  import { JACKPOT_COIN } from './grandpa-art';
  import { SCENE_PALETTE } from './scene-palette';

  const SPARKLES = Array.from({ length: 14 }, (_, index) => ({
    left: 8 + ((index * 53) % 84),
    top: 6 + ((index * 41) % 80),
    delay: (index * 149) % 1400,
  }));

  const COINS = Array.from({ length: 10 }, (_, index) => ({
    left: 30 + ((index * 37) % 40),
    delay: 300 + ((index * 211) % 1800),
  }));
</script>

<div class="scene">
  <div class="rays"></div>
  {#each SPARKLES as sparkle, index (index)}
    <div class="sparkle" style:left="{sparkle.left}%" style:top="{sparkle.top}%" style:--delay="{sparkle.delay}ms">
      <PixelSprite frames={TWINKLE} palette={SCENE_PALETTE} />
    </div>
  {/each}
  {#each COINS as coin, index (index)}
    <div class="coin" style:left="{coin.left}%" style:--delay="{coin.delay}ms">
      <PixelSprite frames={JACKPOT_COIN} palette={SCENE_PALETTE} />
    </div>
  {/each}
  <div class="angel">
    <div class="bob">
      <PixelSprite frames={PARTYING_ANGEL} palette={SCENE_PALETTE} frameMs={220} />
    </div>
  </div>
</div>

<style>
  .scene {
    --sprite-px: max(3px, round(down, 1.2cqmin, 1px));
    position: absolute;
    inset: 0;
    overflow: hidden;
    container-type: size;
  }

  .rays {
    position: absolute;
    top: -40%;
    left: 50%;
    width: 160cqi;
    aspect-ratio: 1;
    translate: -50% 0;
    background: repeating-conic-gradient(
      from 0deg,
      color-mix(in srgb, var(--gold-300) 38%, transparent) 0deg 9deg,
      transparent 9deg 24deg
    );
    mask-image: radial-gradient(circle, black 10%, transparent 60%);
    animation:
      shine 600ms ease-out both,
      spin 6000ms linear infinite;
  }

  .angel {
    position: absolute;
    bottom: 0;
    left: 50%;
    translate: -50% 0;
    animation: ascend 3000ms cubic-bezier(0.45, 0, 0.7, 1) both;
  }

  .bob {
    animation: bob 440ms ease-in-out infinite alternate;
  }

  .sparkle {
    --sprite-px: max(2px, round(down, 0.9cqmin, 1px));
    position: absolute;
    animation: twinkle 500ms ease-in-out var(--delay) infinite alternate both;
  }

  .coin {
    --sprite-px: max(2px, round(down, 0.8cqmin, 1px));
    position: absolute;
    top: 0;
    opacity: 0;
    animation: fall 1400ms ease-in var(--delay) both;
  }

  @keyframes ascend {
    0% {
      transform: translateY(100%);
    }

    25% {
      transform: translateY(-8cqb);
    }

    55% {
      transform: translateY(-14cqb);
    }

    100% {
      transform: translateY(-120cqb);
    }
  }

  @keyframes bob {
    from {
      rotate: -4deg;
    }

    to {
      rotate: 4deg;
    }
  }

  @keyframes shine {
    from {
      opacity: 0;
    }
  }

  @keyframes spin {
    to {
      rotate: 360deg;
    }
  }

  @keyframes twinkle {
    from {
      transform: scale(0.3);
      opacity: 0.3;
    }
  }

  @keyframes fall {
    0% {
      opacity: 1;
      transform: translateY(-10cqb) rotate(0);
    }

    100% {
      opacity: 1;
      transform: translateY(110cqb) rotate(540deg);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .rays,
    .bob,
    .sparkle {
      animation: none;
    }

    .angel {
      animation: none;
      transform: translateY(-14cqb);
    }

    .coin {
      display: none;
    }
  }
</style>
