<script lang="ts">
  import { m } from '../../../paraglide/messages';
  import type { Figure } from '../../../lib/protocol/Figure';
  import type { SessionView } from '../../../lib/protocol/SessionView';
  import { cardPrizeCents, isPaidPerCard, unique, winnerPrizes, winningCardsByFigure } from '../../../domain/display';
  import NeonFrame from '../../components/NeonFrame.svelte';
  import PixelIcon from '../../components/PixelIcon.svelte';
  import { locale } from '../../i18n/locale.svelte';
  import FittedCards from './FittedCards.svelte';
  import { formatMoney, formatNames } from '../../i18n/format';

  interface Props {
    view: SessionView;
    figure: Figure;
  }

  let { view, figure }: Props = $props();

  const COINS = 28;
  const SPARKS = 12;

  const prizes = $derived(winnerPrizes(view, figure));
  const winnerNames = $derived(unique(prizes.map((prize) => prize.nickname)));
  const perCard = $derived(isPaidPerCard(prizes));
  const cards = $derived(winningCardsByFigure(view).find((entry) => entry.figure === figure)?.cards ?? []);

  const coins = Array.from({ length: COINS }, (_, index) => ({
    x: (index * 37) % 100,
    delay: ((index * 53) % 40) / 10,
    duration: 2.6 + ((index * 29) % 18) / 10,
    size: 2 + ((index * 17) % 3),
  }));
  const sparks = Array.from({ length: SPARKS }, (_, index) => ({ angle: (360 / SPARKS) * index, delay: (index % 3) * 0.25 }));

  const prizeText = $derived.by(() => {
    const first = prizes[0];
    if (!first) return null;
    const amount = (cents: number) => formatMoney(cents, locale.current);
    if (prizes.length === 1) return m.display_prize_single({ amount: amount(first.amountCents) });
    if (!perCard) return m.display_prize_each({ amount: amount(first.amountCents) });
    if (view.public.config.rounding) return null;
    return m.display_prize_per_card({ amount: amount(first.amountCents / first.cards.length) });
  });

  let celebration = $state<HTMLElement>();

  function spareHeight(): number {
    const frame = celebration?.querySelector<HTMLElement>('.announcement');
    if (!celebration || !frame) return 0;
    const margins = parseFloat(getComputedStyle(frame).marginTop) + parseFloat(getComputedStyle(frame).marginBottom);
    return Math.max(0, celebration.clientHeight - frame.offsetHeight - margins);
  }

  const names = (nicknames: readonly string[]) =>
    formatNames(nicknames, locale.current);

  function congratsText(nicknames: readonly string[]): string {
    const values = { names: names(nicknames) };
    if (figure === 'line') {
      return nicknames.length > 1 ? m.display_congrats_line_many(values) : m.display_congrats_line(values);
    }
    return nicknames.length > 1 ? m.display_congrats_bingo_many(values) : m.display_congrats_bingo(values);
  }
</script>

