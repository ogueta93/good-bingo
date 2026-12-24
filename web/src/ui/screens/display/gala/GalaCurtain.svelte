<script lang="ts">
  import { GALA_TRANSITION_MS, type GalaTransition } from '../../../../domain/gala';

  interface Props {
    kind: GalaTransition | 'fade';
  }

  let { kind }: Props = $props();
</script>

<div class="curtain {kind}" style:--ms="{GALA_TRANSITION_MS}ms" aria-hidden="true">
  {#if kind === 'curtain'}
    <span class="panel left"></span>
    <span class="panel right"></span>
  {:else if kind === 'iris'}
    <span class="iris"></span>
  {:else if kind === 'marquee'}
    <span class="band"></span>
  {:else if kind === 'drop'}
    <span class="drop"></span>
  {:else}
    <span class="veil"></span>
  {/if}
</div>

<style>
  .curtain {
    --velvet: repeating-linear-gradient(90deg, #3d0313 0, #8d0b2c 1.2cqi, #d0234f 2cqi, #8d0b2c 2.8cqi, #3d0313 4cqi);

    position: absolute;
    inset: 0;
    z-index: 5;
    overflow: hidden;
    pointer-events: none;
    container-type: size;
  }

  .panel {
    position: absolute;
    top: 0;
    bottom: 0;
    width: 51%;
    background: var(--velvet);
    box-shadow: 0 0 4cqi rgb(0 0 0 / 70%);
    animation: var(--ms) ease-in-out both;
  }

  .panel.left {
    left: 0;
    animation-name: close-left;
  }

  .panel.right {
    right: 0;
    animation-name: close-right;
  }

  .iris {
    position: absolute;
    top: 50%;
    left: 50%;
    width: 160cqi;
    aspect-ratio: 1;
    border-radius: 50%;
    translate: -50% -50%;
    box-shadow: 0 0 0 200cqi var(--ink-900);
    animation: iris var(--ms) ease-in-out both;
  }

  .band {
    position: absolute;
    top: 0;
    bottom: 0;
    left: 0;
    width: 140%;
    background:
      radial-gradient(circle, var(--neon-gold) 0 0.5cqi, transparent 0.6cqi) 0 0 / 3cqi 3cqi,
      linear-gradient(90deg, transparent, var(--neon-violet-deep) 15%, var(--neon-pink-deep) 50%, var(--neon-violet-deep) 85%, transparent);
    animation: sweep var(--ms) ease-in-out both;
  }

  .drop {
    position: absolute;
    inset: 0;
    background: var(--velvet);
    box-shadow: 0 1cqb 4cqi rgb(0 0 0 / 70%);
    border-bottom: 0.6cqb solid var(--neon-gold-face);
    animation: drop var(--ms) cubic-bezier(0.5, 0, 0.3, 1) both;
  }

  .veil {
    position: absolute;
    inset: 0;
    background: var(--ink-900);
    animation: veil var(--ms) ease-in-out both;
  }

  @keyframes close-left {
    0%,
    100% {
      transform: translateX(-100%);
    }

    40%,
    60% {
      transform: translateX(0);
    }
  }

  @keyframes close-right {
    0%,
    100% {
      transform: translateX(100%);
    }

    40%,
    60% {
      transform: translateX(0);
    }
  }

  @keyframes iris {
    0%,
    100% {
      width: 160cqi;
    }

    45%,
    55% {
      width: 0;
    }
  }

  @keyframes sweep {
    from {
      transform: translateX(-100%);
    }

    to {
      transform: translateX(100%);
    }
  }

  @keyframes drop {
    0%,
    100% {
      transform: translateY(-102%);
    }

    42%,
    58% {
      transform: translateY(0);
    }
  }

  @keyframes veil {
    0%,
    100% {
      opacity: 0;
    }

    50% {
      opacity: 1;
    }
  }
</style>
