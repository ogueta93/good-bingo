<script lang="ts" module>
  import type { Figure } from '../../../lib/protocol/Figure';

  export interface Rejection {
    readonly figure: Figure;
    readonly nickname: string;
  }
</script>

<script lang="ts">
  import { m } from '../../../paraglide/messages';
  import type { SessionView } from '../../../lib/protocol/SessionView';
  import { claimCalls, unique, winnerPrizes } from '../../../domain/display';
  import { scale } from 'svelte/transition';
  import { cubicIn } from 'svelte/easing';
  import WinCelebration from './WinCelebration.svelte';
  import NeonFrame from '../../components/NeonFrame.svelte';
  import PixelIcon from '../../components/PixelIcon.svelte';
  import { formatMoney, formatNames } from '../../i18n/format';
  import { locale } from '../../i18n/locale.svelte';

  interface Props {
    view: SessionView;
    rejections?: readonly Rejection[];
    expelled?: readonly string[];
    extraPot?: number | null;
    /** Number of a game the host just aborted. */
    aborted?: number | null;
    celebrating?: Figure | null;
  }

  let { view, rejections = [], expelled = [], extraPot = null, aborted = null, celebrating = null }: Props = $props();

  const DOCK_SCALE = 0.4;
  const CLOSE_MS = 700;
  const reducedMotion = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const DOCK_MARGIN = 6;
  const DOCK_HEIGHT_IN_BARS = 1.5;


  let bar = $state<{ center: number; height: number } | null>(null);
  let floating = $state<HTMLElement>();
  let height = $state(0);
  const dockScale = $derived(bar && height > 0 ? Math.min(DOCK_SCALE, (bar.height * DOCK_HEIGHT_IN_BARS) / height) : DOCK_SCALE);
  const dockY = $derived(bar === null ? null : Math.max(bar.center, DOCK_MARGIN + (height * dockScale) / 2));

  $effect(() => {
    const measure = () => {
      const box = document.querySelector('header.bar')?.getBoundingClientRect();
      bar = box ? { center: box.top + box.height / 2, height: box.height } : null;
    };
    measure();
    addEventListener('resize', measure);
    return () => removeEventListener('resize', measure);
  });

  $effect(() => {
    const announcement = floating?.querySelector<HTMLElement>('.announcement');
    void calls;
    void rejected;
    void expelled;
    void extraPot;
    void aborted;
    void paused;
    if (!announcement) return;
    const observer = new ResizeObserver(() => (height = announcement.offsetHeight));
    observer.observe(announcement);
    return () => observer.disconnect();
  });

  const calls = $derived(claimCalls(view));
  const rejected = $derived(
    (['line', 'bingo'] as const)
      .map((figure) => ({
        figure,
        nicknames: unique(rejections.filter((entry) => entry.figure === figure).map((entry) => entry.nickname)),
      }))
      .filter((entry) => entry.nicknames.length > 0),
  );
  const prizes = $derived(celebrating ? winnerPrizes(view, celebrating) : []);
  const paused = $derived(view.public.game.phase === 'paused');

  const celebrated = $derived(celebrating !== null && prizes.length > 0);
  const docking = $derived(calls.length > 0 || rejected.length > 0 || expelled.length > 0 || extraPot !== null || aborted !== null || (!celebrated && paused));

  let docked = $state(false);
  $effect.pre(() => {
    if (celebrated) docked = true;
    else if (calls.length === 0 && rejected.length === 0 && expelled.length === 0 && extraPot === null && aborted === null) docked = false;
  });

  const names = (nicknames: readonly string[]) =>
    formatNames(nicknames, locale.current);

  function callText(figure: Figure, nicknames: readonly string[]): string {
    const values = { names: names(nicknames) };
    if (figure === 'line') {
      return nicknames.length > 1 ? m.display_claims_line_many(values) : m.display_claims_line(values);
    }
    return nicknames.length > 1 ? m.display_claims_bingo_many(values) : m.display_claims_bingo(values);
  }

  function rejectedText(figure: Figure, nicknames: readonly string[]): string {
    const values = { names: names(nicknames) };
    return figure === 'line' ? m.display_rejected_line(values) : m.display_rejected_bingo(values);
  }

</script>

