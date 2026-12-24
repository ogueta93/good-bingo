<script lang="ts">
  import PixelSprite from '../../../components/PixelSprite.svelte';
  import TimedPose from './TimedPose.svelte';
  import {
    GRANDPA_CHEERING,
    GRANDPA_PULLING,
    GRANDPA_REACHING,
    JACKPOT_COIN,
    SLOT_JACKPOT,
    SLOT_WAITING,
    SLOT_SPINNING,
  } from './grandpa-art';
  import { SCENE_PALETTE } from './scene-palette';

  const PULL_MS = 450;
  const JACKPOT_MS = 1300;

  const COINS = Array.from({ length: 20 }, (_, index) => ({
    drift: ((index * 41) % 37) - 18,
    rise: 30 + ((index * 59) % 30),
    delay: JACKPOT_MS + ((index * 83) % 700),
  }));
</script>

<div class="scene">
  <div class="machine">
    <TimedPose at={0} for={PULL_MS}><PixelSprite frames={SLOT_WAITING} palette={SCENE_PALETTE} /></TimedPose>
    <TimedPose at={PULL_MS} for={JACKPOT_MS - PULL_MS}>
      <PixelSprite frames={SLOT_SPINNING} palette={SCENE_PALETTE} frameMs={90} />
    </TimedPose>
    <TimedPose at={JACKPOT_MS}><PixelSprite frames={SLOT_JACKPOT} palette={SCENE_PALETTE} /></TimedPose>
  </div>
  <div class="grandpa">
    <TimedPose at={0} for={PULL_MS}><PixelSprite frames={GRANDPA_REACHING} palette={SCENE_PALETTE} /></TimedPose>
    <TimedPose at={PULL_MS} for={JACKPOT_MS - PULL_MS}>
      <PixelSprite frames={GRANDPA_PULLING} palette={SCENE_PALETTE} />
    </TimedPose>
    <TimedPose at={JACKPOT_MS}>
      <div class="cheer"><PixelSprite frames={GRANDPA_CHEERING} palette={SCENE_PALETTE} /></div>
    </TimedPose>
  </div>
  {#each COINS as coin, index (index)}
    <div class="coin" style:--drift="{coin.drift}cqi" style:--rise="{coin.rise}cqb" style:--delay="{coin.delay}ms">
      <PixelSprite frames={JACKPOT_COIN} palette={SCENE_PALETTE} />
    </div>
  {/each}
</div>

<style>
  .scene {
    --sprite-px: max(3px, round(down, 1.2cqmin, 1px));
    position: absolute;
    inset: 0;
    overflow: hidden;
    container-type: size;
  }

  .machine,
  .grandpa {
    position: absolute;
    bottom: 10%;
  }

  .machine {
    left: 22%;
  }

  .grandpa {
    left: 56%;
    transform: scaleX(-1);
  }

  .cheer {
    animation: cheer 300ms ease-in-out var(--at) 5 alternate both;
  }

  .coin {
    --sprite-px: max(2px, round(down, 0.9cqmin, 1px));
    position: absolute;
    bottom: 17%;
    left: 34%;
    opacity: 0;
    animation: spill 1400ms cubic-bezier(0.25, 0.6, 0.5, 1) var(--delay) both;
  }

  .coin :global(.pixel-sprite) {
    animation: flip 300ms linear infinite;
  }

  @keyframes cheer {
    to {
      transform: translateY(-4cqb);
    }
  }

  @keyframes spill {
    0% {
      opacity: 1;
      transform: translate(0, 0);
    }

    40% {
      opacity: 1;
      transform: translate(calc(var(--drift) * 0.5), calc(var(--rise) * -1));
    }

    100% {
      opacity: 0;
      transform: translate(var(--drift), 10cqb);
    }
  }

  @keyframes flip {
    50% {
      transform: scaleX(0.2);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .cheer,
    .coin :global(.pixel-sprite) {
      animation: none;
    }

    .coin {
      opacity: 1;
      animation: none;
      transform: translate(var(--drift), calc(var(--rise) * -0.6));
    }
  }
</style>
