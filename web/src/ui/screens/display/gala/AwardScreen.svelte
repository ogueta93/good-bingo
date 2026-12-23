<script lang="ts">
  import { onMount } from 'svelte';
  import type { AwardView } from '../../../../lib/protocol/AwardView';
  import { GALA_REVEAL_MS, namedWinners, type GalaCue } from '../../../../domain/gala';
  import { m } from '../../../../paraglide/messages';
  import { locale } from '../../../i18n/locale.svelte';
  import { awardFigure, awardText, awardTitle } from './award-texts';
  import CardGrid from '../../../components/CardGrid.svelte';
  import Confetti from './Confetti.svelte';

  interface Props {
    award: AwardView;
    nicknameOf: (player: number) => string;
    oncue?: (cue: GalaCue) => void;
  }

  let { award, nicknameOf, oncue }: Props = $props();

  let revealed = $state(false);
  const winners = $derived(namedWinners(award.winners));

  onMount(() => {
    oncue?.('suspense');
    const timer = setTimeout(() => {
      revealed = true;
      oncue?.('reveal');
    }, GALA_REVEAL_MS);
    return () => clearTimeout(timer);
  });
</script>

<section class="award">
  <header>
    <h2 class="title">{awardTitle(award)}</h2>
    <p class="text">{awardText(award)}</p>
  </header>

  <div class={['reveal', { 'with-card': award.card }]}>
    {#if revealed}
      <div class="spot" aria-hidden="true"></div>
      <div class="winners">
        <ul class="names" style:--rows={winners.named.length}>
          {#each winners.named as player (player)}
            <li>{nicknameOf(player)}</li>
          {/each}
        </ul>
        {#if winners.more > 0}
          <p class="more">{m.gala_more_winners({ count: winners.more })}</p>
        {/if}
        <p class="figure">{awardFigure(award, locale.current)}</p>
      </div>
      {#if award.card}
        <div class="card">
          <CardGrid layout={award.card.layout} label={awardFigure(award, locale.current)} />
        </div>
      {/if}
    {:else}
      <p class="suspense">{m.gala_and_the_winner()}</p>
    {/if}
  </div>

  {#if revealed}
    <Confetti />
  {/if}
</section>

<style>
  .award {
    position: relative;
    display: grid;
    grid-template-rows: auto minmax(0, 1fr);
    gap: 2cqb;
    min-width: 0;
    min-height: 0;
    text-align: center;
    container-type: size;
  }

  header {
    display: grid;
    justify-items: center;
    gap: 1.5cqb;
    animation: drop 700ms cubic-bezier(0.3, 1.4, 0.5, 1) both;
  }

  .title {
    margin: 0;
    font-family: var(--font-pixel);
    font-size: clamp(1.75rem, 7cqi, 7rem);
    line-height: 1;
    color: var(--neon-gold);
    text-shadow:
      0 0 0.8cqi #fff,
      0 0 2.5cqi var(--neon-gold-glow),
      0 0 5cqi var(--neon-pink-glow);
  }

  .text {
    max-width: 80cqi;
    margin: 0;
    font-size: clamp(1rem, 2.6cqi, 2.6rem);
    line-height: 1.25;
    color: var(--text-strong);
  }

  .reveal {
    position: relative;
    display: grid;
    place-content: center;
    justify-items: center;
    gap: 1.5cqb;
    min-width: 0;
  }

  .suspense {
    margin: 0;
    font-size: clamp(1.25rem, 4cqi, 4rem);
    color: var(--neon-cyan);
    text-shadow: 0 0 1.5cqi var(--neon-cyan-glow);
    animation: pulse 650ms ease-in-out infinite alternate;
  }

  .spot {
    position: absolute;
    inset: -20% 10%;
    background: radial-gradient(ellipse at 50% 55%, rgb(255 244 200 / 35%), transparent 65%);
    animation: flash 500ms ease-out both;
  }

  .names {
    position: relative;
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0 4cqi;
    max-width: 100%;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .names li {
    max-width: 70cqi;
    overflow: hidden;
    font-family: var(--font-pixel);
    font-size: min(8cqi, calc(30cqb / var(--rows)), 8rem);
    line-height: 1.1;
    color: #fff;
    white-space: nowrap;
    text-overflow: ellipsis;
    text-shadow:
      0 0 1cqi var(--neon-pink),
      0 0 4cqi var(--neon-pink-glow);
    animation: burst 600ms cubic-bezier(0.3, 1.6, 0.5, 1) both;
  }

  .winners {
    position: relative;
    display: grid;
    justify-items: center;
    gap: 1.5cqb;
    min-width: 0;
  }

  .reveal.with-card {
    grid-auto-flow: column;
    align-items: center;
    gap: 4cqi;
  }

  .reveal.with-card .names li {
    max-width: 42cqi;
    font-size: min(4cqi, calc(24cqb / var(--rows)), 5rem);
  }

  .card {
    position: relative;
    width: min(42cqi, 150cqb);
    font-size: min(3cqi, 9.8cqb);
    filter: drop-shadow(0 0 2cqi var(--neon-pink-glow));
    animation: burst 600ms cubic-bezier(0.3, 1.6, 0.5, 1) 150ms both;
  }

  .more {
    position: relative;
    margin: 0;
    font-size: clamp(1rem, 2.6cqi, 2.6rem);
    color: var(--text-strong);
  }

  .figure {
    position: relative;
    margin: 0;
    padding: 0.6cqb 2.5cqi;
    border: 0.3cqb solid var(--neon-gold-face);
    border-radius: 999px;
    font-size: clamp(1.1rem, 3.2cqi, 3.2rem);
    color: var(--neon-gold);
    background: rgb(0 0 0 / 45%);
    box-shadow: 0 0 2cqi var(--neon-gold-glow);
    animation: burst 600ms cubic-bezier(0.3, 1.6, 0.5, 1) 250ms both;
  }

  @keyframes drop {
    from {
      opacity: 0;
      transform: translateY(-30%) scale(0.8);
    }
  }

  @keyframes pulse {
    to {
      opacity: 0.45;
      transform: scale(0.96);
    }
  }

  @keyframes flash {
    from {
      opacity: 0;
      transform: scale(0.4);
    }
  }

  @keyframes burst {
    from {
      opacity: 0;
      transform: scale(0.2);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    header,
    .suspense,
    .spot,
    .names li,
    .figure {
      animation: none;
    }
  }
</style>
