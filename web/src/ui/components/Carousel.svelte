<script lang="ts" generics="T">
  import { untrack, type Snippet } from 'svelte';
  import { m } from '../../paraglide/messages';
  import Button from './Button.svelte';
  import { prefersReducedMotion } from '../reduced-motion';

  interface Props {
    label: string;
    items: readonly T[];
    key: (item: T) => string | number;
    slide: Snippet<[T]>;
    focus?: { readonly key: string | number } | null;
    holdPosition?: boolean;
  }

  let { label, items, key, slide, focus = null, holdPosition = false }: Props = $props();

  const RENDERED_AROUND = 2;
  const SLIDE_MS = 450;

  let track: HTMLDivElement | undefined = $state();
  let index = $state(0);
  let sliding = $state(false);
  let animation = 0;
  const total = $derived(items.length);

  let shownKey: string | number | undefined;
  let placedKeys: readonly (string | number)[] | undefined;

  $effect(() => {
    const keys = items.map(key);
    untrack(() => {
      if (sameOrder(keys, placedKeys)) return;
      placedKeys = keys;
      const kept = holdPosition || shownKey === undefined ? -1 : keys.indexOf(shownKey);
      const next = kept >= 0 ? kept : Math.min(index, Math.max(0, keys.length - 1));
      if (holdPosition) pin(next);
      else if (next !== index && track) track.scrollLeft = next * slideStep();
      index = next;
      shownKey = holdPosition ? keys[next] : (shownKey ?? keys[next]);
    });
  });

  $effect(() => {
    if (!focus) return;
    const wanted = focus.key;
    untrack(() => {
      const position = items.map(key).indexOf(wanted);
      if (position < 0) return;
      index = position;
      shownKey = wanted;
      if (track) track.scrollLeft = position * slideStep();
    });
  });

  $effect(() => {
    if (!track) return;
    const scroller = track;
    scroller.addEventListener('pointerdown', stopSliding);
    scroller.addEventListener('wheel', stopSliding, { passive: true });
    return () => {
      scroller.removeEventListener('pointerdown', stopSliding);
      scroller.removeEventListener('wheel', stopSliding);
      cancelAnimationFrame(animation);
    };
  });

  function sameOrder(keys: readonly (string | number)[], previous: readonly (string | number)[] | undefined): boolean {
    return previous?.length === keys.length && keys.every((value, position) => value === previous[position]);
  }

  function pin(position: number) {
    if (!track || sliding) return;
    const scroller = track;
    scroller.style.scrollSnapType = 'none';
    scroller.scrollLeft = position * slideStep();
    requestAnimationFrame(() => {
      scroller.scrollLeft = position * slideStep();
      scroller.style.scrollSnapType = '';
    });
  }

  function slideStep(): number {
    const [first, second] = track?.children ?? [];
    if (!(first instanceof HTMLElement)) return 1;
    return second instanceof HTMLElement ? second.offsetLeft - first.offsetLeft : first.offsetWidth;
  }

  function onscroll() {
    if (!track || sliding) return;
    index = Math.min(total - 1, Math.max(0, Math.round(track.scrollLeft / slideStep())));
    const shown = items[index];
    shownKey = shown === undefined ? undefined : key(shown);
  }

  function easeInOut(t: number): number {
    return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
  }

  function stopSliding() {
    cancelAnimationFrame(animation);
    sliding = false;
  }

  function go(next: number) {
    if (!track) return;
    const scroller = track;
    const from = scroller.scrollLeft;
    const to = next * slideStep();
    stopSliding();
    index = next;
    const shown = items[next];
    shownKey = shown === undefined ? undefined : key(shown);
    if (prefersReducedMotion()) {
      scroller.scrollLeft = to;
      return;
    }
    sliding = true;
    const start = performance.now();
    const frame = (now: number) => {
      const progress = Math.min(1, (now - start) / SLIDE_MS);
      scroller.scrollLeft = from + (to - from) * easeInOut(progress);
      if (progress < 1) animation = requestAnimationFrame(frame);
      else sliding = false;
    };
    animation = requestAnimationFrame(frame);
  }
</script>

<section class="carousel" aria-roledescription="carousel" aria-label={label}>
  <div class="track" class:sliding bind:this={track} {onscroll}>
    {#each items as item, position (key(item))}
      <div
        class="slide"
        role="group"
        aria-roledescription="slide"
        aria-label={m.carousel_position({ index: position + 1, total })}
        aria-hidden={position !== index}
        inert={position !== index}
      >
        {#if Math.abs(position - index) <= RENDERED_AROUND}
          {@render slide(item)}
        {/if}
      </div>
    {/each}
  </div>

  {#if total > 1}
    <div class="nav">
      <Button variant="secondary" size="small" icon="back" iconOnly disabled={index === 0} onclick={() => go(index - 1)}>
        {m.carousel_previous()}
      </Button>
      <p class="position" aria-live="polite">{m.carousel_position({ index: index + 1, total })}</p>
      <Button variant="secondary" size="small" icon="next" iconOnly disabled={index === total - 1} onclick={() => go(index + 1)}>
        {m.carousel_next()}
      </Button>
    </div>
  {/if}
</section>

<style>
  .carousel {
    display: grid;
    gap: var(--space-2);
    min-width: 0;
    container-type: inline-size;
  }

  .track {
    display: grid;
    grid-auto-columns: 92%;
    grid-auto-flow: column;
    gap: var(--space-3);
    overflow-x: auto;
    overscroll-behavior-x: contain;
    scroll-snap-type: x mandatory;
    scrollbar-width: none;
  }

  .track.sliding {
    scroll-snap-type: none;
  }

  .track::-webkit-scrollbar {
    display: none;
  }

  .slide {
    min-width: 0;
    transition: opacity 450ms ease-in-out;
    scroll-snap-align: start;
    scroll-snap-stop: always;
  }

  .slide[aria-hidden='true'] {
    opacity: 0.45;
  }

  .nav {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: var(--space-4);
  }

  .position {
    min-width: 6rem;
    color: var(--text-strong);
    font-family: var(--font-pixel);
    text-align: center;
  }

  @container (max-width: 22rem) {
    .track {
      grid-auto-columns: 100%;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .track {
      scroll-behavior: auto;
    }

    .slide {
      transition: none;
    }
  }
</style>
