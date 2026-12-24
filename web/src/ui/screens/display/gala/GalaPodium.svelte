<script lang="ts">
  import { onMount } from 'svelte';
  import type { PodiumPlaceView } from '../../../../lib/protocol/PodiumPlaceView';
  import { GALA_REVEAL_MS, PODIUM_REVEALS_MS, type GalaCue } from '../../../../domain/gala';
  import { m } from '../../../../paraglide/messages';
  import PixelSprite from '../../../components/PixelSprite.svelte';
  import { formatMoney } from '../../../i18n/format';
  import { locale } from '../../../i18n/locale.svelte';
  import { JACKPOT_COIN } from '../scenes/grandpa-art';
  import { SCENE_PALETTE } from '../scenes/scene-palette';
  import Confetti from './Confetti.svelte';

  interface Props {
    podium: readonly PodiumPlaceView[];
    nicknameOf: (player: number) => string;
    oncue?: (cue: GalaCue) => void;
  }

  let { podium, nicknameOf, oncue }: Props = $props();

  const PLACE_LABELS = [m.gala_place_1, m.gala_place_2, m.gala_place_3];
  /** Second on the left, first in the middle, third on the right. */
  const LAYOUT = [1, 0, 2];
  const COINS = Array.from({ length: 24 }, (_, index) => ({
    left: 6 + ((index * 37) % 88),
    delay: (index * 293) % 2200,
  }));

  let revealed = $state(0);
  const champion = $derived(revealed > 0 && revealed === podium.length);

  onMount(() => {
    const timers = PODIUM_REVEALS_MS.slice(0, podium.length).flatMap((at, order) => {
      const last = order === podium.length - 1;
      return [
        ...(last ? [setTimeout(() => oncue?.('suspense'), at - GALA_REVEAL_MS)] : []),
        setTimeout(() => {
          revealed = order + 1;
          oncue?.(last ? 'champion' : 'reveal');
        }, at),
      ];
    });
    return () => timers.forEach(clearTimeout);
  });

  function isRevealed(place: number): boolean {
    return podium.length - place <= revealed;
  }
</script>

<section class="podium">
  <h2 class="title">{m.gala_podium_title()}</h2>
  {#if podium.length === 0}
    <p class="empty">{m.gala_no_podium()}</p>
  {:else}
    <ol class="places">
      {#each LAYOUT.filter((place) => place < podium.length) as place (place)}
        {@const entry = podium[place]!}
        <li class="place place-{place + 1}" class:revealed={isRevealed(place)}>
          <div class="who">
            {#if isRevealed(place)}
              <span class="name">{nicknameOf(entry.player)}</span>
              <span class="won">{formatMoney(entry.wonCents, locale.current)}</span>
            {/if}
          </div>
          <div class="pedestal"><span>{PLACE_LABELS[place]!()}</span></div>
        </li>
      {/each}
    </ol>
  {/if}
  {#if champion}
    <div class="coins" aria-hidden="true">
      {#each COINS as coin, index (index)}
        <span class="coin" style:left="{coin.left}%" style:--delay="{coin.delay}ms">
          <PixelSprite frames={JACKPOT_COIN} palette={SCENE_PALETTE} />
        </span>
      {/each}
    </div>
    <Confetti pieces={90} />
    <p class="thanks">{m.gala_thanks()}</p>
  {/if}
</section>

<style>
  .podium {
    position: relative;
    display: grid;
    grid-template-rows: auto minmax(0, 1fr) auto;
    justify-items: center;
    gap: 2cqb;
    min-height: 0;
    text-align: center;
    container-type: size;
  }

  .title {
    margin: 0;
    font-family: var(--font-pixel);
    font-size: clamp(1.75rem, 6cqi, 6rem);
    color: var(--neon-gold);
    text-shadow:
      0 0 0.8cqi #fff,
      0 0 3cqi var(--neon-gold-glow);
  }

  .empty {
    align-self: center;
    font-size: clamp(1.25rem, 3.5cqi, 3.5rem);
    color: var(--text-strong);
  }

  .places {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    align-items: end;
    gap: 2cqi;
    width: 100%;
    min-height: 0;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .place {
    display: grid;
    grid-template-rows: auto auto;
    min-width: 0;
  }

  .who {
    display: grid;
    align-content: end;
    gap: 0.5cqb;
    min-height: 14cqb;
    padding-bottom: 1cqb;
  }

  .name {
    overflow: hidden;
    font-family: var(--font-pixel);
    font-size: clamp(1.25rem, 3.6cqi, 4rem);
    line-height: 1.1;
    color: #fff;
    white-space: nowrap;
    text-overflow: ellipsis;
    text-shadow: 0 0 2cqi var(--neon-pink-glow);
    animation: burst 600ms cubic-bezier(0.3, 1.6, 0.5, 1) both;
  }

  .won {
    font-size: clamp(1rem, 2.6cqi, 2.8rem);
    color: var(--neon-gold);
    animation: burst 600ms cubic-bezier(0.3, 1.6, 0.5, 1) 200ms both;
  }

  .pedestal {
    display: grid;
    place-items: start center;
    padding-top: 2cqb;
    border: 0.4cqb solid var(--tone);
    border-bottom: 0;
    background: linear-gradient(var(--tone-deep), var(--ink-900));
    box-shadow: 0 0 3cqi var(--tone-glow);
    font-family: var(--font-pixel);
    font-size: clamp(1.5rem, 5cqi, 5.5rem);
    color: var(--tone);
    opacity: 0.35;
    transition: opacity 400ms;
  }

  .place.revealed .pedestal {
    opacity: 1;
  }

  .place-1 {
    --tone: var(--neon-gold);
    --tone-deep: var(--neon-gold-deep);
    --tone-glow: var(--neon-gold-glow);
  }

  .place-1 .pedestal {
    height: 34cqb;
  }

  .place-2 {
    --tone: var(--neon-cyan);
    --tone-deep: var(--neon-cyan-deep);
    --tone-glow: var(--neon-cyan-glow);
  }

  .place-2 .pedestal {
    height: 24cqb;
  }

  .place-3 {
    --tone: var(--neon-pink);
    --tone-deep: var(--neon-pink-deep);
    --tone-glow: var(--neon-pink-glow);
  }

  .place-3 .pedestal {
    height: 16cqb;
  }

  .thanks {
    margin: 0;
    font-size: clamp(1.1rem, 3cqi, 3rem);
    color: var(--neon-cyan);
    text-shadow: 0 0 1.5cqi var(--neon-cyan-glow);
    animation: burst 700ms ease-out 1200ms both;
  }

  .coins {
    position: absolute;
    inset: 0;
    overflow: hidden;
    pointer-events: none;
  }

  .coin {
    --sprite-px: max(3px, round(down, 0.8cqi, 1px));

    position: absolute;
    top: -8%;
    animation: coin-fall 2200ms cubic-bezier(0.4, 0, 1, 1) var(--delay) infinite;
  }

  @keyframes burst {
    from {
      opacity: 0;
      transform: scale(0.2);
    }
  }

  @keyframes coin-fall {
    from {
      transform: translateY(0) rotate(0);
    }

    to {
      transform: translateY(115cqb) rotate(540deg);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .name,
    .won,
    .thanks {
      animation: none;
    }

    .coins {
      display: none;
    }
  }
</style>
