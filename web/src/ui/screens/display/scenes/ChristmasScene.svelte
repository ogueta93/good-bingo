<script lang="ts">
  import PixelSprite from '../../../components/PixelSprite.svelte';
  import { BLINKING_TREE, RED_GIFT, SNOWFLAKE, VIOLET_GIFT } from './christmas-art';
  import { JACKPOT_COIN } from './grandpa-art';
  import { SCENE_PALETTE } from './scene-palette';

  const FLAKES = Array.from({ length: 22 }, (_, index) => ({
    left: (index * 37) % 100,
    drift: ((index * 29) % 11) - 5,
    duration: 1800 + ((index * 131) % 900),
    delay: -((index * 157) % 1800),
    rest: (index * 41) % 90,
  }));

  const COINS = [
    { left: 28, bottom: 9 },
    { left: 33, bottom: 8 },
    { left: 64, bottom: 9 },
    { left: 70, bottom: 8 },
  ];
</script>

<div class="scene">
  {#each FLAKES as flake, index (index)}
    <div
      class="flake"
      style:left="{flake.left}%"
      style:--drift="{flake.drift}cqi"
      style:--duration="{flake.duration}ms"
      style:--delay="{flake.delay}ms"
      style:--rest="{flake.rest}%"
    >
      <PixelSprite frames={SNOWFLAKE} palette={SCENE_PALETTE} />
    </div>
  {/each}
  <div class="tree"><PixelSprite frames={BLINKING_TREE} palette={SCENE_PALETTE} frameMs={300} /></div>
  <div class="gift red"><PixelSprite frames={RED_GIFT} palette={SCENE_PALETTE} /></div>
  <div class="gift violet"><PixelSprite frames={VIOLET_GIFT} palette={SCENE_PALETTE} /></div>
  {#each COINS as coin, index (index)}
    <div class="coin" style:left="{coin.left}%" style:bottom="{coin.bottom}%" style:--delay="{500 + index * 120}ms">
      <PixelSprite frames={JACKPOT_COIN} palette={SCENE_PALETTE} />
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

  .tree {
    position: absolute;
    bottom: 8%;
    left: 50%;
    translate: -50% 0;
    transform-origin: bottom center;
    animation: grow 700ms cubic-bezier(0.3, 1.4, 0.5, 1) both;
  }

  .gift {
    position: absolute;
    bottom: 8%;
    animation: drop 450ms cubic-bezier(0.3, 1.5, 0.5, 1) 350ms both;
  }

  .gift.red {
    left: 18%;
  }

  .gift.violet {
    right: 20%;
  }

  .coin {
    --sprite-px: max(2px, round(down, 0.8cqmin, 1px));
    position: absolute;
    animation: drop 400ms cubic-bezier(0.3, 1.5, 0.5, 1) var(--delay) both;
  }

  .flake {
    --sprite-px: max(2px, round(down, 0.6cqmin, 1px));
    position: absolute;
    top: -5%;
    animation: snow var(--duration) linear var(--delay) infinite;
  }

  @keyframes grow {
    from {
      transform: scaleY(0);
    }
  }

  @keyframes drop {
    from {
      opacity: 0;
      transform: translateY(-30cqb);
    }
  }

  @keyframes snow {
    to {
      transform: translate(var(--drift), 110cqb);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .tree,
    .gift,
    .coin,
    .flake {
      animation: none;
    }

    .flake {
      top: var(--rest);
    }
  }
</style>
