<script lang="ts">
  import PixelSprite from '../../../components/PixelSprite.svelte';
  import { DISCO_BALL, SIXTY_NINE_SIGN } from './disco-art';
  import { SCENE_PALETTE } from './scene-palette';

  const COLOURS = ['var(--neon-pink)', 'var(--neon-cyan)', 'var(--neon-gold)', 'var(--neon-green)', 'var(--neon-violet)'];

  const CONFETTI = Array.from({ length: 30 }, (_, index) => ({
    left: (index * 53) % 100,
    colour: COLOURS[index % COLOURS.length],
    drift: ((index * 23) % 15) - 7,
    spin: 180 + ((index * 97) % 540),
    delay: 300 + ((index * 61) % 1400),
  }));
</script>

<div class="scene">
  <div class="beams"></div>
  <div class="disco"><PixelSprite frames={DISCO_BALL} palette={SCENE_PALETTE} frameMs={150} /></div>
  <div class="sign"><div class="flip"><PixelSprite frames={SIXTY_NINE_SIGN} palette={SCENE_PALETTE} /></div></div>
  {#each CONFETTI as piece, index (index)}
    <span
      class="confetti"
      style:left="{piece.left}%"
      style:background={piece.colour}
      style:--drift="{piece.drift}cqi"
      style:--spin="{piece.spin}deg"
      style:--delay="{piece.delay}ms"
    ></span>
  {/each}
</div>

<style>
  .scene {
    --sprite-px: max(3px, round(down, 1.3cqmin, 1px));
    position: absolute;
    inset: 0;
    overflow: hidden;
    container-type: size;
  }

  .beams {
    position: absolute;
    top: 14%;
    left: 50%;
    width: 160cqi;
    aspect-ratio: 1;
    translate: -50% -50%;
    background: repeating-conic-gradient(
      rgb(255 79 216 / 22%) 0deg 8deg,
      transparent 8deg 30deg,
      rgb(69 243 255 / 22%) 30deg 38deg,
      transparent 38deg 60deg
    );
    mask: radial-gradient(closest-side, black, transparent);
    animation: spin 3000ms linear both;
  }

  .disco {
    position: absolute;
    top: 0;
    left: 50%;
    translate: -50% 0;
    animation: lower 600ms cubic-bezier(0.3, 1.3, 0.5, 1) both;
  }

  .sign {
    --sprite-px: max(4px, round(down, 2.2cqmin, 1px));
    position: absolute;
    bottom: 12%;
    left: 50%;
    translate: -50% 0;
    animation: pop 450ms cubic-bezier(0.3, 1.6, 0.5, 1) 200ms both;
  }

  .flip {
    animation: half-turn 700ms cubic-bezier(0.5, 0, 0.3, 1.3) 1100ms both;
  }

  .confetti {
    position: absolute;
    top: -4%;
    width: max(3px, round(down, 0.9cqi, 1px));
    height: max(5px, round(down, 1.6cqi, 1px));
    opacity: 0;
    animation: fall 1500ms linear var(--delay) both;
  }

  @keyframes spin {
    to {
      rotate: 90deg;
    }
  }

  @keyframes lower {
    from {
      transform: translateY(-100%);
    }
  }

  @keyframes pop {
    from {
      transform: scale(0);
    }
  }

  @keyframes half-turn {
    to {
      transform: rotate(180deg);
    }
  }

  @keyframes fall {
    0% {
      opacity: 1;
      transform: translate(0, 0) rotate(0);
    }

    100% {
      opacity: 1;
      transform: translate(var(--drift), 110cqb) rotate(var(--spin));
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .beams,
    .disco,
    .sign,
    .flip,
    .confetti {
      animation: none;
    }

    .confetti {
      display: none;
    }
  }
</style>