<div class={['celebration', figure]} bind:this={celebration}>
  <div class="dim" aria-hidden="true"></div>
  <div class="rays" aria-hidden="true"></div>
  <div class="flash" aria-hidden="true"></div>
  <div class="rain" aria-hidden="true">
    {#each coins as coin, index (index)}
      <span
        class="coin"
        style:--x="{coin.x}%"
        style:--delay="{coin.delay}s"
        style:--duration="{coin.duration}s"
        style:--size={coin.size}
      >
        <PixelIcon name="coin" />
      </span>
    {/each}
  </div>

  <NeonFrame as="section" tone="gold" fill="dark" class="announcement congrats" aria-label={m.display_congrats_label()}>
    <p class="kicker">{m.display_congrats_title()}</p>
    <p class="headline">
      <span class="burst" aria-hidden="true">
        {#each sparks as spark, index (index)}
          <span class="spark" style:--angle="{spark.angle}deg" style:--delay="{spark.delay}s">
            <PixelIcon name="star" tone={index % 2 === 0 ? 'gold' : 'pink'} />
          </span>
        {/each}
      </span>
      <span class="word">{figure === 'line' ? m.display_win_line() : m.display_win_bingo()}</span>
    </p>
    <p class="subtitle">
      {congratsText(winnerNames)}
      {#if prizeText}<span class="prize">{prizeText}</span>{/if}
    </p>
    {#if cards.length > 0}
      <FittedCards {view} {figure} {cards} tagged {spareHeight} prizes={perCard ? cardPrizeCents(view, figure) : undefined} pricedSingles={perCard && view.public.config.rounding} />
    {/if}
  </NeonFrame>
</div>

<style>
  .celebration {
    position: relative;
    display: grid;
    grid-template: minmax(0, 1fr) / minmax(0, 1fr);
    place-items: center;
    width: 100%;
    height: 100%;
    min-height: 0;
  }

  .dim,
  .rays,
  .flash,
  .rain {
    position: fixed;
    inset: 0;
    pointer-events: none;
  }

  .dim {
    background: rgb(5 3 16 / 88%);
    animation: fade-in 400ms ease-out both;
  }

  .rays {
    inset: -50vmax;
    background: repeating-conic-gradient(
      from 0deg,
      rgb(255 224 102 / 22%) 0 6deg,
      transparent 6deg 18deg,
      rgb(255 79 216 / 16%) 18deg 24deg,
      transparent 24deg 36deg
    );
    mask: radial-gradient(circle, #000 0, #000 18vmax, transparent 60vmax);
    animation:
      fade-in 600ms ease-out both,
      spin 24s linear infinite;
  }

  .bingo .rays {
    animation:
      fade-in 600ms ease-out both,
      spin 12s linear infinite;
  }

  .flash {
    background: radial-gradient(circle, rgb(255 246 214 / 95%), rgb(255 224 102 / 40%) 45%, transparent 75%);
    opacity: 0;
    animation: flash 900ms ease-out 1;
  }

  .coin {
    position: absolute;
    top: 0;
    left: var(--x);
    width: calc(var(--size) * 1.25rem);
    animation: fall var(--duration) linear var(--delay) infinite both;
  }

  .coin :global(.pixel-icon) {
    width: 100%;
    height: auto;
    animation: flip 0.8s steps(4, end) infinite;
  }

  :global(.announcement.congrats) {
    position: relative;
    z-index: 1;
    overflow: visible;
    background: transparent;
    animation: slam 700ms cubic-bezier(0.2, 0.9, 0.25, 1.35) both;
  }

  .burst {
    position: absolute;
    top: 50%;
    left: 50%;
    z-index: -1;
    pointer-events: none;
  }

  .spark {
    position: absolute;
    width: 4rem;
    translate: -50% -50%;
    opacity: 0;
    animation: burst 1.6s ease-out var(--delay) infinite;
  }

  .spark :global(.pixel-icon) {
    width: 100%;
    height: auto;
  }

  p {
    margin: 0;
    overflow-wrap: anywhere;
  }

  .kicker {
    color: var(--neon-pink);
    font-size: clamp(1rem, min(2.6vw, 3.5dvh), 2.75rem);
    letter-spacing: 0.1em;
    text-shadow: 0 0 calc(3 * var(--px)) var(--neon-pink);
    animation: rise 500ms ease-out 250ms both;
  }

  .headline {
    position: relative;
    isolation: isolate;
    padding: calc(1.4rem + 0.05em) calc(1.4rem + 0.4em);
    border: calc(2 * var(--px)) solid var(--neon-gold);
    background:
      radial-gradient(circle, var(--gold-300) 0.3rem, transparent 0.38rem) 0 0 / 1.4rem 1.4rem,
      rgb(10 7 22 / 55%);
    box-shadow:
      0 0 0 calc(2 * var(--px)) var(--ink-900),
      0 0 calc(10 * var(--px)) var(--neon-gold-glow);
    font-size: clamp(2.25rem, min(11vw, 13dvh), 12rem);
    line-height: 1;
    animation: chase 0.6s steps(2, end) infinite;
  }

  .headline::before {
    position: absolute;
    inset: 1.4rem;
    border: var(--px) solid rgb(255 224 102 / 35%);
    background: rgb(10 7 22 / 45%);
    content: '';
  }

  .word {
    position: relative;
    display: inline-block;
    color: var(--gold-300);
    text-shadow:
      0 0 calc(2 * var(--px)) var(--neon-gold),
      0 0 calc(8 * var(--px)) var(--neon-gold),
      calc(3 * var(--px)) calc(3 * var(--px)) 0 var(--neon-pink);
    animation:
      flicker-on 900ms steps(1, end) 300ms both,
      pulse 1.4s ease-in-out 1.2s infinite;
  }

  .prize {
    display: block;
    margin-top: var(--space-1);
    font-size: clamp(1.5rem, min(4.5vw, 6.5dvh), 4.5rem);
    color: var(--gold-300);
    text-shadow: 0 0 calc(3 * var(--px)) var(--neon-gold);
    white-space: nowrap;
  }

  .subtitle {
    color: var(--text-strong);
    text-wrap: balance;
    font-size: clamp(1rem, min(2.4vw, 3.6dvh), 3rem);
    animation: rise 500ms ease-out 700ms both;
  }

  @keyframes fade-in {
    from {
      opacity: 0;
    }
  }

  @keyframes spin {
    to {
      rotate: 1turn;
    }
  }

  @keyframes flash {
    0% {
      opacity: 1;
    }
    100% {
      opacity: 0;
    }
  }

  @keyframes fall {
    from {
      transform: translateY(-15vh);
    }
    to {
      transform: translateY(115vh);
    }
  }

  @keyframes flip {
    50% {
      scale: 0.2 1;
    }
  }

  @keyframes slam {
    from {
      opacity: 0;
      transform: scale(2.4);
    }
    40% {
      opacity: 1;
    }
  }

  @keyframes burst {
    0% {
      opacity: 0;
      transform: rotate(var(--angle)) translateY(0) scale(0.3);
    }
    20% {
      opacity: 1;
    }
    100% {
      opacity: 0;
      transform: rotate(var(--angle)) translateY(-28rem) scale(1.3);
    }
  }

  @keyframes rise {
    from {
      opacity: 0;
      transform: translateY(1.5rem);
    }
  }

  @keyframes chase {
    50% {
      background-position: 0.7rem 0, 0 0;
    }
  }

  @keyframes flicker-on {
    0%,
    20%,
    40% {
      opacity: 0;
    }
    10%,
    30%,
    50%,
    100% {
      opacity: 1;
    }
  }

  @keyframes pulse {
    50% {
      transform: scale(1.06);
      filter: brightness(1.25);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .rays,
    .flash,
    .rain,
    .burst {
      display: none;
    }

    :global(.announcement.congrats),
    .headline,
    .word,
    .kicker,
    .subtitle {
      animation: none;
    }


  }
</style>
