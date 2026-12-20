<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { CardStyle } from '../../lib/protocol/CardStyle';
  import CardSprite from './CardSprite.svelte';

  interface Props {
    cardStyle: CardStyle;
    compact?: boolean;
    corner?: Snippet;
    children: Snippet;
  }

  let { cardStyle, compact = false, corner, children }: Props = $props();

  const ACROSS = 16;
  const DOWN = 7;
  const bulbs = [
    ...Array.from({ length: ACROSS }, (_, index) => ({ x: (index + 0.5) / ACROSS, y: 0, step: index })),
    ...Array.from({ length: DOWN }, (_, index) => ({ x: 1, y: (index + 0.5) / DOWN, step: ACROSS + index })),
    ...Array.from({ length: ACROSS }, (_, index) => ({ x: 1 - (index + 0.5) / ACROSS, y: 1, step: ACROSS + DOWN + index })),
    ...Array.from({ length: DOWN }, (_, index) => ({ x: 0, y: 1 - (index + 0.5) / DOWN, step: 2 * ACROSS + DOWN + index })),
  ];
</script>

<div class="card-frame" data-card-style={cardStyle}>
  <div class={['frame', `style-${cardStyle}`, { compact }]}>
    <div class="art" aria-hidden="true">
      {#if cardStyle === 'neonSign'}
        <i class="clip"></i><i class="clip"></i><i class="clip"></i><i class="clip"></i>
        <div class="head">
          <span class="sign">Bingo</span><span class="icon glow"><CardSprite name="star" outline /></span>
        </div>
      {:else if cardStyle === 'marquee'}
        {#each bulbs as bulb (bulb.step)}
          <i class="bulb" style:--x={bulb.x} style:--y={bulb.y} style:--step={bulb.step}></i>
        {/each}
        <div class="head plate">
          <span class="icon"><CardSprite name="star" /></span>BINGO<span class="icon"><CardSprite name="star" /></span>
        </div>
      {:else if cardStyle === 'slotMachine'}
        <i class="screw"></i><i class="screw"></i><i class="screw"></i><i class="screw"></i>
        <div class="head reels">
          {#each ['seven', 'cherry', 'bell'] as const as reel (reel)}
            <span class="reel"><CardSprite name={reel} /></span>
          {/each}
        </div>
        <div class="foot plate">★ JACKPOT ★</div>
      {:else if cardStyle === 'arcade'}
        <div class="head score">
          <span>1UP <b>00420</b></span><span class="title">BINGO</span><span>HI <b>99990</b></span>
        </div>
        <div class="foot start"><i class="button red"></i><span class="blink">PUSH START</span><i class="button cyan"></i></div>
      {:else if cardStyle === 'deckOfCards'}
        <span class="index top">B<span class="icon"><CardSprite name="heart" /></span></span>
        <span class="index bottom">B<span class="icon"><CardSprite name="spade" /></span></span>
        <i class="pip left"></i><i class="pip right"></i>
        <div class="head title">
          <span class="icon"><CardSprite name="spade" /></span>BINGO<span class="icon"><CardSprite name="diamond" /></span>
        </div>
      {:else if cardStyle === 'vipTicket'}
        <div class="head stub">
          <span class="icon"><CardSprite name="chip" /></span><span class="vip">VIP</span><span class="admit">ADMIT ONE</span><span
            class="icon"><CardSprite name="chip" /></span>
        </div>
        <div class="foot barcode"></div>
      {:else if cardStyle === 'synthwave'}
        <div class="sky"><i class="sun"></i><i class="mountains"></i></div>
        <div class="floor"></div>
      {:else if cardStyle === 'luckyTable'}
        <div class="head table">
          <span class="icon"><CardSprite name="dice" /></span><span class="icon"><CardSprite name="chip" /></span>BINGO<span
            class="icon"><CardSprite name="clover" /></span><span class="icon"><CardSprite name="horseshoe" /></span>
        </div>
      {:else if cardStyle === 'vipJewel'}
        <i class="corner"></i><i class="corner"></i><i class="corner"></i><i class="corner"></i>
        <div class="head rays"><span class="icon large"><CardSprite name="crown" /></span></div>
        <div class="foot gems">
          <span class="icon"><CardSprite name="gem" /></span><span class="icon"><CardSprite name="diamond" /></span><span
            class="icon"><CardSprite name="gem" /></span>
        </div>
      {:else if cardStyle === 'roulette'}
        <div class="head wheel-row">
          <span class="icon"><CardSprite name="wheel" /></span><span class="title">BINGO</span><span class="icon"
            ><CardSprite name="wheel" /></span>
        </div>
        <div class="foot plate">NO MORE BETS</div>
      {:else if cardStyle === 'jukebox'}
        <i class="arch"></i>
        <div class="head tubes">
          <span class="icon"><CardSprite name="note" /></span><span class="title">BINGO</span><span class="icon"
            ><CardSprite name="record" /></span>
        </div>
        <div class="foot grill"></div>
      {:else if cardStyle === 'cabaret'}
        <i class="curtain"></i><i class="curtain"></i><i class="valance"></i>
        <div class="head spot">
          <span class="icon"><CardSprite name="tophat" /></span><span class="title">SHOWTIME</span><span class="icon"
            ><CardSprite name="tophat" /></span>
        </div>
      {/if}
    </div>
    {@render children()}
    {#if corner}
      <div class="corner">{@render corner()}</div>
    {/if}
  </div>
</div>

<style>
  .card-frame {
    container-type: inline-size;
    min-width: 0;
  }

  .frame {
    --card-grid-bg: var(--sand-200);
    --card-cell-bg: var(--ink-000);
    --card-empty-bg: transparent;
    --card-cell-ring: transparent;
    --card-filler-filter: none;
    position: relative;
    padding: 13cqi 4.5cqi 7cqi;
    font-family: var(--font-pixel);
    font-weight: 700;
    line-height: 1;
    isolation: isolate;
  }

  .frame.compact {
    padding: 3cqi;
  }

  .frame.compact .art > :is(.head, .foot, .index, .pip, .sky, .floor, .arch, .curtain, .valance, .corner),
  .frame.compact .art::after {
    display: none;
  }

  .frame.compact.style-jukebox {
    border-radius: 5cqi 5cqi 2cqi 2cqi;
  }

  .corner {
    position: absolute;
    inset: 1.5cqi 2cqi auto auto;
    z-index: 1;
    display: flex;
    align-items: center;
    gap: var(--space-1);
    height: 10.5cqi;
    font-family: var(--font-body);
    font-weight: normal;
    line-height: normal;
  }

  .art {
    position: absolute;
    inset: 0;
    overflow: hidden;
    pointer-events: none;
  }

  .art > * {
    position: absolute;
  }

  .head {
    display: flex;
    inset: 3cqi 4.5cqi auto;
    height: 8.5cqi;
    align-items: center;
    justify-content: center;
    gap: 1.5cqi;
    white-space: nowrap;
  }

  .foot {
    display: flex;
    inset: auto 4.5cqi 1.5cqi;
    height: 4.5cqi;
    align-items: center;
    justify-content: center;
    gap: 2cqi;
    font-size: 2.6cqi;
    white-space: nowrap;
  }

  .icon {
    display: block;
    flex: none;
    width: 4.5cqi;
    height: 4.5cqi;
  }

  .icon.large {
    width: 7cqi;
    height: 7cqi;
  }

  .art > i {
    display: block;
  }

  /* Neon sign */
  .style-neonSign {
    --card-grid-bg: transparent;
    --card-cell-ring: var(--neon-violet);
    --card-filler-filter: drop-shadow(0 0 0.4cqi currentColor) drop-shadow(0 0 1.2cqi currentColor);
    background-color: #1d1230;
    background-image:
      linear-gradient(#120a1f 0.5cqi, transparent 0.5cqi),
      linear-gradient(90deg, #120a1f 0.5cqi, transparent 0.5cqi);
    background-size:
      6cqi 3cqi,
      6cqi 6cqi;
    box-shadow:
      inset 0 0 0 0.8cqi var(--neon-pink),
      inset 0 0 3cqi var(--neon-pink),
      0 0 4cqi var(--neon-pink-glow);
  }

  .style-neonSign .art::before {
    position: absolute;
    inset: 2.2cqi;
    box-shadow:
      inset 0 0 0 0.5cqi var(--neon-cyan),
      0 0 2cqi var(--neon-cyan),
      inset 0 0 2cqi var(--neon-cyan-glow);
    content: '';
  }

  .style-neonSign .clip {
    width: 2.6cqi;
    height: 1cqi;
    background: var(--neon-steel);
  }

  .style-neonSign .clip:nth-child(1) { top: 0; left: 25%; }
  .style-neonSign .clip:nth-child(2) { top: 0; right: 25%; }
  .style-neonSign .clip:nth-child(3) { bottom: 0; left: 25%; }
  .style-neonSign .clip:nth-child(4) { bottom: 0; right: 25%; }

  .style-neonSign .sign {
    color: var(--ink-000);
    font-size: 7cqi;
    font-style: italic;
    text-shadow:
      0 0 0.8cqi var(--ink-000),
      0 0 2cqi var(--neon-pink),
      0 0 4cqi var(--neon-pink);
  }

  .style-neonSign .glow {
    color: var(--gold-300);
    filter: drop-shadow(0 0 1cqi var(--gold-500));
  }

  /* Marquee */
  .style-marquee {
    --card-grid-bg: var(--gold-500);
    --card-empty-bg: #3a0410;
    background: var(--red-700);
    box-shadow:
      inset 0 0 0 1cqi #5a0614,
      inset 0 0 0 1.5cqi var(--gold-500),
      0 0 4cqi var(--neon-red-glow);
  }

  .style-marquee .bulb {
    top: calc(1.9cqi + var(--y) * (100% - 3.8cqi));
    left: calc(1.9cqi + var(--x) * (100% - 3.8cqi));
    width: 1.8cqi;
    height: 1.8cqi;
    translate: -50% -50%;
    background: var(--gold-300);
    box-shadow:
      0 0 0 0.4cqi #5a0614,
      0 0 1.6cqi var(--gold-500);
    animation: chase 0.9s steps(1) infinite;
    animation-delay: calc(var(--step) * -0.3s);
  }

  @keyframes chase {
    50% {
      background: #fff6d6;
      box-shadow:
        0 0 0 0.4cqi #5a0614,
        0 0 0.6cqi var(--ink-000);
    }
  }

  .style-marquee .plate {
    background: #3a0410;
    box-shadow:
      inset 0 0 0 0.5cqi var(--gold-500),
      inset 0 0 0 1cqi #3a0410,
      inset 0 0 0 1.4cqi var(--gold-300);
    color: var(--gold-300);
    font-size: 5.5cqi;
    letter-spacing: 0.25em;
    text-shadow:
      0.5cqi 0.5cqi 0 #5a0614,
      0 0 2cqi var(--gold-500);
  }

  /* Slot machine */
  .style-slotMachine {
    --card-grid-bg: #171a33;
    --card-empty-bg: linear-gradient(#b9bfdc, var(--ink-000) 30% 70%, #b9bfdc);
    background: linear-gradient(#e9ecf8 0 8%, #9aa3c9 8% 30%, #c8cee6 30% 55%, #6e78a6 55% 80%, #3d4470 80%);
    box-shadow:
      inset 0 0 0 0.5cqi #171a33,
      inset 0 0 0 1cqi var(--ink-000),
      inset 0 0 0 1.5cqi #6e78a6,
      0 0 4cqi var(--neon-cyan-glow);
  }

  .style-slotMachine .screw {
    width: 2cqi;
    height: 2cqi;
    background: #dfe3f3;
    box-shadow:
      0 0 0 0.5cqi #171a33,
      inset 0.5cqi 0.5cqi 0 var(--ink-000),
      inset -0.5cqi -0.5cqi 0 #6e78a6;
  }

  .style-slotMachine .screw:nth-child(1) { top: 1.6cqi; left: 1.6cqi; }
  .style-slotMachine .screw:nth-child(2) { top: 1.6cqi; right: 1.6cqi; }
  .style-slotMachine .screw:nth-child(3) { bottom: 1.6cqi; left: 1.6cqi; }
  .style-slotMachine .screw:nth-child(4) { bottom: 1.6cqi; right: 1.6cqi; }

  .style-slotMachine .reels {
    background: #171a33;
    box-shadow:
      inset 0 0 0 0.5cqi var(--neon-pink),
      0 0 2cqi var(--neon-pink-glow);
  }

  .style-slotMachine .reel {
    width: 6.5cqi;
    height: 6.5cqi;
    padding: 1cqi;
    background: linear-gradient(#9aa3c9, var(--ink-000) 30% 70%, #9aa3c9);
    box-shadow: inset 0 0 0 0.4cqi #171a33;
  }

  .style-slotMachine .plate {
    background: #171a33;
    box-shadow: inset 0 0 0 0.4cqi var(--gold-500);
    color: var(--gold-300);
    letter-spacing: 0.2em;
    text-shadow: 0 0 1.5cqi var(--gold-500);
  }

  /* Arcade */
  .style-arcade {
    --card-grid-bg: var(--ink-900);
    --card-empty-bg: var(--neon-violet-deep);
    background: var(--neon-violet-face);
    box-shadow:
      inset 0 0 0 0.7cqi var(--neon-violet-deep),
      inset 0 0 0 1.4cqi var(--neon-cyan),
      inset 0 0 0 2.1cqi var(--neon-violet-deep),
      0 0 4cqi var(--neon-violet-glow);
  }

  .style-arcade .art::after {
    position: absolute;
    inset: 0;
    background: repeating-linear-gradient(transparent 0 0.5cqi, rgb(0 0 0 / 14%) 0.5cqi 1cqi);
    content: '';
  }

  .style-arcade .score {
    justify-content: space-between;
    padding: 0 2cqi;
    background: var(--ink-900);
    color: var(--neon-cyan);
    font-size: 2.6cqi;
    font-weight: 400;
  }

  .style-arcade .score b {
    color: var(--ink-000);
  }

  .style-arcade .score .title {
    color: var(--neon-pink);
    font-size: 5cqi;
    font-weight: 700;
    text-shadow: 0 0 1.5cqi var(--neon-pink);
  }

  .style-arcade .start {
    color: var(--gold-300);
  }

  .style-arcade .button {
    width: 4cqi;
    height: 4cqi;
    clip-path: polygon(25% 0, 75% 0, 100% 25%, 100% 75%, 75% 100%, 25% 100%, 0 75%, 0 25%);
  }

  .style-arcade .button.red { background: var(--red-500); }
  .style-arcade .button.cyan { background: var(--neon-cyan); }

  .style-arcade .blink {
    animation: blink 1s steps(1) infinite;
  }

  @keyframes blink {
    50% {
      color: transparent;
    }
  }

  /* Deck of cards */
  .style-deckOfCards {
    --card-grid-bg: var(--gold-500);
    --card-cell-bg: #fffaf0;
    --card-empty-bg: #fbf3df;
    --sprite-pink: #ff3b5c;
    --sprite-pink-deep: var(--red-700);
    background: #fbf3df;
    box-shadow:
      inset 0 0 0 0.7cqi #6b1020,
      inset 0 0 0 1.4cqi #fbf3df,
      inset 0 0 0 1.9cqi var(--gold-500),
      inset 0 0 0 2.4cqi #fbf3df,
      inset 0 0 0 2.9cqi var(--gold-500),
      0 0 4cqi var(--neon-red-glow);
  }

  .style-deckOfCards .index {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.5cqi;
    padding: 0.5cqi;
    background: #fbf3df;
    color: var(--red-700);
    font-size: 3cqi;
  }

  .style-deckOfCards .index .icon {
    width: 3cqi;
    height: 3cqi;
  }

  .style-deckOfCards .index.top { top: 1cqi; left: 1cqi; }
  .style-deckOfCards .index.bottom { right: 1cqi; bottom: 1cqi; color: var(--ink-800); rotate: 180deg; }

  .style-deckOfCards .pip {
    top: 50%;
    width: 3cqi;
    height: 3cqi;
    background: var(--gold-500);
    clip-path: polygon(50% 0, 100% 50%, 50% 100%, 0 50%);
    translate: 0 -50%;
  }

  .style-deckOfCards .pip.left { left: 1.2cqi; }
  .style-deckOfCards .pip.right { right: 1.2cqi; }

  .style-deckOfCards .title {
    color: var(--red-700);
    font-size: 5.5cqi;
    letter-spacing: 0.2em;
  }

  /* VIP ticket */
  .style-vipTicket {
    --card-grid-bg: var(--neon-pink-deep);
    --card-empty-bg: var(--neon-pink-deep);
    --perforation: radial-gradient(circle 1.3cqi, transparent 98%, #000);
    background: var(--neon-pink-face);
    box-shadow: inset 0 0 0 1cqi var(--neon-pink-deep);
    mask:
      var(--perforation) left center / 2.6cqi 4.5cqi repeat-y,
      var(--perforation) right center / 2.6cqi 4.5cqi repeat-y,
      linear-gradient(#000, #000) center / calc(100% - 5.2cqi) 100% no-repeat;
  }

  .style-vipTicket .art::after {
    position: absolute;
    inset: 12cqi 4.5cqi auto;
    border-top: 0.6cqi dashed var(--neon-pink-deep);
    content: '';
  }

  .style-vipTicket .stub {
    gap: 2cqi;
    color: var(--ink-000);
  }

  .style-vipTicket .vip {
    color: var(--gold-300);
    font-size: 6.5cqi;
    letter-spacing: 0.15em;
    text-shadow: 0.6cqi 0.6cqi 0 var(--neon-pink-deep);
  }

  .style-vipTicket .admit {
    font-size: 2.8cqi;
    letter-spacing: 0.2em;
  }

  .style-vipTicket .barcode {
    left: 30%;
    right: 30%;
    background: repeating-linear-gradient(
      90deg,
      var(--neon-pink-deep) 0 0.5cqi,
      transparent 0.5cqi 1cqi,
      var(--neon-pink-deep) 1cqi 2cqi,
      transparent 2cqi 2.5cqi
    );
  }

  /* Synthwave sunset */
  .style-synthwave {
    --card-grid-bg: var(--ink-900);
    --card-empty-bg: linear-gradient(#2a0a4a, var(--neon-pink-deep));
    background: linear-gradient(#2a0a4a, #5a1470 60%, var(--neon-pink-face));
    box-shadow:
      inset 0 0 0 0.7cqi var(--neon-pink),
      inset 0 0 0 1.4cqi var(--ink-900),
      inset 0 0 0 1.9cqi var(--neon-cyan),
      0 0 4cqi var(--neon-pink-glow);
  }

  .style-synthwave .sky {
    inset: 1.9cqi 1.9cqi auto;
    height: 11.1cqi;
    overflow: hidden;
  }

  .style-synthwave .sun {
    position: absolute;
    bottom: -8cqi;
    left: 50%;
    width: 20cqi;
    height: 20cqi;
    border-radius: 50%;
    background: linear-gradient(var(--gold-300), var(--neon-pink) 70%);
    box-shadow: 0 0 4cqi var(--neon-pink);
    mask: repeating-linear-gradient(#000 0 2cqi, transparent 2cqi 2.8cqi);
    translate: -50% 0;
  }

  .style-synthwave .mountains {
    position: absolute;
    inset: auto 0 0;
    height: 4.5cqi;
    background: var(--ink-900);
    clip-path: polygon(0 100%, 0 60%, 10% 20%, 20% 70%, 30% 30%, 38% 80%, 62% 80%, 70% 10%, 82% 60%, 90% 30%, 100% 70%, 100% 100%);
  }

  .style-synthwave .floor {
    inset: auto 1.9cqi 1.9cqi;
    height: 4.6cqi;
    background:
      linear-gradient(var(--neon-cyan), var(--neon-cyan)) 0 0 / 100% 0.4cqi no-repeat,
      linear-gradient(var(--neon-cyan), var(--neon-cyan)) 0 2cqi / 100% 0.3cqi no-repeat,
      repeating-linear-gradient(90deg, transparent 0 5cqi, var(--neon-cyan) 5cqi 5.4cqi),
      var(--ink-900);
    transform: perspective(12cqi) rotateX(25deg);
    transform-origin: top;
  }

  /* Lucky table */
  .style-luckyTable {
    --card-grid-bg: var(--gold-500);
    --card-empty-bg: #0b4d2c;
    background-color: #0d5a34;
    background-image: radial-gradient(#0f6a3e 0.3cqi, transparent 0.3cqi);
    background-size: 1.2cqi 1.2cqi;
    box-shadow:
      inset 0 0 0 1cqi #4a2a0c,
      inset 0 0 0 1.5cqi var(--gold-500),
      inset 0 0 0 2cqi #4a2a0c,
      0 0 4cqi var(--neon-green-glow);
  }

  .style-luckyTable .table {
    color: var(--gold-300);
    font-size: 5.5cqi;
    letter-spacing: 0.2em;
    text-shadow: 0.5cqi 0.5cqi 0 var(--neon-green-deep);
  }

  /* VIP jewel */
  .style-vipJewel {
    --card-grid-bg: var(--gold-500);
    --card-empty-bg: var(--ink-900);
    --sprite-red: var(--neon-pink);
    --sprite-red-deep: var(--neon-pink-face);
    background: var(--ink-900);
    box-shadow:
      inset 0 0 0 0.5cqi var(--gold-500),
      inset 0 0 0 1.2cqi var(--ink-900),
      inset 0 0 0 1.7cqi var(--gold-300),
      0 0 4cqi var(--neon-gold-glow);
  }

  .style-vipJewel .corner {
    width: 5cqi;
    height: 5cqi;
    background:
      linear-gradient(var(--gold-500), var(--gold-500)) 0 0 / 5cqi 0.5cqi no-repeat,
      linear-gradient(var(--gold-500), var(--gold-500)) 0 0 / 0.5cqi 5cqi no-repeat,
      linear-gradient(var(--gold-300), var(--gold-300)) 1.2cqi 1.2cqi / 2.8cqi 0.5cqi no-repeat,
      linear-gradient(var(--gold-300), var(--gold-300)) 1.2cqi 1.2cqi / 0.5cqi 2.8cqi no-repeat,
      linear-gradient(var(--gold-500), var(--gold-500)) 2.4cqi 2.4cqi / 1cqi 1cqi no-repeat;
  }

  .style-vipJewel .corner:nth-child(1) { top: 2.5cqi; left: 2.5cqi; }
  .style-vipJewel .corner:nth-child(2) { top: 2.5cqi; right: 2.5cqi; scale: -1 1; }
  .style-vipJewel .corner:nth-child(3) { bottom: 2.5cqi; left: 2.5cqi; scale: 1 -1; }
  .style-vipJewel .corner:nth-child(4) { right: 2.5cqi; bottom: 2.5cqi; scale: -1 -1; }

  .style-vipJewel .rays {
    align-items: end;
    background: repeating-conic-gradient(from -90deg at 50% 100%, var(--gold-500) 0 4deg, transparent 4deg 12deg);
    mask: linear-gradient(90deg, transparent 15%, #000 40% 60%, transparent 85%);
  }

  .style-vipJewel .gems .icon {
    width: 3.5cqi;
    height: 3.5cqi;
  }

  /* Roulette */
  .style-roulette {
    --card-grid-bg: #c8cde6;
    --card-empty-bg: #0d0d12;
    --sprite-red: #e8213b;
    background:
      repeating-conic-gradient(from 0deg at 50% 12%, rgb(255 255 255 / 5%) 0 5deg, transparent 5deg 10deg),
      radial-gradient(ellipse 70% 60% at 50% 12%, #1f2a24, #08080c);
    box-shadow:
      inset 0 0 0 0.6cqi #e8ebf7,
      inset 0 0 0 1cqi #6b7090,
      0 0 4cqi rgb(200 205 230 / 35%);
  }

  .style-roulette .art::before {
    position: absolute;
    inset: 1cqi;
    padding: 1.6cqi;
    background: repeating-conic-gradient(#d0142e 0 25%, #0d0d12 0 50%) 0 0 / 9cqi 9cqi;
    mask:
      linear-gradient(#000 0 0) content-box exclude,
      linear-gradient(#000 0 0);
    content: '';
  }

  .style-roulette .art::after {
    position: absolute;
    inset: 1cqi;
    padding: 1.6cqi;
    background: linear-gradient(#17c46a 0 0) 50% 0 / 4.5cqi 1.6cqi no-repeat;
    content: '';
  }

  .style-roulette .title {
    color: var(--ink-000);
    font-size: 6.5cqi;
    letter-spacing: 0.15em;
    text-shadow:
      0.5cqi 0.5cqi 0 #d0142e,
      0 0 2cqi rgb(232 33 59 / 60%);
  }

  .style-roulette .plate {
    inset: auto 30cqi 1.2cqi;
    border-radius: 3cqi;
    background: #0f8a4f;
    color: var(--ink-000);
    letter-spacing: 0.2em;
    box-shadow: 0 0 0 0.4cqi #e8ebf7;
  }

  /* Jukebox */
  .style-jukebox {
    --card-grid-bg: var(--neon-pink);
    --card-empty-bg: #1a0b2a;
    background: linear-gradient(#2a1240, #160a24);
    border-radius: 18cqi 18cqi 2cqi 2cqi;
    box-shadow:
      inset 0 0 0 0.8cqi #c8cde6,
      inset 0 0 0 1.4cqi #6b7090,
      0 0 4cqi var(--neon-pink-glow);
  }

  .style-jukebox .arch {
    inset: 1.4cqi 1.4cqi auto;
    height: 14cqi;
    border-radius: 17cqi 17cqi 0 0;
    background: radial-gradient(
      ellipse 52% 100% at 50% 100%,
      transparent 70%,
      var(--neon-cyan) 70% 76%,
      transparent 76% 80%,
      var(--gold-300) 80% 86%,
      transparent 86% 90%,
      var(--neon-pink) 90% 96%,
      transparent 96%
    );
    filter: drop-shadow(0 0 1cqi var(--neon-pink));
  }

  .style-jukebox .title {
    color: var(--ink-000);
    font-size: 6cqi;
    text-shadow: 0 0 1cqi var(--neon-pink), 0 0 2.5cqi var(--neon-pink);
  }

  .style-jukebox .grill {
    inset: auto 20cqi 1.6cqi;
    height: 3.5cqi;
    border-radius: 1cqi;
    background: repeating-linear-gradient(90deg, #c8cde6 0 0.6cqi, #3a3456 0.6cqi 1.6cqi);
  }

  /* Cabaret */
  .style-cabaret {
    --card-grid-bg: var(--gold-500);
    --card-empty-bg: #2a050d;
    background: radial-gradient(ellipse 60% 70% at 50% 0, #5a1020, #1e0409);
    box-shadow:
      inset 0 0 0 0.6cqi var(--gold-500),
      0 0 4cqi var(--neon-red-glow);
  }

  .style-cabaret .curtain {
    top: 0;
    bottom: 0;
    width: 4cqi;
    background: repeating-linear-gradient(90deg, #a3102a 0 1cqi, #5c0716 1cqi 2cqi);
  }

  .style-cabaret .curtain:nth-child(1) { left: 0; }
  .style-cabaret .curtain:nth-child(2) { right: 0; }

  .style-cabaret .valance {
    inset: 0 0 auto;
    height: 3.2cqi;
    background:
      radial-gradient(circle at 50% 0, #a3102a 1.6cqi, var(--gold-500) 1.6cqi 2cqi, transparent 2cqi) 0 0 / 3.2cqi 3.2cqi
        repeat-x;
  }

  .style-cabaret .spot {
    top: 4cqi;
    background: conic-gradient(
      from 160deg at 50% 140%,
      transparent,
      rgb(255 224 102 / 30%) 10deg,
      transparent 20deg 20deg,
      rgb(255 224 102 / 30%) 30deg,
      transparent 40deg
    );
  }

  .style-cabaret .title {
    color: var(--gold-300);
    font-size: 5.5cqi;
    letter-spacing: 0.15em;
    text-shadow:
      0.5cqi 0.5cqi 0 #5c0716,
      0 0 2cqi var(--neon-gold-glow);
  }

  @media (prefers-reduced-motion: reduce) {
    .style-marquee .bulb,
    .style-arcade .blink {
      animation: none;
    }
  }
</style>
