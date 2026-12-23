<script lang="ts">
  interface Props {
    pieces?: number;
    delayMs?: number;
  }

  let { pieces = 60, delayMs = 0 }: Props = $props();

  const COLOURS = ['var(--neon-pink)', 'var(--neon-cyan)', 'var(--neon-gold)', 'var(--neon-green)', 'var(--neon-violet)'];

  const confetti = $derived(
    Array.from({ length: pieces }, (_, index) => ({
      left: (index * 53) % 100,
      colour: COLOURS[index % COLOURS.length],
      drift: ((index * 23) % 15) - 7,
      spin: 180 + ((index * 97) % 540),
      delay: delayMs + ((index * 61) % 1600),
      duration: 1800 + ((index * 37) % 1200),
    })),
  );
</script>

<div class="confetti" aria-hidden="true">
  {#each confetti as piece, index (index)}
    <span
      style:left="{piece.left}%"
      style:background={piece.colour}
      style:--drift="{piece.drift}cqi"
      style:--spin="{piece.spin}deg"
      style:--delay="{piece.delay}ms"
      style:--duration="{piece.duration}ms"
    ></span>
  {/each}
</div>

<style>
  .confetti {
    position: absolute;
    inset: 0;
    overflow: hidden;
    pointer-events: none;
    container-type: size;
  }

  span {
    position: absolute;
    top: -4%;
    width: max(4px, round(down, 0.7cqi, 1px));
    height: max(7px, round(down, 1.3cqi, 1px));
    opacity: 0;
    animation: fall var(--duration) linear var(--delay) both;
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
    span {
      display: none;
    }
  }
</style>
