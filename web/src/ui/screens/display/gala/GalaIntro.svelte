<script lang="ts">
  import { m } from '../../../../paraglide/messages';
  import Confetti from './Confetti.svelte';
</script>

<section class="intro">
  <h2 class="title">{m.gala_title()}</h2>
  <p class="subtitle">{m.gala_subtitle()}</p>
  <Confetti pieces={40} delayMs={1400} />
</section>

<style>
  .intro {
    position: relative;
    display: grid;
    place-content: center;
    justify-items: center;
    gap: 3cqb;
    text-align: center;
    container-type: size;
  }

  .title {
    margin: 0;
    font-family: var(--font-pixel);
    font-size: clamp(2rem, 9cqi, 9rem);
    line-height: 1;
    color: var(--neon-gold);
    text-shadow:
      0 0 1cqi #fff,
      0 0 3cqi var(--neon-gold-glow),
      0 0 6cqi var(--neon-pink-glow);
    animation: light-up 1200ms steps(6) 1500ms both;
  }

  .subtitle {
    margin: 0;
    font-size: clamp(1rem, 3.2cqi, 3rem);
    color: var(--neon-cyan);
    text-shadow: 0 0 1.5cqi var(--neon-cyan-glow);
    animation: rise 700ms ease-out 2600ms both;
  }

  @keyframes rise {
    from {
      opacity: 0;
      transform: translateY(40%) scale(0.6);
    }
  }

  @keyframes light-up {
    0% {
      opacity: 0;
    }

    40% {
      opacity: 1;
    }

    55% {
      opacity: 0.3;
    }

    70%,
    100% {
      opacity: 1;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .title,
    .subtitle {
      animation: none;
    }
  }
</style>
