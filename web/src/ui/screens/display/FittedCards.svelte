<script lang="ts">
  import { tick } from 'svelte';
  import { m } from '../../../paraglide/messages';
  import type { Figure } from '../../../lib/protocol/Figure';
  import type { SessionView } from '../../../lib/protocol/SessionView';
  import { cardStyleOf, DEFAULT_CARD_STYLE } from '../../../domain/card-styles';
  import { winningMarks, type WinningCard } from '../../../domain/display';
  import { balancedColumns, bestGroupedCardWidth, type GroupFrame, type Room } from '../../../domain/card-fit';
  import CardGrid from '../../components/CardGrid.svelte';
  import PixelIcon from '../../components/PixelIcon.svelte';
  import { formatMoney } from '../../i18n/format';
  import { locale } from '../../i18n/locale.svelte';

  interface Props {
    view: SessionView;
    figure: Figure;
    cards: readonly WinningCard[];
    labelled?: boolean;
    tagged?: boolean;
    spareHeight?: () => number;
    prizes?: ReadonlyMap<number, number>;
    pricedSingles?: boolean;
  }

  let { view, figure, cards, labelled = false, tagged = false, spareHeight = () => 0, prizes, pricedSingles = false }: Props = $props();

  const MAX_WIDTH_REM = 34;
  const MIN_WIDTH_REM = 12;
  const SHRINK_STEPS = 12;
  const REFIT_DELAY_MS = 120;
  const SETTLE_STEPS = 6;
  const MAX_RATIO = 1;

  let area = $state<HTMLElement>();
  let width = $state(0);
  let single = $state(false);
  let columns = $state<number | null>(1);
  let fitting = 0;

  const shown = $derived(single ? cards.slice(0, 1) : cards);
  const groups = $derived(byPlayer(shown));
  const figureIcon = $derived(figure === 'line' ? 'line' : 'winner');

  function byPlayer(winners: readonly WinningCard[]): { player: number; nickname: string; cards: WinningCard[] }[] {
    const grouped = new Map<number, { player: number; nickname: string; cards: WinningCard[] }>();
    for (const winner of winners) {
      const group = grouped.get(winner.player) ?? { player: winner.player, nickname: winner.nickname, cards: [] };
      group.cards.push(winner);
      grouped.set(winner.player, group);
    }
    return [...grouped.values()];
  }

  function groupPrize(winners: readonly WinningCard[]): string | null {
    if (!prizes || (winners.length < 2 && !pricedSingles)) return null;
    const cents = winners.reduce((total, winner) => total + (prizes.get(winner.card.id) ?? 0), 0);
    return formatMoney(cents, locale.current);
  }

  function overflowing(element: HTMLElement): boolean {
    return element.scrollHeight > element.clientHeight + 1 || element.scrollWidth > element.clientWidth + 1;
  }

  async function fit() {
    if (!area || cards.length === 0) return;
    const run = ++fitting;
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const maxWidth = MAX_WIDTH_REM * rem;
    single = false;
    width = Math.min(maxWidth, area.clientWidth);
    for (let step = 0; step < SETTLE_STEPS; step += 1) {
      await tick();
      if (run !== fitting || !area) return;
      const room: Room = { width: area.clientWidth, height: area.clientHeight + spareHeight(), gap: rem };
      const ratio = Math.min(MAX_RATIO, tallestRatio(area));
      const frameOf = groupFrame(area);
      const sizes = groupSizes(cards);
      let next = bestGroupedCardWidth(single ? [1] : sizes, room, ratio, maxWidth, frameOf);
      if (!single && next < MIN_WIDTH_REM * rem) {
        single = true;
        next = bestGroupedCardWidth([1], room, ratio, maxWidth, frameOf);
      }
      const count = single ? 1 : cards.length;
      columns = single || sizes.every((size) => size === 1) ? balancedColumns(count, room, next) : null;
      if (Math.abs(next - width) < 2) break;
      width = next;
    }
    for (let step = 0; step < SHRINK_STEPS; step += 1) {
      await tick();
      if (run !== fitting || !area || !overflowing(area)) return;
      width = Math.floor(width * 0.97);
    }
  }

  function groupSizes(winners: readonly WinningCard[]): number[] {
    return byPlayer(winners).map((group) => group.cards.length);
  }

  function groupFrame(element: HTMLElement): (cards: number) => GroupFrame {
    const sum = (...values: string[]) => values.reduce((total, value) => total + (parseFloat(value) || 0), 0);
    const tag = element.querySelector<HTMLElement>('.head');
    const tagHeight = tag ? tag.offsetHeight + sum(getComputedStyle(tag).marginBottom) : 0;
    const box = element.querySelector<HTMLElement>('.shared .group-cards');
    const style = box ? getComputedStyle(box) : null;
    const sharedWidth = style ? sum(style.paddingLeft, style.paddingRight, style.borderLeftWidth, style.borderRightWidth) : 0;
    const sharedHeight = style ? sum(style.paddingTop, style.paddingBottom, style.borderTopWidth, style.borderBottomWidth) : 0;
    return (count) => (tagged && count > 1 ? { width: sharedWidth, height: tagHeight + sharedHeight } : { width: 0, height: tagHeight });
  }

  function tallestRatio(element: HTMLElement): number {
    const ratios = [...element.querySelectorAll('.winner')].map((child) => {
      const box = child as HTMLElement;
      return box.offsetWidth > 0 ? box.offsetHeight / box.offsetWidth : 0;
    });
    return Math.max(0.3, ...ratios);
  }

  $effect(() => {
    void cards.length;
    void area;
    fit();
  });

  $effect(() => {
    if (!area) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let lastHeight = area.clientHeight;
    let lastWidth = area.clientWidth;
    const observer = new ResizeObserver(() => {
      if (!area || (area.clientHeight === lastHeight && area.clientWidth === lastWidth)) return;
      lastHeight = area.clientHeight;
      lastWidth = area.clientWidth;
      clearTimeout(timer);
      timer = setTimeout(() => fit(), REFIT_DELAY_MS);
    });
    observer.observe(area);
    return () => {
      observer.disconnect();
      clearTimeout(timer);
    };
  });
