<script lang="ts">
  import PixelSprite from '../../../components/PixelSprite.svelte';
  import { BANKNOTE, DUCK_WALKING_LEFT, DUCK_WALKING_RIGHT } from './duck-art';
  import { SCENE_PALETTE } from './scene-palette';

  const BILLS = Array.from({ length: 16 }, (_, index) => ({
    side: index % 2 === 0 ? 'left' : 'right',
    drift: ((index * 37) % 23) - 11,
    rise: 34 + ((index * 53) % 28),
    spin: ((index * 71) % 540) - 270,
    delay: (index * 97) % 1200,
  }));
</script>

<div class="scene">
  <div class="duck left">
    <div class="hop"><PixelSprite frames={DUCK_WALKING_RIGHT} palette={SCENE_PALETTE} frameMs={160} /></div>
  </div>
  <div class="duck right">
    <div class="hop"><PixelSprite frames={DUCK_WALKING_LEFT} palette={SCENE_PALETTE} frameMs={160} /></div>
  </div>
  {#each BILLS as bill, index (index)}
    <div
      class={['bill', bill.side]}
      style:--drift="{bill.drift}cqi"
      style:--rise="{bill.rise}cqb"
      style:--spin="{bill.spin}deg"
      style:--delay="{bill.delay}ms"
    >
      <PixelSprite frames={[BANKNOTE]} palette={SCENE_PALETTE} />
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

  .duck {
    position: absolute;
    bottom: 14%;
    animation: var(--enter) 450ms cubic-bezier(0.3, 0.7, 0.4, 1) both;
  }

  .duck.left {
    --enter: enter-left;
    left: 6%;
  }

  .duck.right {
    --enter: enter-right;
    right: 6%;
  }

  .hop {
    animation: hop 360ms ease-in-out 450ms 6 alternate both;
  }

  .bill {
    --sprite-px: max(2px, round(down, 0.9cqmin, 1px));
    position: absolute;
    bottom: 40%;
    opacity: 0;
    animation: toss 1500ms cubic-bezier(0.2, 0.6, 0.5, 1) var(--delay) both;
  }

  .bill.left {
    left: 38%;
  }

  .bill.right {
    right: 38%;
  }

  @keyframes enter-left {
    from {
      transform: translateX(-80cqi);
    }
  }

  @keyframes enter-right {
    from {
      transform: translateX(80cqi);
    }
  }

  @keyframes hop {
    to {
      transform: translateY(-6cqb);
    }
  }

  @keyframes toss {
    0% {
      opacity: 1;
      transform: translate(0, 0) rotate(0);
    }

    45% {
      opacity: 1;
      transform: translate(calc(var(--drift) * 0.6), calc(var(--rise) * -1)) rotate(calc(var(--spin) * 0.5));
    }

    100% {
      opacity: 0;
      transform: translate(var(--drift), calc(var(--rise) * -0.2)) rotate(var(--spin));
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .duck,
    .hop {
      animation: none;
    }

    .bill {
      opacity: 1;
      animation: none;
      transform: translate(var(--drift), calc(var(--rise) * -0.8)) rotate(var(--spin));
    }
  }
</style>