<div class="floating" aria-live="assertive">
  {#if celebrated}
    {#key celebrating}
      <div class="celebrating" out:scale={{ start: 0.94, duration: reducedMotion ? 0 : CLOSE_MS, easing: cubicIn }}>
        <WinCelebration {view} figure={celebrating!} />
      </div>
    {/key}
  {/if}
</div>

<div bind:this={floating} class={['floating', { docking, docked }]} style:--dock-y={dockY === null ? null : `${dockY}px`}
  style:--dock-scale={dockScale} aria-live="assertive">
  {#if calls.length > 0}
    <NeonFrame as="section" tone="pink" fill="face" class="announcement call" aria-label={m.display_claims_label()}>
      <PixelIcon name="star" tone="gold" />
      <div class="lines">
        {#each calls as call (call.figure)}
          <p>{callText(call.figure, call.nicknames)}</p>
        {/each}
      </div>
    </NeonFrame>
  {:else if rejected.length > 0}
    <NeonFrame as="section" tone="red" fill="dark" class="announcement rejected" aria-label={m.display_rejected_label()}>
      <PixelIcon name="mark" tone="red" />
      <div class="lines">
        {#each rejected as entry (entry.figure)}
          <p>{rejectedText(entry.figure, entry.nicknames)}</p>
        {/each}
      </div>
    </NeonFrame>
  {:else if aborted !== null}
    <NeonFrame as="section" tone="red" fill="dark" class="announcement rejected" aria-label={m.display_aborted_label()}>
      <PixelIcon name="cross" tone="red" />
      <p>{m.display_aborted({ number: aborted })}</p>
    </NeonFrame>
  {:else if expelled.length > 0}
    <NeonFrame as="section" tone="red" fill="dark" class="announcement rejected" aria-label={m.display_expelled_label()}>
      <PixelIcon name="exit" tone="red" />
      <p>{m.display_expelled({ names: names(unique(expelled)) })}</p>
    </NeonFrame>
  {:else if extraPot !== null}
    <NeonFrame as="section" tone="gold" fill="dark" class="announcement extra-pot" aria-label={m.display_extra_pot_label()}>
      <PixelIcon name="bag" />
      <p>{extraPot === 0 ? m.display_extra_pot_removed() : m.display_extra_pot({ amount: formatMoney(extraPot, locale.current) })}</p>
    </NeonFrame>
  {:else if paused && !celebrated}
    <NeonFrame as="section" tone="cyan" fill="dark" class="announcement paused" aria-label={m.display_paused()}>
      <PixelIcon name="pause" />
      <p>{m.display_paused()}</p>
    </NeonFrame>
  {/if}
</div>

<style>
  .floating {
    position: fixed;
    inset: 0;
    z-index: 10;
    display: grid;
    grid-template: minmax(0, 1fr) / minmax(0, 1fr);
    place-items: center;
    padding: var(--space-5);
    pointer-events: none;
  }

  .celebrating {
    display: grid;
    width: 100%;
    height: 100%;
    min-height: 0;
  }

  .floating:empty {
    display: none;
  }

  .floating:not(.docked):has(:global(.announcement:not(.congrats))) {
    background: rgb(5 3 16 / 55%);
  }

  :global(.announcement) {
    display: grid;
    justify-items: center;
    gap: var(--space-3);
    max-width: min(80rem, 100%);
    max-height: 100%;
    padding: var(--space-5) var(--space-6, var(--space-5));
    overflow: hidden;
    font-family: var(--font-pixel);
    font-weight: 700;
    text-align: center;
    animation: pop-in 320ms steps(4, end) both;
  }

  :global(.announcement.call),
  :global(.announcement.rejected),
  :global(.announcement.extra-pot),
  :global(.announcement.paused) {
    grid-auto-flow: column;
    align-items: center;
    font-size: clamp(1.5rem, 4.5vw, 4.5rem);
  }

  :global(.announcement.call) {
    text-shadow: 0 0 calc(3 * var(--px)) var(--neon-pink);
  }

  :global(.announcement.rejected),
  :global(.announcement.extra-pot),
  :global(.announcement.paused),
  :global(.announcement.congrats) {
    color: var(--tone);
    text-shadow: 0 0 calc(3 * var(--px)) var(--tone-glow);
  }

  .lines {
    display: grid;
    gap: var(--space-2);
  }

  p {
    margin: 0;
    overflow-wrap: anywhere;
  }

  :global(.announcement.congrats) {
    display: flex;
    flex-direction: column;
    align-items: center;
    width: 100%;
    max-width: none;
  }

  :global(.announcement.congrats) > :global(*) {
    flex-shrink: 0;
  }

  :global(.announcement.congrats) > :global(.fitted) {
    flex: 0 1 auto;
  }

  .docking {
    animation: clear-backdrop 700ms ease-in-out 2.4s forwards;
  }

  .docking :global(.announcement) {
    animation:
      pop-in 320ms steps(4, end) both,
      dock 700ms ease-in-out 2.4s forwards;
  }

  .docked {
    animation: none;
  }

  .docked :global(.announcement) {
    animation: dock 1ms forwards;
  }

  @keyframes clear-backdrop {
    to {
      background: transparent;
    }
  }

  @keyframes dock {
    to {
      transform: translateY(calc(var(--dock-y, 2.5rem) - 50dvh)) scale(var(--dock-scale, 0.4));
    }
  }

  @keyframes pop-in {
    from {
      opacity: 0;
      transform: scale(0.85);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    :global(.announcement) {
      animation: none;
    }

    .docking {
      animation: none;
      background: transparent;
    }

    .docking :global(.announcement) {
      animation: none;
      transform: translateY(calc(var(--dock-y, 2.5rem) - 50dvh)) scale(var(--dock-scale, 0.4));
    }
  }
</style>
