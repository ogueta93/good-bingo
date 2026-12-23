<script lang="ts">
  import { m } from '../../../paraglide/messages';
  import { TOTAL_BALLS } from '../../../domain/host-controls';
  import { figurePrizeCents, isLineClaimed, prizePoolCents } from '../../../domain/prize-pool';
  import type { SessionView } from '../../../lib/protocol/SessionView';
  import PixelIcon from '../../components/PixelIcon.svelte';
  import { formatMoney } from '../../i18n/format';
  import { locale } from '../../i18n/locale.svelte';

  interface Props {
    view: SessionView;
  }

  let { view }: Props = $props();

  const game = $derived(view.public.game);
  const lineClaimed = $derived(isLineClaimed(view));
  const money = (cents: number) => formatMoney(cents, locale.current);
</script>

<dl class="hud">
  <div class="item game">
    <dt class="visually-hidden">{m.hud_game()}</dt>
    <dd>{m.game_title({ number: game.number })}</dd>
  </div>
  <div class="item pool">
    <dt><PixelIcon name="bag" /><span class="label">{m.hud_pool()}</span></dt>
    <dd>{money(prizePoolCents(view))}</dd>
  </div>
  <div class="item balls">
    <dt><PixelIcon name="ball" /><span class="label">{m.hud_balls()}</span></dt>
    <dd>{game.drawn.length}/{TOTAL_BALLS}</dd>
  </div>
  <div class={['item', 'line', { claimed: lineClaimed }]}>
    <dt><PixelIcon name="line" /><span class="label">{m.hud_line_prize()}</span></dt>
    <dd>{money(figurePrizeCents(view, 'line'))}{#if lineClaimed}<span class="visually-hidden"> ({m.hud_line_claimed()})</span>{/if}</dd>
  </div>
  <div class="item bingo">
    <dt><PixelIcon name="winner" /><span class="label">{m.hud_bingo_prize()}</span></dt>
    <dd>{money(figurePrizeCents(view, 'bingo'))}</dd>
  </div>
</dl>

<style>
  .hud {
    display: flex;
    justify-content: center;
    flex-wrap: wrap;
    column-gap: var(--space-4);
    row-gap: var(--space-1);
    margin: 0;
    padding: var(--space-1) var(--space-3);
    border-bottom: var(--px) solid var(--neon-violet-deep);
    background: rgb(10 7 22 / 96%);
    font-family: var(--font-pixel);
    font-weight: 700;
    container-type: inline-size;
  }

  .item {
    display: flex;
    align-items: center;
    gap: var(--space-2);
  }

  dt {
    display: flex;
    align-items: center;
    gap: var(--space-1);
    color: var(--text-muted);
    font-size: var(--text-s);
    text-transform: uppercase;
  }

  dt :global(.pixel-icon) {
    width: 1.25rem;
    height: 1.25rem;
  }

  dd {
    margin: 0;
    font-family: var(--font-digits);
    font-weight: 400;
    font-size: var(--text-l);
    line-height: 1;
    white-space: nowrap;
  }

  .game dd {
    color: var(--text-strong);
    font-family: inherit;
    font-weight: inherit;
    font-size: var(--text-s);
  }

  .pool dd {
    color: var(--neon-green);
  }

  .balls dd {
    color: var(--neon-cyan);
  }

  .line dd {
    color: var(--neon-violet);
  }

  .bingo dd {
    color: var(--gold-300);
  }

  .claimed {
    opacity: 0.45;
    filter: grayscale(1);
  }

  .claimed dd {
    text-decoration: line-through;
  }

  @media (max-width: 30rem) {
    .hud {
      column-gap: var(--space-3);
      padding: var(--space-2);
    }

    .game {
      display: none;
    }

    .hud dd {
      font-size: var(--text-l);
    }
  }

  @media (orientation: landscape) and (max-height: 32rem) {
    .hud {
      position: fixed;
      inset: 0 0 auto var(--rail-edge);
      z-index: 3;
      flex-wrap: nowrap;
      justify-content: flex-start;
      align-items: center;
      column-gap: var(--space-3);
      height: var(--session-bar-height);
      padding: 0 0 0 calc(var(--space-3) + 8rem);
      border: 0;
      background: none;
      pointer-events: none;
    }

    .game {
      display: none;
    }

    .hud dd {
      font-size: var(--text-m);
    }
  }

  @container (max-width: 52rem) {
    .label {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }

    .item {
      gap: var(--space-1);
    }

    dt :global(.pixel-icon) {
      width: 1rem;
      height: 1rem;
    }
  }
</style>
