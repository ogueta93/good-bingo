<script lang="ts">
  import { kitPiece } from '../../adapters/asset-kit';

  interface Props {
    size?: 'small' | 'large';
    spinning?: boolean;
  }

  let { size = 'large', spinning = false }: Props = $props();

  const drum = kitPiece('main_lottery_drum');
  const lights = kitPiece('main_lottery_drum_lights');
  const spin = kitPiece('anim_drum_spin');
</script>

{#if size === 'large' && drum}
  <span class={['drum', 'large', { spinning: spinning && spin }]} aria-hidden="true">
    {#if spin}
      <span class="spin" style:background-image={`url(${spin})`}></span>
    {/if}
    <img class="still" src={drum} alt="" />
    {#if lights}
      <img class="lights" src={lights} alt="" />
    {/if}
    <span class="sign">Bingo</span>
  </span>
{:else if size === 'small' && spin}
  <span class={['drum', 'small', { spinning }]} style:background-image={`url(${spin})`} aria-hidden="true"></span>
{/if}

<style>
  .drum {
    display: inline-grid;
    flex: none;
  }

  .large {
    position: relative;
    width: calc(80 * var(--drum-px, var(--px)));
    height: calc(96 * var(--drum-px, var(--px)));
  }

  .large img {
    grid-area: 1 / 1;
    width: 100%;
    height: 100%;
  }

  .sign {
    position: relative;
    z-index: 1;
    grid-area: 1 / 1;
    place-self: start;
    display: grid;
    place-items: center;
    width: calc(41 * var(--drum-px, var(--px)));
    height: calc(11 * var(--drum-px, var(--px)));
    margin: calc(79 * var(--drum-px, var(--px))) 0 0 calc(20 * var(--drum-px, var(--px)));
    color: var(--gold-300);
    font-family: var(--font-pixel);
    font-size: calc(9 * var(--drum-px, var(--px)));
    font-weight: 700;
    line-height: 1;
    text-shadow: var(--drum-px, var(--px)) var(--drum-px, var(--px)) 0 var(--ink-900);
  }

  .spin {
    display: none;
    grid-area: 1 / 1;
    place-self: center;
    width: calc(96 * var(--drum-px, var(--px)));
    height: calc(96 * var(--drum-px, var(--px)));
    background-size: 500% 100%;
    image-rendering: pixelated;
    animation: spin 0.5s steps(5, jump-none) infinite;
  }

  .large.spinning .spin {
    display: block;
  }

  .large.spinning :is(img, .sign) {
    visibility: hidden;
  }

  .lights {
    animation: blink 1.2s steps(1, end) infinite;
  }

  .small {
    width: calc(32 * var(--px));
    height: calc(32 * var(--px));
    background-size: 500% 100%;
    background-position: 0 0;
    image-rendering: pixelated;
  }

  .spinning {
    animation: spin 0.5s steps(5, jump-none) infinite;
  }

  @keyframes blink {
    50% {
      opacity: 0;
    }
  }

  @keyframes spin {
    to {
      background-position: 100% 0;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .lights,
    .spinning {
      animation: none;
    }

    .large.spinning .spin {
      display: none;
    }

    .large.spinning :is(img, .sign) {
      visibility: visible;
    }
  }
</style>