</script>

<div class="fitted" bind:this={area} style:--card-width="{width}px" style:--columns={columns ?? undefined}>
  <div class={["cards", { free: columns === null }]}>
  {#each groups as group (group.player)}
    <div class={['group', { tagged, shared: tagged && group.cards.length > 1 }]}>
      {#if tagged}
        {@const prize = groupPrize(group.cards)}
        <div class={['head', { priced: prize }]}>
          <p class="tag">
            <PixelIcon name={figureIcon} /><span class="label">{group.nickname}</span>{#if single && cards.length > 1}
              <span class="more">{m.display_more_players({ count: cards.length - 1 })}</span>{/if}
          </p>
          {#if prize}<div class="sticker"><p class="amount">{prize}</p></div>{/if}
        </div>
      {/if}
      <div class="group-cards">
        {#each group.cards as winner (winner.card.id)}
          {@const label = m.display_winner({ nickname: winner.nickname, card: winner.card.id })}
          <figure class="winner">
            {#if labelled}
              <figcaption>
                <PixelIcon name={figureIcon} /><span class="label">{label}</span>{#if single && cards.length > 1}
                  <span class="more">{m.display_more_players({ count: cards.length - 1 })}</span>{/if}
              </figcaption>
            {/if}
            <CardGrid
              layout={winner.card.layout}
              {label}
              marks={winningMarks(view, winner.card, figure)}
              cardStyle={single ? DEFAULT_CARD_STYLE : cardStyleOf(view, winner.player)}
            />
          </figure>
        {/each}
      </div>
    </div>
  {/each}
  </div>
</div>

<style>
  .fitted {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    min-height: 0;
    overflow: hidden;
  }

  .cards {
    display: flex;
    flex-wrap: wrap;
    align-content: center;
    justify-content: center;
    gap: var(--space-4);
    max-width: calc(var(--columns) * var(--card-width) + (var(--columns) - 1) * var(--space-4));
  }

  .cards.free {
    max-width: 100%;
  }

  .winner {
    display: grid;
    gap: var(--space-2);
    width: var(--card-width);
    margin: 0;
  }

  figcaption,
  .tag {
    display: flex;
    min-width: 0;
    overflow: hidden;
    white-space: nowrap;
    align-items: center;
    gap: var(--space-2);
    color: var(--text-strong);
    font-family: var(--font-pixel);
    font-size: var(--text-l);
    font-weight: 700;
  }

  .group {
    display: grid;
    max-width: 100%;
  }

  .group-cards {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: var(--space-4);
  }

  .shared .group-cards {
    padding: calc(var(--space-3) + 0.5rem) var(--space-3) var(--space-3);
    border: calc(2 * var(--px)) solid var(--neon-pink);
    border-radius: var(--radius-m);
    box-shadow:
      0 0 calc(6 * var(--px)) var(--neon-pink),
      inset 0 0 calc(6 * var(--px)) rgb(255 79 216 / 35%);
  }

  .head {
    position: relative;
    z-index: 1;
    display: flex;
    justify-content: center;
    margin-bottom: -0.5rem;
    font-size: clamp(0.75rem, calc(var(--card-width) * 0.065), 1.75rem);
    contain: inline-size;
  }

  .head.priced {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    gap: var(--space-2);
    padding-inline: var(--space-2);
  }

  .priced .tag {
    justify-self: start;
    max-width: 100%;
  }

  .sticker {
    display: flex;
    align-self: start;
    align-items: flex-start;
    height: 0;
  }

  .tag {
    margin: 0;
    max-width: 92%;
    padding: var(--space-1) var(--space-3);
    border: calc(2 * var(--px)) solid var(--neon-pink);
    background: var(--ink-900);
    box-shadow: 0 0 calc(6 * var(--px)) var(--neon-pink);
    color: var(--gold-300);
    font-size: 1em;
    line-height: 1.1;
    text-shadow: 0 0 calc(2 * var(--px)) var(--neon-gold);
  }

  .tag :global(.pixel-icon) {
    width: 1.2em;
    height: 1.2em;
    flex: none;
  }

  .amount {
    flex: none;
    margin: 0;
    padding: 0 var(--space-2);
    border: calc(2 * var(--px)) solid var(--neon-pink);
    background: var(--ink-900);
    box-shadow: 0 0 calc(4 * var(--px)) rgb(255 79 216 / 45%);
    color: var(--gold-300);
    font-family: var(--font-digits);
    font-size: 2.7em;
    line-height: 0.9;
    text-shadow: 0 0 calc(2 * var(--px)) rgb(255 206 84 / 40%);
  }

  .label {
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .more {
    color: var(--text-muted);
  }
</style>
