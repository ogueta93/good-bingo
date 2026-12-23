<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    children: Snippet;
  }

  let { children }: Props = $props();

  const BULBS_PER_SIDE = 22;
  const bulbs = Array.from({ length: BULBS_PER_SIDE }, (_, index) => index);
</script>

<div class="stage">
  <div class="backdrop" aria-hidden="true"></div>
  <div class="spotlight left" aria-hidden="true"></div>
  <div class="spotlight right" aria-hidden="true"></div>
  <div class="opening left" aria-hidden="true"></div>
  <div class="opening right" aria-hidden="true"></div>
  <div class="drape left" aria-hidden="true"></div>
  <div class="drape right" aria-hidden="true"></div>
  <div class="valance" aria-hidden="true"></div>
  {#each ['top', 'bottom'] as side (side)}
    <div class="bulbs {side}" aria-hidden="true">
      {#each bulbs as bulb (bulb)}
        <span style:--phase={bulb % 3}></span>
      {/each}
    </div>
  {/each}
  <div class="content">
    {@render children()}
  </div>
</div>

<style>
  .stage {
    --curtain: #8d0b2c;
    --curtain-light: #d0234f;
    --curtain-dark: #3d0313;

    position: relative;
    height: 100%;
    overflow: hidden;
    container-type: size;
    background: var(--ink-900);
  }

  .backdrop {
    position: absolute;
    inset: 0;
    background:
      radial-gradient(ellipse 60% 45% at 50% 100%, rgb(255 204 64 / 22%), transparent 70%),
      radial-gradient(ellipse 80% 60% at 50% 40%, #2a0a3d, transparent 75%),
      var(--ink-900);
  }

  .spotlight {
    position: absolute;
    top: -10%;
    width: 38cqi;
    height: 130cqb;
    background: linear-gradient(to bottom, rgb(255 244 200 / 38%), rgb(255 244 200 / 0%) 85%);
    clip-path: polygon(45% 0, 55% 0, 100% 100%, 0 100%);
    filter: blur(6px);
    mix-blend-mode: screen;
    transform-origin: 50% 0;
  }

  .spotlight.left {
    left: 10%;
    animation: sweep-left 7s ease-in-out infinite alternate;
  }

  .spotlight.right {
    right: 10%;
    animation: sweep-right 6s ease-in-out infinite alternate;
  }

  /* The curtain that opens the show slides behind the drapes and fades away while it is hidden. */
  .opening {
    position: absolute;
    top: 0;
    bottom: 0;
    width: 50.5%;
    background: repeating-linear-gradient(
      90deg,
      var(--curtain-dark) 0,
      var(--curtain) 1.2cqi,
      var(--curtain-light) 2cqi,
      var(--curtain) 2.8cqi,
      var(--curtain-dark) 4cqi
    );
    box-shadow: inset 0 0 3cqi rgb(0 0 0 / 60%);
    animation: 2200ms cubic-bezier(0.6, 0, 0.3, 1) 400ms both;
  }

  .opening.left {
    left: 0;
    animation-name: open-left;
  }

  .opening.right {
    right: 0;
    animation-name: open-right;
  }

  .drape {
    position: absolute;
    top: 0;
    bottom: 0;
    width: 11cqi;
    background: repeating-linear-gradient(
      90deg,
      var(--curtain-dark) 0,
      var(--curtain) 1.2cqi,
      var(--curtain-light) 2cqi,
      var(--curtain) 2.8cqi,
      var(--curtain-dark) 4cqi
    );
    box-shadow: inset 0 0 3cqi rgb(0 0 0 / 60%);
  }

  .drape.left {
    left: 0;
    border-bottom-right-radius: 60% 18%;
  }

  .drape.right {
    right: 0;
    border-bottom-left-radius: 60% 18%;
  }

  .valance {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 7cqb;
    background:
      radial-gradient(circle at 50% 0, var(--curtain-light) 0 30%, transparent 31%) 0 0 / 6cqi 100%,
      linear-gradient(var(--curtain-dark), var(--curtain));
    border-bottom: 0.4cqb solid var(--neon-gold-face);
    box-shadow: 0 0.6cqb 2cqb rgb(0 0 0 / 60%);
  }

  .bulbs {
    position: absolute;
    left: 12cqi;
    right: 12cqi;
    display: flex;
    justify-content: space-between;
  }

  .bulbs.top {
    top: 8.5cqb;
  }

  .bulbs.bottom {
    bottom: 2cqb;
  }

  .bulbs span {
    width: 1.1cqi;
    aspect-ratio: 1;
    border-radius: 50%;
    background: var(--neon-gold);
    box-shadow: 0 0 1cqi var(--neon-gold-glow), 0 0 0.3cqi #fff;
    animation: chase 900ms steps(1) infinite;
    animation-delay: calc(var(--phase) * 300ms);
  }

  .content {
    position: absolute;
    inset: 11cqb 12cqi 6cqb;
    display: grid;
  }

  @keyframes open-left {
    70% {
      opacity: 1;
    }

    to {
      opacity: 0;
      transform: translateX(-80%);
    }
  }

  @keyframes open-right {
    70% {
      opacity: 1;
    }

    to {
      opacity: 0;
      transform: translateX(80%);
    }
  }

  @keyframes sweep-left {
    from {
      rotate: 22deg;
    }

    to {
      rotate: -18deg;
    }
  }

  @keyframes sweep-right {
    from {
      rotate: -22deg;
    }

    to {
      rotate: 18deg;
    }
  }

  @keyframes chase {
    0% {
      opacity: 1;
    }

    33% {
      opacity: 0.25;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .opening {
      display: none;
    }

    .spotlight,
    .bulbs span {
      animation: none;
    }
  }
</style>
